// Node behavioral test: sw-core.js keeps the previous build until the promoted one reports a boot, and falls back to it.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const ORIGIN = 'https://box.tailnet.ts.net';

class FakeCache {
    constructor() { this.store = new Map(); }
    _key(req) { return new URL(typeof req === 'string' ? req : req.url, ORIGIN).pathname; }
    async match(req) { const hit = this.store.get(this._key(req)); return hit ? hit.clone() : undefined; }
    async put(req, res) { this.store.set(this._key(req), res.clone()); }
    async delete(req) { return this.store.delete(this._key(req)); }
}

class FakeCacheStorage {
    constructor() { this.map = new Map(); }
    async open(name) { if (!this.map.has(name)) this.map.set(name, new FakeCache()); return this.map.get(name); }
    async keys() { return Array.from(this.map.keys()); }
    async has(name) { return this.map.has(name); }
    async delete(name) { return this.map.delete(name); }
    async match(req) {
        for (const c of this.map.values()) { const hit = await c.match(req); if (hit) return hit; }
        return undefined;
    }
}

const swSource = fs.readFileSync(new URL('../../../sutram/js/sw-core.js', import.meta.url), 'utf8');

// A fresh service worker over storage holding build A as active and build B staged as pending. The network is down.
// reported: this origin's pages have reported a boot before (probation applies only then).
async function setup({ reported = true, spacingMs = 0 } = {}) {
    const storage = new FakeCacheStorage();
    for (const id of ['A', 'B']) {
        const c = await storage.open(`sutram-build-${id}`);
        await c.put('/', new Response(`<html>build ${id}</html>`, { status: 200 }));
        await c.put('/static/app.js', new Response(`app ${id}`, { status: 200 }));
    }
    const meta = await storage.open('sutram-meta');
    await meta.put('/__sutram_active_build__', new Response('sutram-build-A', { status: 200 }));
    await meta.put('/__sutram_pending_build__', new Response('sutram-build-B', { status: 200 }));
    if (reported) await meta.put('/__sutram_boot_reports_seen__', new Response('1', { status: 200 }));
    const listeners = {};
    const sandbox = {
        OS_CACHE_VERSION: 'v2',
        OS_BUILD_ID: 'A',
        SUTRAM_UNCONFIRMED_LOAD_SPACING_MS: spacingMs,
        HOST_ASSETS: ['/'],
        location: new URL(`${ORIGIN}/sw.js`),
        caches: storage,
        Request, Response, Headers, URL,
        fetch: async () => { throw new TypeError('Failed to fetch (offline)'); },
        skipWaiting: () => Promise.resolve(),
        clients: { claim: () => Promise.resolve() },
        addEventListener: (type, fn) => { listeners[type] = fn; }
    };
    sandbox.self = sandbox;
    vm.runInNewContext(swSource, sandbox, { filename: 'sw-core.js' });
    const navigate = async () => {
        let responded = null;
        listeners.fetch({
            request: new Request(`${ORIGIN}/`, { headers: { Accept: 'text/html' } }),
            respondWith: (p) => { responded = p; }
        });
        return (await responded).text();
    };
    const post = async (data, ports = []) => {
        const waits = [];
        listeners.message({ data, ports, waitUntil: (p) => waits.push(p) });
        await Promise.all(waits);
    };
    const fetchAsset = async (path) => {
        let responded = null;
        listeners.fetch({ request: new Request(`${ORIGIN}${path}`), respondWith: (p) => { responded = p; } });
        return responded ? (await responded) : null;
    };
    const metaText = async (key) => { const hit = await meta.match(key); return hit ? hit.text() : null; };
    return { storage, navigate, post, metaText, fetchAsset };
}

// 1. Promotion on a page load activates B but keeps A; the boot report then retires A.
{
    const sw = await setup();
    assert.match(await sw.navigate(), /build B/, 'the page load promotes and serves the staged build');
    assert.equal(await sw.metaText('/__sutram_active_build__'), 'sutram-build-B');
    assert.ok(await sw.storage.has('sutram-build-A'), 'the previous build is kept until the new one has booted');
    await sw.post({ type: 'SUTRAM_BUILD_BOOTED', buildId: 'B', cacheName: 'sutram-build-B' });
    assert.ok(!(await sw.storage.has('sutram-build-A')), 'after the boot report the previous build is deleted');
    assert.ok(await sw.storage.has('sutram-build-B'));
    assert.match(await sw.navigate(), /build B/);
}

// 2. A boot report from another build retires nothing.
{
    const sw = await setup();
    await sw.navigate();
    await sw.post({ type: 'SUTRAM_BUILD_BOOTED', buildId: 'A', cacheName: 'sutram-build-A' });
    assert.ok(await sw.storage.has('sutram-build-A'), 'a report for a different build does not confirm B');
}

// 3. If B never reports a boot, a later load falls back to A. B's cache stays (a running page may still import from
//    it), and B is not promoted again even when staged again: a build that cannot boot would otherwise loop.
{
    const sw = await setup();
    assert.match(await sw.navigate(), /build B/, 'first load after promotion');
    assert.match(await sw.navigate(), /build B/, 'one more chance for B');
    assert.match(await sw.navigate(), /build A/, 'B never booted, so the next load falls back to A');
    assert.equal(await sw.metaText('/__sutram_active_build__'), 'sutram-build-A');
    assert.ok(await sw.storage.has('sutram-build-B'), 'B is kept for a page still running it');
    assert.equal(await sw.metaText('/__sutram_failed_build__'), 'sutram-build-B');
    const meta = await sw.storage.open('sutram-meta');
    await meta.put('/__sutram_pending_build__', new Response('sutram-build-B', { status: 200 }));
    assert.match(await sw.navigate(), /build A/, 'the failed build is not promoted again');
    assert.match(await sw.navigate(), /build A/);
}

// 3b. A host that has never reported a boot gets no probation: the new build stays, with no rollback loop.
{
    const sw = await setup({ reported: false });
    for (let i = 0; i < 4; i++) assert.match(await sw.navigate(), /build B/, `load ${i + 1} keeps the promoted build`);
    assert.equal(await sw.metaText('/__sutram_active_build__'), 'sutram-build-B');
    await sw.post({ type: 'SUTRAM_BUILD_BOOTED', buildId: 'B', cacheName: 'sutram-build-B' });
    assert.equal(await sw.metaText('/__sutram_boot_reports_seen__'), '1', 'the first report turns probation on');
    assert.ok(!(await sw.storage.has('sutram-build-A')), 'and retires the kept build');
}

// 3c. Loads close together (pop-outs, session restore, reloads during a slow boot) count once: no rollback, and a late
//     boot report still confirms the build.
{
    const sw = await setup({ spacingMs: 60000 });
    for (let i = 0; i < 5; i++) assert.match(await sw.navigate(), /build B/, `rapid load ${i + 1} stays on B`);
    await sw.post({ type: 'SUTRAM_BUILD_BOOTED', buildId: 'B', cacheName: 'sutram-build-B' });
    assert.ok(!(await sw.storage.has('sutram-build-A')), 'the late report still confirms B');
}

// 3d. A boot report that names no build, or another build, confirms nothing.
{
    const sw = await setup();
    await sw.navigate();
    await sw.post({ type: 'SUTRAM_BUILD_BOOTED' });
    assert.ok(await sw.storage.has('sutram-build-A'), 'an unnamed report does not retire the fallback');
}

// 3e. Offline, a module the active build lacks is served from any cache that has it (a new worker's install cache
//     holds modules the page that staged this build never listed).
{
    const sw = await setup();
    await sw.navigate();
    const install = await sw.storage.open('sutram-offline-v2');
    await install.put('/static/new_module.js', new Response('new module', { status: 200 }));
    assert.equal(await (await sw.fetchAsset('/static/new_module.js')).text(), 'new module');
}

// 3f. A rollback request answers whether there was an earlier build to go back to.
{
    const sw = await setup();
    await sw.navigate();
    const replies = [];
    const port = { postMessage: (m) => replies.push(m) };
    await sw.post({ type: 'SUTRAM_ROLLBACK_BUILD' }, [port]);
    assert.equal(replies.length, 1);
    assert.equal(replies[0].type, 'SUTRAM_ROLLBACK_BUILD');
    assert.equal(replies[0].done, true);
    await sw.post({ type: 'SUTRAM_ROLLBACK_BUILD' }, [port]);
    assert.equal(replies[1].done, false, 'nothing kept any more: the page can say so instead of reloading into the same crash');
}

// 4. The page (or a crash screen) can ask for the previous build at once.
{
    const sw = await setup();
    await sw.navigate();
    await sw.post({ type: 'SUTRAM_ROLLBACK_BUILD' });
    assert.match(await sw.navigate(), /build A/, 'rollback serves the previous build on the next load');
    assert.equal(await sw.metaText('/__sutram_previous_build__'), null);
}

console.log('sw_core_promotion: ok');
