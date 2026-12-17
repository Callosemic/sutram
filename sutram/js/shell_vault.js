// sutram/js/shell_vault.js
// The App Shell Vault: stages each build's shell and assets in its own cache (ensureSutramAppShellCached), registers
// the service worker, and tells it when a build booted or should fall back. The package entry (index.js) exports it.
import { OFFLINE_DEFAULT_TIMEOUTS, fetchWithTimeout } from './net_timeouts.js';
const getBackendAdapter = () => globalThis.__SUTRAM_BACKEND_ADAPTER__ || (typeof window !== 'undefined' && window.Sutram?.backendAdapter) || null;

export async function purgeSutramCaches({ forceWhenOffline = false } = {}) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false && !forceWhenOffline) {
        console.warn('[Sutram Offline] Refusing to purge Service Worker & CacheStorage while offline.');
        return false;
    }
    if (typeof caches !== 'undefined') {
        try {
            const keys = await caches.keys();
            await Promise.all(keys.map(k => caches.delete(k)));
        } catch (e) {}
    }
    if ('serviceWorker' in navigator) {
        try {
            const regs = await navigator.serviceWorker.getRegistrations();
            for (const reg of regs) await reg.unregister();
        } catch (e) {}
    }
    return true;
}

function _isCacheableBuildResponse(res) {
    if (!res || res.status !== 200 || res.redirected) return false;
    if (res.type && res.type !== 'basic' && res.type !== 'default') return false;
    if (res.url && typeof window !== 'undefined' && window.location?.origin) {
        try { if (new URL(res.url, window.location.origin).origin !== window.location.origin) return false; } catch (_) { return false; }
    }
    return true;
}

// The assets a shell page names itself: import map targets, script sources, stylesheets and module preloads.
function _attrsOf(tagText) {
    const attrs = {};
    const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
    let m;
    while ((m = re.exec(tagText)) !== null) attrs[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? '';
    return attrs;
}

function _shellAssetsFromHtml(htmlText) {
    const urls = new Set();
    if (!htmlText || typeof htmlText !== 'string') return urls;
    const scriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
    let m;
    while ((m = scriptRe.exec(htmlText)) !== null) {
        const attrs = _attrsOf(m[1]);
        if (String(attrs.type || '').toLowerCase() === 'importmap') {
            // A target ending in '/' maps a prefix, not a file.
            try { Object.values(JSON.parse(m[2] || '{}').imports || {}).forEach(u => { if (typeof u === 'string' && !u.endsWith('/')) urls.add(u); }); } catch (_) {}
        } else if (attrs.src) {
            urls.add(attrs.src);
        }
    }
    const linkRe = /<link\b([^>]*)>/gi;
    while ((m = linkRe.exec(htmlText)) !== null) {
        const attrs = _attrsOf(m[1]);
        const rels = String(attrs.rel || '').toLowerCase().split(/\s+/);
        if (attrs.href && (rels.includes('stylesheet') || rels.includes('modulepreload'))) urls.add(attrs.href);
    }
    return urls;
}

const PREVIOUS_BUILD_MARKER = '/__sutram_previous_build__';
const FAILED_BUILD_MARKER = '/__sutram_failed_build__';

// Tells the service worker that this page booted, so it may retire the build it kept as a fallback. The host calls
// this once its boot has succeeded. Returns false when no service worker controls the page.
export function reportSutramBuildBooted(options = {}) {
    if (typeof navigator === 'undefined' || !navigator.serviceWorker?.controller) return false;
    const adapter = options.adapter || getBackendAdapter();
    const buildId = options.buildId
        || (typeof window !== 'undefined' && window.SUTRAM_BUILD_ID)
        || (typeof document !== 'undefined' && document?.querySelector?.('meta[name$="-build-id"]')?.content)
        || adapter?.getBuildId?.()
        || null;
    navigator.serviceWorker.controller.postMessage({
        type: 'SUTRAM_BUILD_BOOTED',
        buildId: buildId ? String(buildId) : null,
        cacheName: buildId ? `sutram-build-${buildId}` : null
    });
    return true;
}

// Asks the service worker to serve the build it kept as a fallback from the next page load on, e.g. from a crash
// screen. Resolves true once it has, false when no earlier build is kept (or no worker answers within timeoutMs).
// Pages that cannot load this module can post { type: 'SUTRAM_ROLLBACK_BUILD' } with a MessageChannel port themselves.
export function requestSutramBuildRollback({ timeoutMs = 3000 } = {}) {
    if (typeof navigator === 'undefined' || !navigator.serviceWorker?.controller) return Promise.resolve(false);
    return new Promise((resolve) => {
        const channel = new MessageChannel();
        const timer = setTimeout(() => resolve(false), timeoutMs);
        channel.port1.onmessage = (e) => { clearTimeout(timer); resolve(Boolean(e.data?.done)); };
        navigator.serviceWorker.controller.postMessage({ type: 'SUTRAM_ROLLBACK_BUILD' }, [channel.port2]);
    });
}

let _shellSyncInFlight = null;
let _shellSettled = null;

// One app-shell sync at a time: concurrent callers share the run in flight, and once a build has been
// fully staged or verified, later calls return that result until the backend reports a different build.
export function ensureSutramAppShellCached(options = {}) {
    const adapter = options.adapter || getBackendAdapter();
    const observedBuildId = (adapter && typeof adapter.getBuildId === 'function') ? adapter.getBuildId() : null;
    if (!options.force && _shellSettled && observedBuildId && observedBuildId === _shellSettled.buildId) {
        return Promise.resolve({ ..._shellSettled, skipped: true });
    }
    if (_shellSyncInFlight) {
        return _shellSyncInFlight.then((res) => {
            if (res?.updated && typeof options.onUpdateReady === 'function') {
                try { options.onUpdateReady(res.buildId, res.cacheName); } catch (_) {}
            }
            return res;
        });
    }
    _shellSyncInFlight = _syncAppShell(options)
        .then((res) => {
            if (res?.complete && res.buildId) _shellSettled = res;
            return res;
        })
        .finally(() => { _shellSyncInFlight = null; });
    return _shellSyncInFlight;
}

async function _syncAppShell(options = {}) {
    if (typeof window === 'undefined' || typeof caches === 'undefined' || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
        return { complete: false, updated: false };
    }
    const adapter = options.adapter || getBackendAdapter();
    // Each staging request is bounded: one that hangs would otherwise hold the sync (and Update app) until a reload.
    const netFetch = (url, fetchOpts) => fetchWithTimeout((opts) => ((adapter && typeof adapter.fetchRaw === 'function')
        ? adapter.fetchRaw(url, opts)
        : fetch(url, opts)), fetchOpts, options.requestTimeoutMs ?? OFFLINE_DEFAULT_TIMEOUTS.readMs);

    const {
        cacheVersion = 'v9',
        buildId = (typeof window !== 'undefined' && (window.SUTRAM_BUILD_ID || document?.querySelector?.('meta[name="sutram-build-id"]')?.content)) || adapter?.getBuildId?.() || null,
        buildIdHeader = 'X-Sutram-Build-ID',
        serverBuildIdUrl = null,
        staticPathPrefix = '/static/',
        excludePathPrefix = null,
        additionalAssets = [],
        assetsFromShell = null,
        onLog = null,
        onUpdateReady = null
    } = options;

    try {
        const rootRes = await netFetch('/', { cache: 'no-cache', credentials: 'same-origin', headers: { 'X-Sutram-Revalidate': '1' } });
        if (!_isCacheableBuildResponse(rootRes)) return { complete: false, updated: false };

        let discoveredBuildId = null;
        if (serverBuildIdUrl) {
            try {
                const bRes = await netFetch(serverBuildIdUrl, { cache: 'no-store', credentials: 'same-origin' });
                if (_isCacheableBuildResponse(bRes)) {
                    const bData = await bRes.json().catch(() => ({}));
                    if (bData?.build_id) discoveredBuildId = String(bData.build_id);
                }
            } catch (_) {}
        }

        const rootHtml = await rootRes.clone().text().catch(() => '');
        const metaMatch = rootHtml.match(/<meta\s+name=["'][^"']*build-id["']\s+content=["']([^"']+)["']/i);
        const headerBuildId = discoveredBuildId
            || rootRes.headers?.get?.(buildIdHeader)
            || rootRes.headers?.get?.('X-Akasa-Build-ID')
            || rootRes.headers?.get?.('X-Sutram-Build-ID')
            || adapter?.getBuildId?.()
            || (metaMatch ? metaMatch[1] : null);
        const effectiveBuildId = headerBuildId || buildId || cacheVersion;
        const isNewerBuild = Boolean(buildId && headerBuildId && headerBuildId !== buildId);
        const targetCacheName = effectiveBuildId ? `sutram-build-${effectiveBuildId}` : `sutram-offline-${cacheVersion}`;

        // What the new shell needs comes from the fetched page itself, plus whatever the host reads from it.
        const shellUrls = _shellAssetsFromHtml(rootHtml);
        if (typeof assetsFromShell === 'function') {
            try { ((await assetsFromShell(rootHtml)) || []).forEach(u => { if (u) shellUrls.add(u); }); } catch (_) {}
        }
        // What the running page loaded is a best guess for the files it pulls in lazily; a build may have dropped some.
        const candidateUrls = new Set((typeof additionalAssets === 'function' ? additionalAssets() : additionalAssets) || []);
        if (typeof document !== 'undefined') {
            document.querySelectorAll('script[type="importmap"]').forEach(el => {
                try { Object.values(JSON.parse(el.textContent || '{}').imports || {}).forEach(u => { if (typeof u === 'string') candidateUrls.add(u); }); } catch (_) {}
            });
            document.querySelectorAll('link[rel="stylesheet"], link[rel="modulepreload"], script[src]').forEach(el => {
                const raw = el.getAttribute('href') || el.getAttribute('src');
                if (raw) candidateUrls.add(raw);
            });
        }
        if (typeof window.performance?.getEntriesByType === 'function') {
            window.performance.getEntriesByType('resource').forEach(r => {
                if (r.name && r.name.includes(staticPathPrefix) && (!excludePathPrefix || !r.name.includes(excludePathPrefix))) candidateUrls.add(r.name);
            });
        }

        const toPaths = (urls) => {
            const paths = new Set();
            urls.forEach(rawUrl => {
                if (!rawUrl) return;
                try {
                    const u = new URL(rawUrl, window.location.origin);
                    if (u.origin === window.location.origin && u.pathname !== '/recovery' && (!excludePathPrefix || !u.pathname.startsWith(excludePathPrefix))) {
                        paths.add(u.pathname);
                    }
                } catch (_) {}
            });
            return paths;
        };
        const requiredPaths = toPaths(shellUrls);
        const uniquePaths = Array.from(new Set([...requiredPaths, ...toPaths(candidateUrls)]));
        const cache = await caches.open(targetCacheName);
        await cache.put('/', rootRes.clone());
        await cache.put('/__sutram_app_shell__', rootRes.clone());

        // Only when the build ID hashes every served asset: a complete cache for this build already holds them all.
        if (options.trustBuildId && !isNewerBuild && await cache.match('/__sutram_active_build__')) {
            return { complete: true, updated: false, buildId: effectiveBuildId, cacheName: targetCacheName };
        }

        let syncedCount = 0, failedCount = 0, skippedCount = 0;
        // A few requests at a time, so the sweep never starves the host's own requests for connections.
        const pending = uniquePaths.filter(p => p !== '/');
        const workerCount = Math.max(1, Math.min(Number(options.concurrency) || 4, pending.length));
        await Promise.all(Array.from({ length: workerCount }, async () => {
            while (pending.length > 0) {
                const pathname = pending.shift();
                try {
                    // Revalidate against the copy already cached: an unchanged file comes back as a bodiless 304.
                    // The lookup is only an optimization, so a failed one means a plain fetch, never a failed asset.
                    let previous = null;
                    try { previous = typeof caches.match === 'function' ? await caches.match(pathname) : null; } catch (_) {}
                    const etag = previous?.headers?.get('ETag') || null;
                    const headers = { 'X-Sutram-Revalidate': '1' };
                    if (etag) headers['If-None-Match'] = etag;
                    const res = await netFetch(pathname, { cache: etag ? 'no-store' : 'no-cache', priority: 'low', credentials: 'same-origin', headers });
                    if (res && res.status === 304 && previous) { await cache.put(pathname, previous.clone()); syncedCount++; }
                    else if (_isCacheableBuildResponse(res)) { await cache.put(pathname, res.clone()); syncedCount++; }
                    // Gone from the server and not named by the new page: not part of this build.
                    else if (res && (res.status === 404 || res.status === 410) && !requiredPaths.has(pathname)) skippedCount++;
                    else failedCount++;
                } catch (_) { failedCount++; }
            }
        }));

        if (skippedCount > 0 && onLog) onLog(`App Shell Vault [${effectiveBuildId}]: ${skippedCount} file(s) the previous page loaded are not in this build.`, 'info');
        if (failedCount === 0) {
            await cache.put('/__sutram_active_build__', new Response(targetCacheName, { status: 200 }));
            const meta = await caches.open('sutram-meta');
            // A build that fell back is not offered again by background syncs; a forced sync (the person asking for an
            // update) gives it another chance.
            const failedBuild = await meta.match(FAILED_BUILD_MARKER).then(r => (r ? r.text() : null)).catch(() => null);
            if (failedBuild === targetCacheName) {
                if (!options.force) return { complete: true, updated: false, failed: true, buildId: effectiveBuildId, cacheName: targetCacheName };
                await meta.delete(FAILED_BUILD_MARKER);
            }
            if (isNewerBuild) {
                await meta.put('/__sutram_pending_build__', new Response(targetCacheName, { status: 200 }));
                if (syncedCount > 0 && onLog) onLog(`App Shell Vault [${effectiveBuildId}]: Staged ${syncedCount} boot module asset(s) for the next load.`, 'success');
                if (typeof onUpdateReady === 'function') onUpdateReady(effectiveBuildId, targetCacheName);
                return { complete: true, updated: true, buildId: effectiveBuildId, cacheName: targetCacheName };
            }
            await meta.put('/__sutram_active_build__', new Response(targetCacheName, { status: 200 }));
            if (typeof navigator !== 'undefined' && navigator.serviceWorker?.controller) {
                navigator.serviceWorker.controller.postMessage({ type: 'ACTIVATE_BUILD_CACHE', cacheName: targetCacheName, buildId: effectiveBuildId });
            }
            // The build the service worker keeps as a fallback stays until a boot report retires it.
            const keptPrevious = await meta.match(PREVIOUS_BUILD_MARKER).then(r => (r ? r.text() : null)).catch(() => null);
            const allKeys = await caches.keys();
            await Promise.all(allKeys.filter(k => (k.startsWith('sutram-build-') || k.startsWith('sutram-offline-')) && k !== targetCacheName && k !== keptPrevious).map(k => caches.delete(k)));
            if (syncedCount > 0 && onLog) onLog(`App Shell Vault [${effectiveBuildId}]: Synced ${syncedCount} boot module asset(s).`, 'success');
            return { complete: true, updated: false, buildId: effectiveBuildId, cacheName: targetCacheName };
        }
        return { complete: false, updated: false, buildId: effectiveBuildId, cacheName: targetCacheName };
    } catch (_) { return { complete: false, updated: false }; }
}

export function bootSutramServiceWorker(options = {}) {
    const {
        swUrl = '/sw.js',
        staticPathPrefix = '/static/',
        excludePathPrefix = null,
        additionalAssets = [],
        isReconciling = () => false,
        subscribeReconciling = null,
        onStatus = null,
        onLog = null,
        onError = null,
        shellSyncDelayMs = 4000
    } = options;

    if (!('serviceWorker' in navigator)) {
        if (onError) {
            onError("Offline mode disabled: Service Workers require a secure context (HTTPS or localhost).");
        }
        return;
    }

    const hadControllerOnBoot = Boolean(navigator.serviceWorker.controller);

    const syncShellVault = () => {
        ensureSutramAppShellCached({
            staticPathPrefix,
            excludePathPrefix,
            additionalAssets,
            onLog
        }).catch(() => {});
    };

    const trackInstallingWorker = (worker) => {
        if (!worker) return;
        worker.addEventListener('statechange', () => {
            if (worker.state === 'installed') {
                syncShellVault();
                if (hadControllerOnBoot) {
                    if (isReconciling()) {
                        console.log('New update deferred until outbox drains...');
                        window.addEventListener('sutram-sync-complete', () => {
                            worker.postMessage({ type: 'SKIP_WAITING' });
                            window.location.reload();
                        }, { once: true });
                    } else {
                        console.log('New update available. Refreshing...');
                        worker.postMessage({ type: 'SKIP_WAITING' });
                        window.location.reload();
                    }
                }
            } else if (worker.state === 'activated') {
                syncShellVault();
            }
        });
    };

    navigator.serviceWorker.register(swUrl).then(reg => {
        if (onStatus) onStatus("Service Worker Active", 3000);
        // Let the host's boot requests go first; a sync started elsewhere in the meantime is shared, not repeated.
        setTimeout(syncShellVault, Math.max(0, Number(shellSyncDelayMs) || 0));

        if (reg.installing) {
            trackInstallingWorker(reg.installing);
        }

        reg.addEventListener('updatefound', () => {
            trackInstallingWorker(reg.installing);
        });

        if (typeof subscribeReconciling === 'function') {
            subscribeReconciling((isRec) => {
                if (navigator.serviceWorker.controller) {
                    navigator.serviceWorker.controller.postMessage({ type: 'SET_RECONCILING', value: isRec });
                }
            });
        }
    }).catch(err => {
        if (onError) onError("SW Registration Failed: " + err.message);
    });
}
