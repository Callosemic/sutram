"""Behavioural tests for sutram's offline layer: the outbox, timeouts, IndexedDB settling, tabs and build staging.

The outbox tests run offline.js against fake-indexeddb, a test-only dev dependency (package.json at the repo root).
They skip with a message when node or node_modules/fake-indexeddb is missing; run `npm ci` at the repo root first.
"""
import json
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
JS_LOADER_PATH = Path(__file__).resolve().parent / "js_loader.mjs"
JS_TEST_DIR = Path(__file__).resolve().parent / "js"
OFFLINE_JS_URL = (PROJECT_ROOT / "sutram" / "js" / "offline.js").as_uri()
FAKE_IDB_AUTO = PROJECT_ROOT / "node_modules" / "fake-indexeddb" / "auto" / "index.mjs"

# Shared prelude: a bound on any promise that might hang, and small helpers.
PRELUDE = r"""
import assert from 'node:assert/strict';
const within = (promise, ms, label) => Promise.race([
    promise.then((value) => ({ settled: true, value }), (error) => ({ settled: true, error })),
    new Promise((resolve) => setTimeout(() => resolve({ settled: false }), ms))
]).then((r) => { assert.ok(r.settled, `${label} did not settle within ${ms} ms`); return r; });
const ok = (body = '{}') => new Response(body, { status: 200 });
const save = (content, base = 'h0') => JSON.stringify({ path: 'a.md', content, base_hash: base });
const contentOf = (item) => JSON.parse(item.bodyString).content;
"""

# For outbox tests: a real IndexedDB stand-in and a Web Locks stand-in.
IDB_PRELUDE = r"""
await import(__FAKE_IDB__);
const _held = new Set();
navigator.locks = {
    async request(name, opts, cb) {
        if (typeof opts === 'function') { cb = opts; opts = {}; }
        if (_held.has(name)) {
            if (opts.ifAvailable) return cb(null);
            throw new Error('waiting for a held lock is not modelled');
        }
        _held.add(name);
        try { return await cb({ name }); } finally { _held.delete(name); }
    }
};
""".replace("__FAKE_IDB__", json.dumps(FAKE_IDB_AUTO.as_uri()))


class TestOfflineReliability(unittest.TestCase):
    def _node(self):
        node_bin = shutil.which("node")
        if not node_bin:
            self.skipTest("Node.js binary not available in PATH.")
        return node_bin

    def _require_fake_idb(self):
        if not FAKE_IDB_AUTO.exists():
            self.skipTest("node_modules/fake-indexeddb is missing; run `npm ci` at the sutram repo root to enable the outbox tests.")

    def _run(self, script_path: Path, cwd: Path, timeout: int = 20):
        res = subprocess.run(
            [self._node(), f"--import={JS_LOADER_PATH.as_uri()}", script_path.as_posix()],
            cwd=cwd.as_posix(),
            capture_output=True,
            text=True,
            timeout=timeout,
        )
        self.assertEqual(res.returncode, 0, f"Node test failed:\nSTDOUT:\n{res.stdout}\nSTDERR:\n{res.stderr}")
        return res

    def _run_script(self, body: str, needs_idb: bool = True):
        self._node()
        if needs_idb:
            self._require_fake_idb()
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            (tmp_path / "package.json").write_text(json.dumps({"type": "module"}), encoding="utf-8")
            script = PRELUDE + (IDB_PRELUDE if needs_idb else "") + body + "\nprocess.exit(0);\n"
            (tmp_path / "run_test.mjs").write_text(script, encoding="utf-8")
            return self._run(tmp_path / "run_test.mjs", tmp_path)

    def test_outbox_enqueue_collapse_and_drain(self):
        self._run_script(r"""
const { SutramDB, OutboxReconciler } = await import('sutram/offline.js');
await SutramDB.enqueueMutation('ws', '/api/ws/save', 'POST', {}, save('v1', 'h0'), 'save:a.md');
await SutramDB.enqueueMutation('ws', '/api/ws/save', 'POST', {}, save('v2', 'h1'), 'save:a.md');
const items = await SutramDB.getOutboxItems('ws');
assert.equal(items.length, 1, 'two saves of one file collapse into one row');
assert.equal(contentOf(items[0]), 'v2');
assert.equal(JSON.parse(items[0].bodyString).base_hash, 'h0', 'the collapsed row keeps the first base');
const sent = [];
await OutboxReconciler.drain('ws', async (path, opts) => { sent.push(JSON.parse(opts.body).content); return ok(); });
assert.deepEqual(sent, ['v2']);
assert.equal(await SutramDB.getOutboxCount('ws'), 0);
""")

    def test_s1_save_collapsed_into_in_flight_row_survives_the_drain(self):
        self._run_script(r"""
const { SutramDB, OutboxReconciler } = await import('sutram/offline.js');
await SutramDB.enqueueMutation('ws', '/api/ws/save', 'POST', {}, save('edit_1'), 'save:a.md');
let release; const gate = new Promise((r) => { release = r; });
let started; const inFlight = new Promise((r) => { started = r; });
const sent = [];
const send = async (path, opts) => {
    sent.push(JSON.parse(opts.body).content);
    if (sent.length === 1) { started(); await gate; }
    return ok();
};
const firstPass = OutboxReconciler.drain('ws', send);
await inFlight;
await SutramDB.enqueueMutation('ws', '/api/ws/save', 'POST', {}, save('edit_2'), 'save:a.md');
release();
await firstPass;
const left = await SutramDB.getOutboxItems('ws');
assert.equal(left.length, 1, 'the save queued while edit_1 was in flight must stay queued');
assert.equal(contentOf(left[0]), 'edit_2');
await OutboxReconciler.drain('ws', send);
assert.deepEqual(sent, ['edit_1', 'edit_2'], 'edit_2 is sent on the next pass');
assert.equal(await SutramDB.getOutboxCount('ws'), 0);

// The same holds when the in-flight save is refused: the newer save is not dead-lettered with it.
await SutramDB.enqueueMutation('ws', '/api/ws/save', 'POST', {}, save('edit_3'), 'save:a.md');
let release2; const gate2 = new Promise((r) => { release2 = r; });
let started2; const inFlight2 = new Promise((r) => { started2 = r; });
const refusedPass = OutboxReconciler.drain('ws', async () => { started2(); await gate2; return new Response('{}', { status: 422 }); });
await inFlight2;
await SutramDB.enqueueMutation('ws', '/api/ws/save', 'POST', {}, save('edit_4'), 'save:a.md');
release2();
await refusedPass;
assert.deepEqual((await SutramDB.getOutboxItems('ws')).map(contentOf), ['edit_4']);
assert.equal((await SutramDB.getDeadLetters('ws')).length, 0);
await OutboxReconciler.drain('ws', async () => ok());

// The host can move a kept row onto what the server now holds, so its replay is not a merge against its own earlier
// write (which ends in a conflict when the person kept typing on the same line). The pass reports it as 'kept'.
await SutramDB.enqueueMutation('ws', '/api/ws/save', 'POST', {}, JSON.stringify({ content: 'hel', base_hash: 'H0' }), 'save:b.md');
let release3; const gate3 = new Promise((r) => { release3 = r; });
let started3; const inFlight3 = new Promise((r) => { started3 = r; });
const rebasePass = OutboxReconciler.drain('ws', async () => { started3(); await gate3; return new Response(JSON.stringify({ base_hash: 'H1' }), { status: 200 }); }, {
    rebaseKeptRow: (kept, sent, response) => JSON.stringify({ ...JSON.parse(kept), base_hash: response.base_hash, base_content: JSON.parse(sent).content }),
});
await inFlight3;
await SutramDB.enqueueMutation('ws', '/api/ws/save', 'POST', {}, JSON.stringify({ content: 'hello', base_hash: 'H0' }), 'save:b.md');
release3();
const rebased = await rebasePass;
assert.equal(rebased.status, 'kept');
const [keptRow] = await SutramDB.getOutboxItems('ws');
assert.deepEqual(JSON.parse(keptRow.bodyString), { content: 'hello', base_hash: 'H1', base_content: 'hel' }, 'the kept save now starts from what landed');
await OutboxReconciler.drain('ws', async () => ok());

// A reply whose body stalls after its headers does not hold the drain.
await SutramDB.enqueueMutation('ws', '/api/ws/x', 'POST', {}, '{}', null);
const stalled = new Response(new ReadableStream({ start() {} }), { status: 200, headers: { 'Content-Type': 'application/json' } });
const r = await within(OutboxReconciler.drain('ws', async () => stalled, { requestTimeoutMs: 50 }), 2000, 'drain with a stalled body');
assert.ok(!r.error, String(r.error));
assert.equal(await SutramDB.getOutboxCount('ws'), 0, 'the request went through; only its body stalled');
""")

    def test_s4_retrying_a_dead_letter_never_replaces_a_newer_queued_edit(self):
        self._run_script(r"""
const { SutramDB, OutboxReconciler } = await import('sutram/offline.js');
const refuse = async () => new Response('{}', { status: 422 });
await SutramDB.enqueueMutation('ws', '/api/ws/save', 'POST', {}, save('old_refused'), 'save:a.md');
await OutboxReconciler.drain('ws', refuse);
assert.equal((await SutramDB.getDeadLetters('ws')).length, 1);
await SutramDB.enqueueMutation('ws', '/api/ws/save', 'POST', {}, save('newer_edit'), 'save:a.md');
const [dl] = await SutramDB.getDeadLetters('ws');
const result = await SutramDB.retryDeadLetter(dl);
const items = await SutramDB.getOutboxItems('ws');
assert.deepEqual(items.map(contentOf), ['newer_edit'], 'the newer queued edit must survive the retry');
assert.equal(result?.superseded, true, 'the retry reports that a newer edit superseded it');
assert.equal((await SutramDB.getDeadLetters('ws')).length, 0, 'the superseded dead letter is cleared');

// With no newer row for its collapseKey, a retry puts the dead letter back in the queue.
await SutramDB.enqueueMutation('ws2', '/api/ws2/save', 'POST', {}, save('b_refused'), 'save:a.md');
await OutboxReconciler.drain('ws2', refuse);
const [dlB] = await SutramDB.getDeadLetters('ws2');
assert.equal(contentOf(dlB), 'b_refused');
const resB = await SutramDB.retryDeadLetter(dlB);
assert.equal(resB?.requeued, true);
assert.deepEqual((await SutramDB.getOutboxItems('ws2')).map(contentOf), ['b_refused']);
assert.equal((await SutramDB.getDeadLetters('ws2')).length, 0);
assert.deepEqual((await SutramDB.getOutboxItems('ws')).map(contentOf), ['newer_edit'], 'other scopes are untouched');

// Retrying a dead letter twice (a double click, another tab) queues it once.
await OutboxReconciler.drain('ws2', async () => ok());
await SutramDB.enqueueMutation('ws3', '/api/ws3/x', 'POST', {}, '{"n":1}', null);
await OutboxReconciler.drain('ws3', refuse);
const [dlC] = await SutramDB.getDeadLetters('ws3');
await SutramDB.retryDeadLetter(dlC);
const again = await SutramDB.retryDeadLetter(dlC);
assert.equal(again?.gone, true);
assert.equal(await SutramDB.getOutboxCount('ws3'), 1, 'a keyless dead letter retried twice is queued once');
""")

    def test_s5_drain_classifies_401_429_and_other_4xx(self):
        self._run_script(r"""
const { SutramDB, OutboxReconciler } = await import('sutram/offline.js');
const seed = async () => {
    for (const p of ['/api/a', '/api/b']) await SutramDB.enqueueMutation('ws', p, 'POST', {}, JSON.stringify({ p }), null);
};
const clear = async () => {
    OutboxReconciler._backoffUntil = 0;
    await OutboxReconciler.drain('ws', async () => ok());
    for (const dl of await SutramDB.getDeadLetters('ws')) await SutramDB.deleteDeadLetter(dl._key);
};
const run = async (statusFor, headersFor = () => ({})) => {
    const sent = [];
    const result = await OutboxReconciler.drain('ws', async (path) => {
        sent.push(path);
        return new Response('{}', { status: statusFor(path), headers: headersFor(path) });
    });
    return { sent, result, queued: await SutramDB.getOutboxCount('ws'), dead: (await SutramDB.getDeadLetters('ws')).length };
};

// 401: keep every row queued, stop the pass, tell the host.
await seed();
const authEvents = [];
window.addEventListener('sutram-outbox-auth-required', (e) => authEvents.push(e.detail));
let r = await run((p) => p === '/api/a' ? 401 : 200);
assert.deepEqual(r.sent, ['/api/a'], '401 stops the pass');
assert.equal(r.dead, 0, '401 is never dead-lettered');
assert.equal(r.queued, 2);
assert.equal(r.result?.status, 'auth_required');
assert.equal(authEvents.length, 1, 'the host hears that sign-in is needed');
r = await run(() => 200);
assert.equal(r.queued, 0, 'a later drain sends the held rows');

// 429 with Retry-After: keep queued, stop, and skip drains until the wait is over.
await seed();
r = await run((p) => p === '/api/a' ? 429 : 200, (p) => p === '/api/a' ? { 'Retry-After': '1' } : {});
assert.deepEqual(r.sent, ['/api/a']);
assert.equal(r.dead, 0, '429 is never dead-lettered');
assert.equal(r.queued, 2);
assert.equal(r.result?.status, 'backoff');
r = await run(() => 200);
assert.deepEqual(r.sent, [], 'no request goes out while Retry-After has not passed');
await new Promise((res) => setTimeout(res, 1100));
r = await run(() => 200);
assert.equal(r.queued, 0, 'after Retry-After the queue drains');
await clear();

// 422 and 409: dead-lettered, and the pass goes on to the next row.
for (const status of [422, 409]) {
    await seed();
    r = await run((p) => p === '/api/a' ? status : 200);
    assert.deepEqual(r.sent, ['/api/a', '/api/b'], `${status} does not stop the pass`);
    assert.equal(r.dead, 1, `${status} goes to dead letters`);
    assert.equal(r.queued, 0);
    await clear();
}

// 5xx and 408: halt and keep the row.
for (const status of [500, 408]) {
    await seed();
    r = await run((p) => p === '/api/a' ? status : 200);
    assert.deepEqual(r.sent, ['/api/a'], `${status} halts the pass`);
    assert.equal(r.dead, 0);
    assert.equal(r.queued, 2);
    await clear();
}
""")

    def test_s6_hung_requests_time_out_to_the_cache_or_the_queue(self):
        self._run_script(r"""
const { SutramDB, OfflineHttpProvider, OutboxReconciler } = await import('sutram/offline.js');
const hang = () => new Promise(() => {});
const honourSignal = (url, opts = {}) => new Promise((resolve, reject) => {
    opts.signal?.addEventListener('abort', () => reject(opts.signal.reason || new DOMException('Aborted', 'AbortError')));
});
const provider = new OfflineHttpProvider({
    readTimeoutMs: 50, mutationTimeoutMs: 50,
    adapter: { fetchRaw: hang, probeHealth: async () => false }
});
await SutramDB.cacheVFSBlob('ws', '/api/ws/file?path=a.md', new Blob(['cached copy']));

// A read on a hung connection falls back to the cached copy within the bound.
let r = await within(provider.get('/api/ws/file?path=a.md', {}, 'ws'), 2000, 'provider.get on a hung connection');
assert.ok(!r.error, String(r.error));
assert.equal(await r.value.text(), 'cached copy');

// A caller's own timeout also falls back to the cache instead of rethrowing.
const callerTimed = new OfflineHttpProvider({ adapter: { fetchRaw: honourSignal, probeHealth: async () => false } });
r = await within(callerTimed.get('/api/ws/file?path=a.md', { signal: AbortSignal.timeout(30) }, 'ws'), 2000, 'get with a caller timeout');
assert.ok(!r.error, String(r.error));
assert.equal(await r.value.text(), 'cached copy');

// A caller's deliberate abort is still an abort.
const ctl = new AbortController();
const aborted = callerTimed.get('/api/ws/file?path=a.md', { signal: ctl.signal }, 'ws');
ctl.abort();
r = await within(aborted, 2000, 'get after a caller abort');
assert.equal(r.error?.name, 'AbortError');

// A save on a hung connection is queued, never lost.
r = await within(provider.executeMutation('/api/ws/save', 'POST', save('hung'), { collapseKey: 'save:a.md', plainHeaders: {} }, 'ws'), 2000, 'executeMutation on a hung connection');
assert.ok(!r.error, String(r.error));
assert.equal(r.value.status, 202);
assert.equal(await SutramDB.getOutboxCount('ws'), 1);

// A slow server that still answers is not out of reach: the write is not queued (it may still be handled, and a
// replay would send it twice), and the caller gets the timeout.
const slow = new OfflineHttpProvider({ mutationTimeoutMs: 50, adapter: { fetchRaw: hang, probeHealth: async () => true } });
r = await within(slow.executeMutation('/api/ws/other', 'POST', '{}', { plainHeaders: {} }, 'ws'), 2000, 'executeMutation on a slow server');
assert.equal(r.error?.name, 'TimeoutError', 'the slow write fails instead of being queued');
assert.equal(await SutramDB.getOutboxCount('ws'), 1);

// A caller's own timeout on a write is the caller's: rethrown, never queued, and the app does not go offline.
let wentOffline = false;
const callerWrite = new OfflineHttpProvider({ adapter: { fetchRaw: honourSignal, probeHealth: async () => false }, setOfflineState: (v) => { if (v) wentOffline = true; } });
r = await within(callerWrite.executeMutation('/auth/poll', 'POST', '{}', { plainHeaders: {}, signal: AbortSignal.timeout(30) }, 'ws'), 2000, 'write with a caller timeout');
assert.equal(r.error?.name, 'TimeoutError');
assert.equal(await SutramDB.getOutboxCount('ws'), 1, 'a caller timeout is not queued');
assert.equal(wentOffline, false, 'a caller timeout does not take the app offline');
await OutboxReconciler.drain('ws', async () => ok());
await SutramDB.enqueueMutation('ws', '/api/ws/save', 'POST', {}, save('replay'), 'save:a.md');

// A replay that hangs times out, keeps the row, and frees the drain for the next pass.
r = await within(OutboxReconciler.drain('ws', hang, { requestTimeoutMs: 50 }), 2000, 'drain on a hung connection');
assert.equal(await SutramDB.getOutboxCount('ws'), 1, 'the timed-out replay stays queued');
await OutboxReconciler.drain('ws', async () => ok());
assert.equal(await SutramDB.getOutboxCount('ws'), 0, 'the next pass runs and sends it');

// A save to something that still has an older queued save joins the queue instead of overtaking it online: the
// older one would otherwise replay on top of it.
const sentDirect = [];
const live = new OfflineHttpProvider({ adapter: { fetchRaw: async (u, o) => { sentDirect.push(o.body); return ok(); }, probeHealth: async () => true } });
await SutramDB.enqueueMutation('ws', '/api/ws/save', 'POST', {}, save('queued_older'), 'save:q.md');
r = await within(live.executeMutation('/api/ws/save', 'POST', save('newer_online'), { collapseKey: 'save:q.md', plainHeaders: {} }, 'ws'), 2000, 'save behind a queued save');
assert.equal(r.value.status, 202, 'queued, not sent');
assert.deepEqual(sentDirect, []);
assert.deepEqual((await SutramDB.getOutboxItems('ws')).filter(i => i.collapseKey === 'save:q.md').map(contentOf), ['newer_online'], 'collapsed into the queued save');
r = await within(live.executeMutation('/api/ws/save', 'POST', save('other_file'), { collapseKey: 'save:other.md', plainHeaders: {} }, 'ws'), 2000, 'unrelated save');
assert.equal(sentDirect.length, 1, 'a save with nothing queued for it goes straight out');
await OutboxReconciler.drain('ws', async () => ok());

// Defaults exist and are bounded.
const defaults = new OfflineHttpProvider();
assert.ok(defaults.readTimeoutMs > 0 && defaults.readTimeoutMs <= 30000);
assert.ok(defaults.mutationTimeoutMs > 0 && defaults.mutationTimeoutMs <= 60000);
""")

    def test_s6_bootstrap_on_a_hung_connection_times_out(self):
        self._run_script(r"""
const { AkasaBackendAdapter } = await import('sutram/client.js');
const hang = () => new Promise(() => {});
const adapter = new AkasaBackendAdapter({ fetchImpl: hang, bootstrapTimeoutMs: 50, readTimeoutMs: 70, mutationTimeoutMs: 90 });
const r = await within(adapter.bootstrap(), 2000, 'bootstrap on a hung connection');
assert.equal(r.error?.name, 'TimeoutError', 'a hung bootstrap rejects, so the host can take its offline branch');
assert.equal(adapter.offlineProvider.readTimeoutMs, 70, 'the adapter passes read timeouts to its provider');
assert.equal(adapter.offlineProvider.mutationTimeoutMs, 90);
assert.ok(new AkasaBackendAdapter({ fetchImpl: hang }).bootstrapTimeoutMs > 0, 'bootstrap has a default bound');
""", needs_idb=False)

    def test_s7_indexeddb_aborts_settle_and_connections_yield_to_upgrades(self):
        self._run_script(r"""
const { SutramDB, OutboxReconciler } = await import('sutram/offline.js');
const abortAfter = (method) => {
    const orig = IDBObjectStore.prototype[method];
    IDBObjectStore.prototype[method] = function (...args) {
        const req = orig.apply(this, args);
        req.addEventListener('success', () => { try { req.transaction.abort(); } catch (_) {} });
        return req;
    };
    return () => { IDBObjectStore.prototype[method] = orig; };
};

// An enqueue whose transaction aborts at commit (as a quota failure does) must reject, not hang.
let restore = abortAfter('add');
let r = await within(SutramDB.enqueueMutation('ws', '/api/x', 'POST', {}, '{}', null), 2000, 'enqueueMutation on an aborted transaction');
restore();
assert.ok(r.error, 'an aborted enqueue rejects');
assert.equal(await SutramDB.getOutboxCount('ws'), 0);

// A drain whose delete aborts must settle and release its lock; the row stays for the next pass.
await SutramDB.enqueueMutation('ws', '/api/x', 'POST', {}, '{}', null);
restore = abortAfter('delete');
r = await within(OutboxReconciler.drain('ws', async () => ok()), 2000, 'drain with an aborted delete');
restore();
assert.equal(await SutramDB.getOutboxCount('ws'), 1);
await within(OutboxReconciler.drain('ws', async () => ok()), 2000, 'second drain');
assert.equal(await SutramDB.getOutboxCount('ws'), 0, 'the lock was released, so the next pass ran');

// An open connection closes when another context upgrades or deletes the database, and reopens on next use.
await SutramDB.getDB();
const del = new Promise((resolve, reject) => {
    const q = indexedDB.deleteDatabase('sutram_offline_db');
    q.onsuccess = () => resolve();
    q.onerror = () => reject(q.error);
});
await within(del, 2000, 'deleteDatabase while SutramDB holds a connection');
r = await within(SutramDB.getOutboxCount('ws'), 2000, 'reopen after versionchange');
assert.equal(r.value, 0);
""")

    def test_s8_a_second_tab_hears_reconciled(self):
        self._run_script(r"""
import { register } from 'node:module';
import { BroadcastChannel as NodeBroadcastChannel } from 'node:worker_threads';
// Each "tab" is its own instance of offline.js: the same file imported under a different query string.
register('data:text/javascript,' + encodeURIComponent(`
import fs from 'node:fs';
export async function load(url, context, nextLoad) {
    if (url.startsWith('file://') && url.includes('.js?')) {
        return { format: 'module', source: fs.readFileSync(new URL(url.split('?')[0]), 'utf-8'), shortCircuit: true };
    }
    return nextLoad(url, context);
}`));
globalThis.BroadcastChannel = NodeBroadcastChannel;
const tabA = await import(__OFFLINE__ + '?tab=a');
const tabB = await import(__OFFLINE__ + '?tab=b');
assert.notEqual(tabA.OutboxReconciler, tabB.OutboxReconciler);
const heardA = [], heardB = [];
tabA.OutboxReconciler.subscribeReconciled((d) => heardA.push(d));
tabB.OutboxReconciler.subscribeReconciled((d) => heardB.push(d));
await tabA.SutramDB.enqueueMutation('ws', '/api/x', 'POST', {}, '{}', null);
await tabA.OutboxReconciler.drain('ws', async () => ok());
for (let i = 0; i < 50 && heardB.length === 0; i++) await new Promise((r) => setTimeout(r, 20));
assert.equal(heardB.length, 1, 'the other tab hears that the outbox was reconciled');
assert.equal(heardB[0].scopeId, 'ws');
assert.equal(heardB[0].remaining, 0);
assert.equal(heardB[0].fromOtherTab, true);
assert.equal(heardA.length, 1, 'the draining tab hears it once, locally');
assert.equal(heardA[0].fromOtherTab, false);
""".replace("__OFFLINE__", json.dumps(OFFLINE_JS_URL)))

    def test_s3_staging_uses_the_new_page_and_skips_files_the_build_dropped(self):
        self._run_script(r"""
const { ensureSutramAppShellCached, reportSutramBuildBooted } = await import('sutram/shell_vault.js');
class FakeCache {
    constructor() { this.store = new Map(); }
    _key(req) { return new URL(typeof req === 'string' ? req : req.url, 'https://box.tailnet.ts.net').pathname; }
    async match(req) { const hit = this.store.get(this._key(req)); return hit ? hit.clone() : undefined; }
    async put(req, res) { this.store.set(this._key(req), res.clone()); }
    async delete(req) { return this.store.delete(this._key(req)); }
    has(path) { return this.store.has(path); }
}
class FakeCacheStorage {
    constructor() { this.map = new Map(); }
    async open(name) { if (!this.map.has(name)) this.map.set(name, new FakeCache()); return this.map.get(name); }
    async keys() { return Array.from(this.map.keys()); }
    async delete(name) { return this.map.delete(name); }
}
globalThis.caches = new FakeCacheStorage();
globalThis.location.origin = 'https://box.tailnet.ts.net';
// The running page is build A: it loaded old.js (dropped from B) and shared.js.
document.querySelectorAll = (sel) => sel.includes('script[src]')
    ? [{ getAttribute: (k) => k === 'src' ? '/static/old.js' : null }, { getAttribute: (k) => k === 'src' ? '/static/shared.js' : null }]
    : [];
let build = 'B';
let status = {};
const shellHtml = () => `<!DOCTYPE html><html><head><meta name="sutram-build-id" content="${build}">
<script type="importmap">{"imports":{"lib":"/static/lib.js","cdn":"https://cdn.example.com/x.js","pkg/":"/static/pkg/"}}</script>
<link rel="stylesheet" href="/static/app.css">
<link rel="modulepreload" href="/static/pre.js">
<link rel="icon" href="/static/favicon.ico">
<script type="module" src="/static/new.js"></script>
<script src="https://cdn.example.com/y.js"></script>
</head><body></body></html>`;
const fetched = [];
globalThis.fetch = async (input) => {
    const path = new URL(typeof input === 'string' ? input : input.url, 'https://box.tailnet.ts.net').pathname;
    fetched.push(path);
    if (path === '/') return new Response(shellHtml(), { status: 200, headers: { 'X-Sutram-Build-ID': build } });
    const s = status[path] ?? 200;
    if (s === 'throw') throw new TypeError('Failed to fetch');
    return new Response(`${build}:${path}`, { status: s });
};
const stage = (opts = {}) => ensureSutramAppShellCached({ buildId: 'A', force: true, ...opts });

// 1. The staged build holds what the new page needs, and a file only the old page listed (404) is skipped.
status = { '/static/old.js': 404 };
let res = await stage({ assetsFromShell: (html) => html.includes(`content="${build}"`) ? ['/static/extra.js'] : [] });
assert.equal(res.complete, true, 'a 404 for a file only the old page listed must not fail staging');
assert.equal(res.updated, true);
const cacheB = await caches.open('sutram-build-B');
for (const p of ['/static/new.js', '/static/pre.js', '/static/app.css', '/static/lib.js', '/static/extra.js', '/static/shared.js']) {
    assert.ok(cacheB.has(p), `staged build is missing ${p}`);
}
assert.ok(!cacheB.has('/static/old.js'));
assert.ok(!fetched.includes('/static/pkg/'), 'an import map prefix is not a file');
assert.ok(!fetched.includes('/x.js') && !fetched.includes('/y.js'), 'cross-origin assets are never fetched');

// 2. A 410 for an old-only file is skipped the same way.
build = 'C'; status = { '/static/old.js': 410 };
res = await stage();
assert.equal(res.complete, true);

// 3. A 5xx for a file the new page needs leaves the build incomplete.
build = 'D'; status = { '/static/new.js': 503 };
res = await stage();
assert.equal(res.complete, false, 'a 5xx for a new-page asset must leave staging incomplete');

// 4. A 404 for a file the new page needs leaves it incomplete too.
build = 'E'; status = { '/static/pre.js': 404 };
res = await stage();
assert.equal(res.complete, false, 'a 404 for a new-page asset must leave staging incomplete');

// 5. A network error, even for an old-only file, leaves it incomplete.
build = 'F'; status = { '/static/old.js': 'throw' };
res = await stage();
assert.equal(res.complete, false, 'a network error must leave staging incomplete');

// 6. Re-verifying the running build keeps the build the service worker holds as a fallback, and clears the rest.
build = 'G'; status = {};
const meta = await caches.open('sutram-meta');
await (await caches.open('sutram-build-OLD')).put('/', new Response('old shell'));
await meta.put('/__sutram_previous_build__', new Response('sutram-build-OLD'));
res = await ensureSutramAppShellCached({ buildId: 'G', force: true });
assert.equal(res.complete, true);
assert.equal(res.updated, false);
const left = await caches.keys();
assert.ok(left.includes('sutram-build-OLD'), 'the kept fallback build survives');
assert.ok(!left.includes('sutram-build-C'), 'other builds are cleared');

// 7. The boot report helper tells the service worker which build booted.
const posted = [];
navigator.serviceWorker = { controller: { postMessage: (m) => posted.push(m) } };
document.querySelector = (sel) => sel.includes('build-id') ? { content: 'B' } : null;
assert.equal(reportSutramBuildBooted(), true);
assert.deepEqual(posted, [{ type: 'SUTRAM_BUILD_BOOTED', buildId: 'B', cacheName: 'sutram-build-B' }]);

// 8. A build that fell back is not offered again by a background sync; a forced sync (the person asking for an
//    update) gives it another chance.
status = {};
build = 'C';
await meta.put('/__sutram_failed_build__', new Response('sutram-build-C', { status: 200 }));
await meta.delete('/__sutram_pending_build__');
const ready = [];
res = await stage({ force: false, onUpdateReady: (id) => ready.push(id) });
assert.equal(res.updated, false);
assert.equal(res.failed, true);
assert.deepEqual(ready, [], 'no "update ready" for a build that already failed here');
assert.equal(await meta.match('/__sutram_pending_build__'), undefined);
res = await stage({ onUpdateReady: (id) => ready.push(id) });
assert.equal(res.updated, true, 'a forced sync stages it again');
assert.equal(await meta.match('/__sutram_failed_build__'), undefined, 'and clears the record');
""", needs_idb=False)

    def test_s3_service_worker_keeps_the_old_build_until_the_new_one_boots(self):
        self._node()
        self._run(JS_TEST_DIR / "sw_core_promotion.mjs", PROJECT_ROOT)

    def test_sw_core_staging_through_the_real_fetch_handler(self):
        self._node()
        self._run(JS_TEST_DIR / "sw_core_staging.mjs", PROJECT_ROOT)


if __name__ == "__main__":
    unittest.main()
