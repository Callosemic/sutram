// sutram/js/offline.js
// Phase 1: Sutram Offline Micro-Kernel
import { OFFLINE_DEFAULT_TIMEOUTS, fetchWithTimeout, withinTimeout as _within, retryAfterMs as _retryAfterMs } from './net_timeouts.js';
export { OFFLINE_DEFAULT_TIMEOUTS, fetchWithTimeout };
const getBackendAdapter = () => globalThis.__SUTRAM_BACKEND_ADAPTER__ || (typeof window !== 'undefined' && window.Sutram?.backendAdapter) || null;
const DB_NAME = 'sutram_offline_db', DB_VERSION = 4;
const _idbOnly = (val) => (typeof IDBKeyRange !== 'undefined' ? IDBKeyRange.only(val) : val);
// A transaction can end in abort with no error event (a quota failure at commit does), so every promise over one
// settles on complete, error and abort alike.
const _txFailure = (tx) => tx?.error || new DOMException('IndexedDB transaction aborted', 'AbortError');
const _txDone = (tx) => new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(_txFailure(tx));
    tx.onabort = () => reject(_txFailure(tx));
});

export function emitOfflineTelemetry(message, type = 'info', category = 'offline', details = null, scopeId = 'default') {
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('sutram:offline-telemetry', {
            detail: { timestamp: Date.now(), type, category, message, details, scopeId }
        }));
        if (typeof window.Sutram?.offlineLog === 'function') window.Sutram.offlineLog(message, type, details);
    }
}

export class SutramDB {
    static _lruBuffer = new Map();

    static subscribeTelemetry(listener) {
        if (typeof window === 'undefined' || typeof listener !== 'function') return () => {};
        const handler = (e) => listener(e.detail || {});
        window.addEventListener('sutram:offline-telemetry', handler);
        return () => window.removeEventListener('sutram:offline-telemetry', handler);
    }
    static _lruFlushTimer = null;
    static _tenantAgnosticUrlPredicate = (filepath) => !String(filepath || '').includes('://');

    static configure(options = {}) {
        if (typeof options.isTenantAgnosticUrl === 'function') {
            this._tenantAgnosticUrlPredicate = options.isTenantAgnosticUrl;
        }
    }

    static _scheduleLRUFlush(delayMs = 5000) {
        if (this._lruFlushTimer) return;
        this._lruFlushTimer = setTimeout(() => {
            this._lruFlushTimer = null;
            if (typeof requestIdleCallback === 'function') {
                requestIdleCallback(() => { this._flushLRUQueue().catch(() => {}); });
            } else {
                this._flushLRUQueue().catch(() => {});
            }
        }, delayMs);
    }

    static async _flushLRUQueue() {
        if (this._lruFlushTimer) {
            clearTimeout(this._lruFlushTimer);
            this._lruFlushTimer = null;
        }
        if (!this._lruBuffer || this._lruBuffer.size === 0) return;
        const pendingEntries = Array.from(this._lruBuffer.entries());
        this._lruBuffer.clear();

        const db = await this.getDB();
        return new Promise((resolve) => {
            const tx = db.transaction('manifest_cache', 'readwrite');
            const store = tx.objectStore('manifest_cache');
            const req = store.get('vfs_lru_index');
            req.onsuccess = () => {
                const indexMap = (req.result && typeof req.result === 'object') ? req.result : {};
                for (const [k, ts] of pendingEntries) {
                    if (ts === null) delete indexMap[k];
                    else indexMap[k] = ts;
                }
                store.put(indexMap, 'vfs_lru_index');
            };
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
            tx.onabort = () => resolve();
        });
    }

    // Forget the connection so the next getDB() opens a fresh one.
    static _dropDB(db) {
        try { db?.close(); } catch (_) {}
        if (this._db !== db) return;
        this._db = null;
        this._dbPromise = null;
    }

    static async getDB() {
        if (this._db) return this._db;
        if (this._dbPromise) return this._dbPromise;
        const promise = new Promise((resolve, reject) => {
            const req = indexedDB.open(DB_NAME, DB_VERSION);
            // Another tab holds an older connection open. Its versionchange handler closes it; if it never does
            // (old code), give up after a while so callers settle, and let a later call try again.
            let blockedTimer = null, gaveUp = false;
            req.onblocked = () => {
                if (blockedTimer) return;  // fires once per blocking tab; one timer is enough
                emitOfflineTelemetry('Offline database upgrade is waiting for another tab to close it.', 'warning', 'storage');
                blockedTimer = setTimeout(() => {
                    gaveUp = true;
                    if (this._dbPromise === promise) this._dbPromise = null;
                    reject(new DOMException('IndexedDB open blocked by another tab', 'InvalidStateError'));
                }, 10000);
            };
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains('vfs_cache')) db.createObjectStore('vfs_cache');
                if (!db.objectStoreNames.contains('manifest_cache')) db.createObjectStore('manifest_cache');
                if (!db.objectStoreNames.contains('sutram_outbox')) {
                    db.createObjectStore('sutram_outbox', { autoIncrement: true }).createIndex('by_scope', 'scope_id');
                }
                if (!db.objectStoreNames.contains('dead_letter')) db.createObjectStore('dead_letter', { autoIncrement: true });
            };
            req.onsuccess = () => {
                clearTimeout(blockedTimer);
                const db = req.result;
                // This open was given up on, and a later call may have opened its own connection: don't keep two.
                if (gaveUp) { db.close(); return; }
                // Another context is upgrading or deleting the database: step aside, and reopen on next use.
                db.onversionchange = () => this._dropDB(db);
                db.onclose = () => this._dropDB(db);
                this._db = db;
                resolve(db);
            };
            req.onerror = () => { clearTimeout(blockedTimer); if (this._dbPromise === promise) this._dbPromise = null; reject(req.error); };
        });
        this._dbPromise = promise;
        return promise;
    }
    static _normalizeCacheKey(scopeId, filepath) {
        const clean = String(filepath || '').replace(/([?&])t=\d+&?/, '$1').replace(/[?&]$/, '');
        return `${scopeId}::${clean}`;
    }
    static async cacheVFSBlob(scopeId, filepath, blob) {
        const db = await this.getDB();
        const key = this._normalizeCacheKey(scopeId, filepath);
        const now = Date.now();
        this._lruBuffer.set(key, now);
        this._scheduleLRUFlush();
        return new Promise((resolve, reject) => {
            const tx = db.transaction('vfs_cache', 'readwrite');
            tx.objectStore('vfs_cache').put({ blob, ts: now }, key);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(_txFailure(tx));
        });
    }

    static async deleteVFSBlob(scopeId, filepath) {
        const db = await this.getDB();
        const key = this._normalizeCacheKey(scopeId, filepath);
        this._lruBuffer.set(key, null);
        this._scheduleLRUFlush();
        return new Promise((resolve, reject) => {
            const tx = db.transaction('vfs_cache', 'readwrite');
            tx.objectStore('vfs_cache').delete(key);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(_txFailure(tx));
        });
    }

    static async evictByPrefix(scopeId, substringOrPrefix) {
        if (!substringOrPrefix) return 0;
        await this._flushLRUQueue();
        const db = await this.getDB();
        const scopePrefix = `${scopeId}::`;
        return new Promise((resolve, reject) => {
            const tx = db.transaction(['vfs_cache', 'manifest_cache'], 'readwrite');
            const store = tx.objectStore('vfs_cache');
            const manifestStore = tx.objectStore('manifest_cache');
            const idxReq = manifestStore.get('vfs_lru_index');
            let evictedCount = 0;
            idxReq.onsuccess = () => {
                const lruIndex = (idxReq.result && typeof idxReq.result === 'object') ? idxReq.result : {};
                const cursorReq = store.openKeyCursor();
                cursorReq.onsuccess = (e) => {
                    const cursor = e.target.result;
                    if (cursor) {
                        const k = String(cursor.key || '');
                        if (k.startsWith(scopePrefix) && k.includes(substringOrPrefix)) {
                            store.delete(cursor.key);
                            delete lruIndex[k];
                            this._lruBuffer.delete(k);
                            evictedCount++;
                        }
                        cursor.continue();
                    } else {
                        manifestStore.put(lruIndex, 'vfs_lru_index');
                    }
                };
                cursorReq.onerror = () => reject(cursorReq.error);
            };
            idxReq.onerror = () => reject(idxReq.error);
            // Settles at commit, not at the last put: a quota failure aborts at commit, after the deletes were queued.
            tx.oncomplete = () => {
                if (evictedCount > 0) {
                    emitOfflineTelemetry(`Evicted ${evictedCount} cached blob(s) matching '${substringOrPrefix}'`, 'warning', 'cache', { evictedCount, prefix: substringOrPrefix }, scopeId);
                }
                resolve(evictedCount);
            };
            tx.onerror = () => reject(_txFailure(tx));
            tx.onabort = () => reject(_txFailure(tx));
        });
    }

    static _isTenantAgnosticUrl(filepath) {
        return Boolean(this._tenantAgnosticUrlPredicate(String(filepath || '')));
    }

    static async getVFSBlob(scopeId, filepath) {
        const db = await this.getDB();
        const primaryKey = this._normalizeCacheKey(scopeId, filepath);
        const fallbackKey = (scopeId !== 'default' && this._isTenantAgnosticUrl(filepath))
            ? this._normalizeCacheKey('default', filepath)
            : null;
        return new Promise((resolve) => {
            const tx = db.transaction('vfs_cache', 'readonly');
            const store = tx.objectStore('vfs_cache');
            const extractBlob = (keyUsed, data) => {
                if (!data) return null;
                if (data instanceof Blob) {
                    this._lruBuffer.set(keyUsed, Date.now());
                    this._scheduleLRUFlush();
                    return data;
                }
                if (data.blob) {
                    this._lruBuffer.set(keyUsed, Date.now());
                    this._scheduleLRUFlush();
                    return data.blob;
                }
                return null;
            };
            const req = store.get(primaryKey);
            req.onsuccess = () => {
                const found = extractBlob(primaryKey, req.result);
                if (found || !fallbackKey) {
                    return resolve(found);
                }
                const fbReq = store.get(fallbackKey);
                fbReq.onsuccess = () => resolve(extractBlob(fallbackKey, fbReq.result));
                fbReq.onerror = () => resolve(null);
            };
            req.onerror = () => resolve(null);
            tx.onabort = () => resolve(null);
        });
    }

    static async pruneCache(targetBytesToFree) {
        await this._flushLRUQueue();
        const db = await this.getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(['vfs_cache', 'manifest_cache'], 'readwrite');
            const store = tx.objectStore('vfs_cache');
            const manifestStore = tx.objectStore('manifest_cache');
            const idxReq = manifestStore.get('vfs_lru_index');
            let freed = 0;

            idxReq.onsuccess = () => {
                const lruIndex = (idxReq.result && typeof idxReq.result === 'object') ? idxReq.result : {};
                const entries = [];
                const cursorReq = store.openCursor();

                cursorReq.onsuccess = (e) => {
                    const cursor = e.target.result;
                    if (cursor) {
                        const key = cursor.primaryKey;
                        const size = cursor.value instanceof Blob ? cursor.value.size : (cursor.value.blob ? cursor.value.blob.size : 0);
                        const baseTs = cursor.value instanceof Blob ? 0 : (cursor.value.ts || 0);
                        const ts = this._lruBuffer.get(key) || lruIndex[key] || baseTs;
                        entries.push({ key, size, ts });
                        cursor.continue();
                    } else {
                        // Sort by oldest access time (Least Recently Used)
                        entries.sort((a, b) => a.ts - b.ts);
                        for (const entry of entries) {
                            if (freed >= targetBytesToFree) break;
                            store.delete(entry.key);
                            delete lruIndex[entry.key];
                            this._lruBuffer.delete(entry.key);
                            freed += entry.size;
                        }
                        manifestStore.put(lruIndex, 'vfs_lru_index');
                    }
                };
                cursorReq.onerror = () => reject(cursorReq.error);
            };
            idxReq.onerror = () => reject(idxReq.error);
            tx.oncomplete = () => {
                if (freed > 0) {
                    emitOfflineTelemetry(`Pruned ${Math.round(freed / 1024)} KB from LRU VFS cache`, 'warning', 'cache', { freedBytes: freed }, 'default');
                }
                resolve(freed);
            };
            tx.onerror = () => reject(_txFailure(tx));
            tx.onabort = () => reject(_txFailure(tx));
        });
    }
    static async enqueueMutation(scopeId, path, method, headers, bodyString, collapseKey = null, cacheOverlay = null) {
        const db = await this.getDB();
        const now = Date.now();
        const hasBlobOverlay = Boolean(cacheOverlay && typeof cacheOverlay === 'object' && cacheOverlay.cacheBlobUrl && cacheOverlay.cacheBlobContent !== undefined);
        const hasDeleteOverlay = Boolean(cacheOverlay && typeof cacheOverlay === 'object' && Array.isArray(cacheOverlay.deletedCacheUrls) && cacheOverlay.deletedCacheUrls.length > 0);
        const pendingMutations = (cacheOverlay && Array.isArray(cacheOverlay.pendingMutations)) ? [...cacheOverlay.pendingMutations] : [];
        const deletedMutations = (cacheOverlay && Array.isArray(cacheOverlay.deletedMutations)) ? [...cacheOverlay.deletedMutations] : [];
        const needsVfsStore = hasBlobOverlay || hasDeleteOverlay;
        return new Promise((resolve, reject) => {
            const tx = db.transaction(needsVfsStore ? ['sutram_outbox', 'vfs_cache'] : 'sutram_outbox', 'readwrite');
            const store = tx.objectStore('sutram_outbox');
            const vfsStore = needsVfsStore ? tx.objectStore('vfs_cache') : null;
            const record = {
                scope_id: scopeId,
                path,
                method,
                headers,
                bodyString,
                collapseKey,
                pendingMutations,
                deletedMutations,
                timestamp: now,
                // Bumped on every collapse, so a drain can tell a row it sent from one that changed while in flight.
                rev: 0
            };

            // Atomic Read-Your-Writes Overlay: update or tombstone vfs_cache in the same transaction
            if (needsVfsStore && vfsStore) {
                if (hasBlobOverlay) {
                    const cacheKey = this._normalizeCacheKey(scopeId, cacheOverlay.cacheBlobUrl);
                    const blob = cacheOverlay.cacheBlobContent instanceof Blob
                        ? cacheOverlay.cacheBlobContent
                        : new Blob([String(cacheOverlay.cacheBlobContent)], { type: 'text/plain;charset=utf-8' });
                    vfsStore.put({ blob, ts: now }, cacheKey);
                    this._lruBuffer.set(cacheKey, now);
                    this._scheduleLRUFlush();
                }
                if (hasDeleteOverlay) {
                    cacheOverlay.deletedCacheUrls.forEach((delUrl) => {
                        if (!delUrl) return;
                        const delKey = this._normalizeCacheKey(scopeId, delUrl);
                        vfsStore.delete(delKey);
                        this._lruBuffer.set(delKey, null);
                    });
                    this._scheduleLRUFlush();
                }
            }

            if (collapseKey) {
                const index = store.index('by_scope');
                const req = index.openCursor(_idbOnly(scopeId));
                let updated = false;
                req.onsuccess = (e) => {
                    const cursor = e.target.result;
                    if (cursor) {
                        if (cursor.value.collapseKey === collapseKey) {
                            try {
                                const prevPayload = JSON.parse(cursor.value.bodyString || '{}');
                                const nextPayload = JSON.parse(record.bodyString || '{}');
                                if (prevPayload.base_hash && !nextPayload._forceNewBase) {
                                    nextPayload.base_hash = prevPayload.base_hash;
                                }
                                if (prevPayload.base_content !== undefined && !nextPayload._forceNewBase) {
                                    nextPayload.base_content = prevPayload.base_content;
                                }
                                record.bodyString = JSON.stringify(nextPayload);
                            } catch (_) {}
                            const mergedPending = new Set([...(cursor.value.pendingMutations || []), ...pendingMutations]);
                            const mergedDeleted = new Set([...(cursor.value.deletedMutations || []), ...deletedMutations]);
                            record.pendingMutations = Array.from(mergedPending);
                            record.deletedMutations = Array.from(mergedDeleted);
                            record.rev = (Number(cursor.value.rev) || 0) + 1;
                            cursor.update(record);
                            updated = true;
                        }
                        cursor.continue();
                    } else if (!updated) {
                        store.add(record);
                    }
                };
            } else {
                store.add(record);
            }

            tx.oncomplete = () => {
                emitOfflineTelemetry(`Queued offline mutation: [${method}] ${path}`, 'warning', 'outbox', { collapseKey, hasBlobOverlay, hasDeleteOverlay }, scopeId);
                resolve();
            };
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(_txFailure(tx));
        });
    }
    static async getOutboxCount(scopeId) {
        const db = await this.getDB();
        return new Promise((resolve) => {
            const tx = db.transaction('sutram_outbox', 'readonly');
            tx.onabort = () => resolve(0);
            const req = tx.objectStore('sutram_outbox').index('by_scope').count(_idbOnly(scopeId));
            req.onsuccess = () => resolve(req.result || 0);
            req.onerror = () => resolve(0);
        });
    }
    static async getCacheManifest(scopeId) {
        const db = await this.getDB();
        return new Promise((resolve) => {
            try {
                const tx = db.transaction('vfs_cache', 'readonly');
                tx.onabort = () => resolve([]);
                const req = tx.objectStore('vfs_cache').getAllKeys();
                req.onsuccess = () => {
                    const scopePrefix = `${scopeId}::`, defaultPrefix = 'default::';
                    const matches = (req.result || []).filter(k => typeof k === 'string' && (
                        k.startsWith(scopePrefix) || (scopeId !== 'default' && k.startsWith(defaultPrefix) && this._isTenantAgnosticUrl(k.slice(defaultPrefix.length)))
                    )).map(k => k.replace(/^(?:[^:]+)::/, ''));
                    resolve(Array.from(new Set(matches)));
                };
                req.onerror = () => resolve([]);
            } catch (_) { resolve([]); }
        });
    }
    static async hasQueued(scopeId, collapseKey) {
        return (await this.getOutboxItems(scopeId)).some(row => row.collapseKey === collapseKey);
    }
    static async getOutboxItems(scopeId) {
        try {
            const db = await this.getDB();
            return new Promise((resolve) => {
                const tx = db.transaction('sutram_outbox', 'readonly');
                tx.onabort = () => resolve([]);
                const req = tx.objectStore('sutram_outbox').index('by_scope').getAll(_idbOnly(scopeId));
                req.onsuccess = () => resolve(req.result || []);
                req.onerror = () => resolve([]);
            });
        } catch (_) { return []; }
    }
    static async getDeadLetters(scopeId) {
        try {
            const db = await this.getDB();
            return new Promise((resolve) => {
                const tx = db.transaction('dead_letter', 'readonly');
                tx.onabort = () => resolve([]);
                const req = tx.objectStore('dead_letter').openCursor();
                const items = [];
                req.onsuccess = (e) => {
                    const c = e.target.result;
                    if (c) {
                        if (c.value.scope_id === scopeId) items.push({ _key: c.primaryKey, ...c.value });
                        c.continue();
                    } else resolve(items);
                };
                req.onerror = () => resolve([]);
            });
        } catch (_) { return []; }
    }
    static async deleteDeadLetter(key) {
        const db = await this.getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction('dead_letter', 'readwrite');
            tx.objectStore('dead_letter').delete(key);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(_txFailure(tx));
        });
    }
    // Puts a dead letter back in the queue. If a row with the same collapseKey is queued, it was saved after this one
    // was refused and already holds the newer state: it is kept as it is, and the dead letter is retired as superseded.
    static async retryDeadLetter(item) {
        const db = await this.getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(['dead_letter', 'sutram_outbox'], 'readwrite');
            const outbox = tx.objectStore('sutram_outbox');
            const record = {
                scope_id: item.scope_id, path: item.path, method: item.method, headers: item.headers,
                bodyString: item.bodyString, collapseKey: item.collapseKey,
                pendingMutations: Array.isArray(item.pendingMutations) ? [...item.pendingMutations] : [],
                deletedMutations: Array.isArray(item.deletedMutations) ? [...item.deletedMutations] : [],
                timestamp: Date.now(),
                rev: 0
            };
            let superseded = false, gone = false;
            const requeue = () => {
                if (item.collapseKey) {
                    const req = outbox.index('by_scope').openCursor(_idbOnly(item.scope_id));
                    req.onsuccess = (e) => {
                        const c = e.target.result;
                        if (c) {
                            if (c.value.collapseKey === item.collapseKey) superseded = true;
                            c.continue();
                        } else if (!superseded) outbox.add(record);
                    };
                } else {
                    outbox.add(record);
                }
                tx.objectStore('dead_letter').delete(item._key);
            };
            // A dead letter already retried or discarded (another click, another tab) is not queued a second time.
            const exists = tx.objectStore('dead_letter').get(item._key);
            exists.onsuccess = () => { if (exists.result) requeue(); else gone = true; };
            tx.oncomplete = () => {
                if (gone) return resolve({ requeued: false, superseded: false, gone: true });
                if (superseded) {
                    emitOfflineTelemetry(`Dead letter superseded by a newer queued edit: [${item.method}] ${item.path}`, 'info', 'outbox', { collapseKey: item.collapseKey }, item.scope_id);
                }
                resolve({ requeued: !superseded, superseded });
            };
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(_txFailure(tx));
        });
    }
}

export class OfflineHttpProvider {
    constructor(options = {}) {
        this.adapter = options.adapter || null;
        this.maxCacheBytes = options.maxCacheBytes || (250 * 1024 * 1024);
        this.isOfflineCapable = options.isOfflineCapable || (() => true);
        this.shouldCacheGet = options.shouldCacheGet || (() => true);
        this.probeUrl = options.probeUrl || '/'; this.probeMethod = options.probeMethod || 'HEAD';
        this.onEnqueue = options.onEnqueue || (() => {});
        this.onError = options.onOfflineError || (() => {});
        this.onCacheWrite = options.onCacheWrite || (() => {});
        this.checkOfflineState = options.checkOfflineState || (() => false);
        // A hung request ends after these bounds (0 turns a bound off): a read falls back to the cache, a write is queued.
        this.readTimeoutMs = options.readTimeoutMs ?? OFFLINE_DEFAULT_TIMEOUTS.readMs;
        this.mutationTimeoutMs = options.mutationTimeoutMs ?? OFFLINE_DEFAULT_TIMEOUTS.mutationMs;
        const rawSetOffline = options.setOfflineState || (() => {});
        this.setOfflineState = (val) => {
            const boolVal = Boolean(val);
            const prev = Boolean(this.checkOfflineState());
            rawSetOffline(boolVal);
            if (prev !== boolVal && typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('sutram:offline-state-changed', {
                    detail: { isOffline: boolVal, timestamp: Date.now() }
                }));
                emitOfflineTelemetry(
                    boolVal ? 'Transitioned to Offline Mode' : 'Restored Online Mode',
                    boolVal ? 'warning' : 'success',
                    'network',
                    { isOffline: boolVal }
                );
            }
        };
    }

    _getNetworkAdapter() { return this.adapter || getBackendAdapter(); }

    // The timeout replaces the adapter's own per-scope signal, so chain to that signal to keep scope aborts working.
    _withScopeSignal(options, scopeId) {
        if (options?.signal) return options;
        const scopeSignal = this._getNetworkAdapter()?.getScopeSignal?.(scopeId);
        return scopeSignal ? { ...options, signal: scopeSignal } : options;
    }

    _netFetch(url, fetchOptions, scopeId = 'default') {
        const adapter = this._getNetworkAdapter();
        return (adapter && typeof adapter.fetchRaw === 'function') ? adapter.fetchRaw(url, fetchOptions, scopeId) : fetch(url, fetchOptions);
    }

    async _verifyDaemonUnreachable() {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
        const adapter = this._getNetworkAdapter();
        if (adapter && typeof adapter.probeHealth === 'function') {
            try { return !(await adapter.probeHealth()); } catch (_) { return true; }
        }
        try {
            const sep = this.probeUrl.includes('?') ? '&' : '?';
            const probeOpts = { method: this.probeMethod, cache: 'no-store', signal: AbortSignal.timeout(1500) };
            if (this.probeMethod === 'POST') { probeOpts.headers = { 'Content-Type': 'application/json' }; probeOpts.body = '{}'; }
            const probe = await this._netFetch(`${this.probeUrl}${sep}t=${Date.now()}`, probeOpts);
            return !probe || [502, 503, 504].includes(probe.status);
        } catch (_) { return true; }
    }

    async get(url, options = {}, scopeId = 'default') {
        const cacheKeyUrl = url.replace(/([?&])t=\d+&?/, '$1').replace(/[?&]$/, '');
        const browserOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

        // 1. Background cache warming (onlyIfMissing) or hard browser offline state: check SutramDB first.
        // For interactive reads when navigator.onLine is true, ALWAYS try the network first so fresh files pull through!
        if (options.onlyIfMissing || (this.checkOfflineState() && browserOffline)) {
            const cachedBlob = await SutramDB.getVFSBlob(scopeId, cacheKeyUrl);
            if (cachedBlob) return new Response(cachedBlob, { status: 200 });
            if (options.onlyIfMissing && (this.checkOfflineState() || browserOffline)) {
                throw new TypeError("Failed to fetch (offline)");
            }
        }

        // Circuit Breaker: Abort background warming if cache is heavily loaded
        if (options.onlyIfMissing) {
            const offlineStore = window.Sutram?.storeRegistry?.get?.('Offline') || window.Sutram?.stores?.Offline;
            const offlineState = offlineStore?.getState?.() || {};
            const limitBytes = this.maxCacheBytes || (250 * 1024 * 1024);
            if (offlineState.storageUsage > limitBytes * 0.8) {
                return new Response(null, { status: 204, statusText: 'Cache Full Circuit Breaker' });
            }
        }
        try {
            const fetchOptions = this._withScopeSignal({ cache: 'no-store', ...options }, scopeId);
            const res = await fetchWithTimeout((opts) => this._netFetch(url, opts, scopeId), fetchOptions, this.readTimeoutMs);

            if ([502, 503, 504].includes(res.status)) {
                throw new TypeError(`Gateway unreachable (HTTP ${res.status})`);
            }

            if (res.ok && this.shouldCacheGet(cacheKeyUrl, scopeId)) {
                try {
                    const clone = res.clone();
                    const blob = await clone.blob();
                    await SutramDB.cacheVFSBlob(scopeId, cacheKeyUrl, blob);
                    this.onCacheWrite(cacheKeyUrl, blob.size);
                } catch (e) {}
            }
            return res;
        } catch (err) {
            // A deliberate abort is the caller's; a timeout is a network failure like any other and may use the cache.
            if (err.name === 'AbortError') throw err;
            if (!options.onlyIfMissing) {
                const unreachable = await this._verifyDaemonUnreachable();
                if (unreachable) {
                    this.setOfflineState(true);
                }
            }
            const cachedBlob = await SutramDB.getVFSBlob(scopeId, cacheKeyUrl);
            if (cachedBlob) {
                emitOfflineTelemetry(`Served cached offline blob: ${cacheKeyUrl}`, 'info', 'cache', null, scopeId);
                return new Response(cachedBlob, { status: 200 });
            }
            throw err;
        }
    }

    async executeMutation(url, method, bodyString, options = {}, scopeId = 'default') {
        if (this.checkOfflineState() && (typeof navigator !== 'undefined' && navigator.onLine === false)) {
            return this._handleOfflineQueue(url, method, bodyString, options, scopeId, false);
        }
        // An older write to the same thing is still queued (the queue is held, backing off or not sent yet): this one
        // joins it rather than overtaking it, or the older one would replay on top of it.
        if (options.collapseKey && await SutramDB.hasQueued(scopeId, options.collapseKey)) {
            return this._handleOfflineQueue(url, method, bodyString, options, scopeId, false);
        }

        try {
            const res = await fetchWithTimeout((opts) => this._netFetch(url, opts, scopeId), this._withScopeSignal(options, scopeId), this.mutationTimeoutMs);
            if ([502, 503, 504].includes(res.status)) {
                throw new TypeError(`Gateway unreachable (HTTP ${res.status})`);
            }
            return res;
        } catch (err) {
            if (err.name === 'AbortError') {
                throw err;
            }
            // A caller's own timeout is the caller's to handle, as before.
            if (err.name === 'TimeoutError' && !err.sutramTimeout) {
                throw err;
            }
            // sutram's own timeout, like any network failure, queues the write only when the server is really out of
            // reach. A slow server that still answers gets the error instead: queueing would send a write it may still
            // be handling a second time.
            const serverUnreachable = await this._verifyDaemonUnreachable();
            if (!serverUnreachable) {
                throw err;
            }
            this.setOfflineState(true);
            return this._handleOfflineQueue(url, method, bodyString, options, scopeId, false);
        }
    }

    async _handleOfflineQueue(url, method, bodyString, options, scopeId, isAbort = false) {
        if (!this.isOfflineCapable(url, method, options)) {
            if (isAbort) throw new DOMException("Aborted", "AbortError");
            this.onError("Feature disabled or read-only while offline.", url);
            return new Response(JSON.stringify({ error: "Feature disabled while offline." }), { status: 503, statusText: "Service Unavailable" });
        }

        const isFormData = bodyString instanceof FormData;
        if (isFormData || (bodyString !== null && typeof bodyString !== 'string')) {
            this.onError("Payload must be stringified or FormData (which is unsupported offline).", url);
            return new Response(JSON.stringify({ error: "Invalid offline payload format." }), { status: 503, statusText: "Service Unavailable" });
        }
        try {
            const collapseKey = options.collapseKey || null;
            const headers = options.plainHeaders || {};
            const cacheOverlay = {
                cacheBlobUrl: options.cacheBlobUrl || null,
                cacheBlobContent: options.cacheBlobContent,
                deletedCacheUrls: options.deletedCacheUrls || [],
                pendingMutations: options.pendingMutations || [],
                deletedMutations: options.deletedMutations || []
            };
            await SutramDB.enqueueMutation(scopeId, url, method, headers, bodyString, collapseKey, cacheOverlay);
            const count = await SutramDB.getOutboxCount(scopeId);

            this.onEnqueue(count, bodyString, headers, url, method, scopeId, options);

            return new Response(JSON.stringify({ status: "accepted", job_id: "offline_queue", message: "Queued for offline sync." }), { status: 202 });
        } catch (e) {
            throw e;
        }
    }
}
export class NetworkHysteresisManager {
    constructor(pingUrl = null, threshold = 3, options = {}) {
        this.pingUrl = pingUrl;
        this.threshold = threshold;
        this.adapter = options.adapter || null;
        this.isChecking = false;
    }

    async _pingOnce() {
        const adapter = this.adapter || getBackendAdapter();
        if (!this.pingUrl && adapter && typeof adapter.probeHealth === 'function') {
            return await adapter.probeHealth();
        }
        if (!this.pingUrl) return false;
        const url = this.pingUrl.replace('{t}', Date.now());
        const pingOpts = { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(2000) };
        const res = (adapter && typeof adapter.fetchRaw === 'function')
            ? await adapter.fetchRaw(url, pingOpts)
            : await fetch(url, pingOpts);
        return Boolean(res && res.ok);
    }

    async check(onRestored) {
        if (this.isChecking) return;
        this.isChecking = true;
        try {
            if (await this._pingOnce()) {
                let successCount = 1;
                for (let i = 1; i < this.threshold; i++) {
                    await new Promise(resolve => setTimeout(resolve, 1000));
                    try {
                        if (await this._pingOnce()) successCount++;
                        else break;
                    } catch (_) { break; }
                }
                if (successCount >= this.threshold) await onRestored();
            }
        } catch (_) {} finally {
            this.isChecking = false;
        }
    }

    reset() {}
}
const OUTBOX_CHANNEL_NAME = 'sutram_outbox';

export class OutboxReconciler {
    // No drain sends anything before this time (set by a 429).
    static _backoffUntil = 0;
    static _reconciledListeners = new Set();
    static _channel = undefined;

    // Other tabs hear about a drain over a BroadcastChannel; each tab re-announces it locally.
    static _getChannel() {
        if (this._channel !== undefined) return this._channel;
        this._channel = null;
        if (typeof BroadcastChannel === 'function') {
            try {
                const channel = new BroadcastChannel(OUTBOX_CHANNEL_NAME);
                channel.onmessage = (e) => {
                    const msg = e?.data;
                    if (msg && msg.type === 'outbox_reconciled') this._notifyReconciled({ ...(msg.detail || {}), fromOtherTab: true });
                };
                if (typeof channel.unref === 'function') channel.unref();
                this._channel = channel;
            } catch (_) {
                this._channel = null;
            }
        }
        return this._channel;
    }

    static _notifyReconciled(detail) {
        this._reconciledListeners.forEach((listener) => {
            try { listener(detail); } catch (_) {}
        });
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('sutram-outbox-reconciled', { detail }));
        }
    }

    // Calls listener({ scopeId, remaining, synced, deadLettered, fromOtherTab }) after a drain pass in this tab or another
    // one changed the outbox. Also fired on window as 'sutram-outbox-reconciled'. Returns an unsubscribe function.
    static subscribeReconciled(listener) {
        if (typeof listener !== 'function') return () => {};
        this._getChannel();
        this._reconciledListeners.add(listener);
        return () => this._reconciledListeners.delete(listener);
    }

    static _announceReconciled(detail) {
        const channel = this._getChannel();
        if (channel) {
            try { channel.postMessage({ type: 'outbox_reconciled', detail }); } catch (_) {}
        }
        this._notifyReconciled({ ...detail, fromOtherTab: false });
    }

    // Resolves to { status, synced, deadLettered, remaining }. status is 'drained', 'empty', 'halted' (5xx, 408,
    // network error or timeout), 'auth_required' (401), 'backoff' (429, or still waiting on one) or 'busy' (another tab).
    static async drain(scopeId, executePost, options = {}) {
        if (Date.now() < this._backoffUntil) {
            return { status: 'backoff', retryAt: this._backoffUntil, synced: 0, deadLettered: 0, remaining: await SutramDB.getOutboxCount(scopeId) };
        }
        if (typeof navigator !== 'undefined' && navigator.locks) {
            return navigator.locks.request('sutram_outbox_drain', { ifAvailable: true }, async (lock) => {
                if (!lock) return { status: 'busy', synced: 0, deadLettered: 0, remaining: await SutramDB.getOutboxCount(scopeId) };
                return this._executeDrain(scopeId, executePost, options);
            });
        }
        return this._executeDrain(scopeId, executePost, options);
    }

    // A row is the one that was sent only if no save collapsed into it meanwhile (enqueueMutation bumps rev).
    static _sameRow(current, snapshot) {
        return Boolean(current)
            && (Number(current.rev) || 0) === (Number(snapshot.rev) || 0)
            && current.timestamp === snapshot.timestamp
            && current.bodyString === snapshot.bodyString;
    }

    static _removeIfUnchanged(db, key, snapshot) {
        const tx = db.transaction('sutram_outbox', 'readwrite');
        const store = tx.objectStore('sutram_outbox');
        let removed = false;
        const req = store.get(key);
        req.onsuccess = () => {
            if (!this._sameRow(req.result, snapshot)) return;
            store.delete(key);
            removed = true;
        };
        return _txDone(tx).then(() => removed);
    }

    // rebase(keptBodyString, sentBodyString, responseData) returns the kept row's new body, or null to leave it.
    static _rebaseKeptRow(db, key, sent, responseData, rebase) {
        const tx = db.transaction('sutram_outbox', 'readwrite');
        const store = tx.objectStore('sutram_outbox');
        const req = store.get(key);
        req.onsuccess = () => {
            const row = req.result;
            if (!row || row.collapseKey !== sent.collapseKey) return;
            let next = null;
            try { next = rebase(row.bodyString, sent.bodyString, responseData); } catch (_) {}
            if (typeof next === 'string' && next !== row.bodyString) store.put({ ...row, bodyString: next, rev: (Number(row.rev) || 0) + 1 }, key);
        };
        return _txDone(tx).catch(() => {});
    }

    static _deadLetterIfUnchanged(db, key, snapshot, status) {
        const tx = db.transaction(['sutram_outbox', 'dead_letter'], 'readwrite');
        const outbox = tx.objectStore('sutram_outbox');
        let moved = false;
        const req = outbox.get(key);
        req.onsuccess = () => {
            if (!this._sameRow(req.result, snapshot)) return;
            tx.objectStore('dead_letter').add({ ...snapshot, error_status: status, failed_at: Date.now() });
            outbox.delete(key);
            moved = true;
        };
        return _txDone(tx).then(() => moved);
    }

    static async _executeDrain(scopeId, executePost, options = {}) {
        const requestTimeoutMs = options.requestTimeoutMs ?? OFFLINE_DEFAULT_TIMEOUTS.drainRequestMs;
        const db = await SutramDB.getDB();

        // Stage 1: Read pending items into memory in a distinct transaction using an IDB cursor
        const pendingItems = await new Promise((resolve) => {
            try {
                const tx = db.transaction('sutram_outbox', 'readonly');
                tx.onabort = () => resolve([]);
                const index = tx.objectStore('sutram_outbox').index('by_scope');
                const req = index.openCursor(_idbOnly(scopeId));
                const results = [];
                req.onsuccess = (e) => {
                    const cursor = e.target.result;
                    if (cursor) {
                        results.push({ key: cursor.primaryKey, data: cursor.value });
                        cursor.continue();
                    } else {
                        resolve(results);
                    }
                };
                req.onerror = () => resolve([]);
            } catch (e) {
                resolve([]);
            }
        });

        if (!pendingItems || pendingItems.length === 0) return { status: 'empty', synced: 0, deadLettered: 0, remaining: 0 };
        let status = 'drained', synced = 0, deadLettered = 0, kept = 0;
        // Stage 2: Sequentially process network mutations and shift IDB keys
        for (const { key, data } of pendingItems) {
            const logger = (msg, type = 'info', details = null) => {
                emitOfflineTelemetry(msg, type, 'reconciler', details, data.scope_id || scopeId);
            };
            try {
                const fetchOptions = {
                    method: data.method,
                    headers: data.headers,
                    body: data.bodyString
                };
                const res = await fetchWithTimeout((opts) => executePost(data.path, opts, data.scope_id), fetchOptions, requestTimeoutMs);
                if (res.ok || res.status === 202) {
                    logger(`Drained mutation [${data.method}] ${data.path}`, 'success');
                    synced++;
                    let responseData = null;
                    try {
                        // Bounded: a body that stalls after the headers must not hold the drain (and every tab's lock).
                        responseData = await _within(res.clone().json(), requestTimeoutMs);
                    } catch (_) {}
                    // A save collapsed into this row while it was in flight is newer than what was sent: keep it for the next pass.
                    if (!(await this._removeIfUnchanged(db, key, data))) {
                        logger(`Kept [${data.method}] ${data.path} queued: a newer save arrived while it was being sent.`, 'info');
                        kept++;
                        // The kept row still carries the base the sent one started from; the host can move it onto what
                        // the server now holds, so its replay is not a three-way merge against its own earlier write.
                        if (typeof options.rebaseKeptRow === 'function') await this._rebaseKeptRow(db, key, data, responseData, options.rebaseKeptRow);
                    }
                    if (typeof window !== 'undefined') {
                        window.dispatchEvent(new CustomEvent('sutram-outbox-item-synced', {
                            detail: {
                                path: data.path,
                                scopeId: data.scope_id,
                                bodyString: data.bodyString,
                                responseData
                            }
                        }));
                    }
                } else if (res.status === 401) {
                    // Sign-in expired and the host's re-authentication did not fix it: hold every row until a later drain succeeds.
                    logger(`Sign-in required (HTTP 401) on [${data.method}] ${data.path}. Holding the queue.`, 'error');
                    if (typeof window !== 'undefined') {
                        window.dispatchEvent(new CustomEvent('sutram-outbox-auth-required', {
                            detail: { scopeId: data.scope_id || scopeId, path: data.path, method: data.method }
                        }));
                    }
                    status = 'auth_required';
                    break;
                } else if (res.status === 429) {
                    const waitMs = _retryAfterMs(res);
                    this._backoffUntil = Date.now() + waitMs;
                    logger(`Rate limited (HTTP 429) on [${data.method}] ${data.path}. Retrying in ${Math.ceil(waitMs / 1000)} s.`, 'warning');
                    status = 'backoff';
                    break;
                } else if (res.status === 408) {
                    // Request Timeout is transient by definition: keep the row, like a dropped connection.
                    logger(`Request timeout (HTTP 408) on [${data.method}] ${data.path}. Halting queue.`, 'warning');
                    status = 'halted';
                    break;
                } else if (res.status >= 400 && res.status < 500) {
                    // Dead Letter Queue: Safely sideline poison pills so the queue doesn't halt
                    if (await this._deadLetterIfUnchanged(db, key, data, res.status)) {
                        logger(`Poison pill moved to DLQ (HTTP ${res.status}): [${data.method}] ${data.path}`, 'error', data.bodyString);
                        deadLettered++;
                    } else {
                        logger(`Kept [${data.method}] ${data.path} queued after HTTP ${res.status}: a newer save replaced it while in flight.`, 'warning');
                    }
                } else {
                    // 5xx Server Error - Halt the queue to preserve chronological integrity
                    logger(`Server error (HTTP ${res.status}) on [${data.method}] ${data.path}. Halting queue.`, 'warning', data.bodyString);
                    status = 'halted';
                    break;
                }
            } catch (e) {
                const why = e?.name === 'TimeoutError' ? 'Request timed out' : 'Connection dropped';
                logger(`${why} mid-drain on [${data.method}] ${data.path}. Halting queue.`, 'warning');
                status = 'halted';
                break; // Connection dropped mid-drain; abort processing and preserve remaining queue
            }
        }
        const remaining = await SutramDB.getOutboxCount(scopeId).catch(() => null);
        if (synced > 0 || deadLettered > 0) {
            this._announceReconciled({ scopeId, remaining, synced, deadLettered });
        }
        // 'kept': everything sent went through, but a newer save arrived meanwhile and waits for the next pass.
        if (status === 'drained' && kept > 0) status = 'kept';
        return { status, synced, deadLettered, remaining };
    }
}

// Every tab listens, so a tab that never drains still hears another tab's drain.
if (typeof window !== 'undefined') OutboxReconciler._getChannel();

export class SutramCacheWarmer {
    static _queue = [];
    static _isDraining = false;

    static get size() {
        return this._queue.length;
    }

    static enqueue(scopeId, urls = [], fetcher = null) {
        if (!Array.isArray(urls) || urls.length === 0) return;
        const existingKeys = new Set(this._queue.map(item => `${item.scopeId}::${item.url}`));
        urls.forEach((url) => {
            if (url && !existingKeys.has(`${scopeId}::${url}`)) {
                this._queue.push({ scopeId, url, fetcher });
                existingKeys.add(`${scopeId}::${url}`);
            }
        });
        this.drain();
    }

    static removeByPrefix(scopeId, urlPrefix) {
        if (!urlPrefix) return;
        this._queue = this._queue.filter(item => !(item.scopeId === scopeId && String(item.url || '').startsWith(urlPrefix)));
    }

    static clear() {
        this._queue = [];
    }

    static async drain(delayMs = 150) {
        if (this._isDraining) return;
        this._isDraining = true;
        try {
            while (this._queue.length > 0) {
                if (typeof navigator !== 'undefined' && navigator.onLine === false) break;
                if (window.Sutram?.stores?.Environment?.getState?.()?.isOffline) break;
                const next = this._queue.shift();
                if (!next) continue;
                try {
                    if (typeof next.fetcher === 'function') {
                        await next.fetcher(next.url, next.scopeId);
                    } else {
                        const adapter = getBackendAdapter();
                        if (adapter && typeof adapter.fetchRaw === 'function') {
                            await adapter.fetchRaw(next.url, { priority: 'low', credentials: 'same-origin' }, next.scopeId);
                        } else {
                            await fetch(next.url, { priority: 'low', credentials: 'same-origin' });
                        }
                    }
                } catch (_) {}
                if (delayMs > 0 && this._queue.length > 0) {
                    await new Promise(r => setTimeout(r, delayMs));
                }
            }
        } finally {
            this._isDraining = false;
        }
    }
}
