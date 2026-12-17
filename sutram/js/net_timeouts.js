// sutram/js/net_timeouts.js
// Bounds for requests that hang instead of failing, and the 429 Retry-After reading, used by offline.js.

// Default bounds for a request that hangs instead of failing (weak signal, a tailnet that accepts and never answers).
export const OFFLINE_DEFAULT_TIMEOUTS = Object.freeze({ readMs: 20000, mutationMs: 30000, drainRequestMs: 30000, bootstrapMs: 15000 });

// Runs fetchFn(options) with a signal that aborts after timeoutMs or when the caller's own signal aborts. The race
// settles even when fetchFn ignores its signal. A timeout rejects with a TimeoutError; a caller abort with its reason.
export function fetchWithTimeout(fetchFn, options = {}, timeoutMs = 0) {
    const callerSignal = options?.signal || null;
    if (!(Number(timeoutMs) > 0)) return fetchFn(options);
    const ctl = new AbortController();
    let timer = null, onCallerAbort = null;
    const stop = new Promise((_, reject) => {
        timer = setTimeout(() => {
            const err = new DOMException(`Request timed out after ${timeoutMs} ms`, 'TimeoutError');
            // Marks sutram's own timeout, so a caller's AbortSignal.timeout (also a TimeoutError) stays the caller's.
            try { Object.defineProperty(err, 'sutramTimeout', { value: true }); } catch (_) {}
            ctl.abort(err);
            reject(err);
        }, Number(timeoutMs));
        if (callerSignal) {
            onCallerAbort = () => {
                const reason = callerSignal.reason || new DOMException('Aborted', 'AbortError');
                ctl.abort(reason);
                reject(reason);
            };
            if (callerSignal.aborted) onCallerAbort();
            else callerSignal.addEventListener('abort', onCallerAbort, { once: true });
        }
    });
    let request;
    try { request = Promise.resolve(fetchFn({ ...options, signal: ctl.signal })); } catch (e) { request = Promise.reject(e); }
    return Promise.race([request, stop]).finally(() => {
        clearTimeout(timer);
        if (callerSignal && onCallerAbort) callerSignal.removeEventListener('abort', onCallerAbort);
    });
}

// A 429 without a usable Retry-After waits this long; a Retry-After is honoured up to the cap.
const RETRY_AFTER_DEFAULT_MS = 15000, RETRY_AFTER_MAX_MS = 10 * 60 * 1000;

// Settles with promise, or rejects with a TimeoutError after ms (0 or less: no bound).
export function withinTimeout(promise, ms) {
    if (!(Number(ms) > 0)) return promise;
    let t = null;
    return Promise.race([promise, new Promise((_, reject) => {
        t = setTimeout(() => reject(new DOMException(`Timed out after ${ms} ms`, 'TimeoutError')), Number(ms));
    })]).finally(() => clearTimeout(t));
}

export function retryAfterMs(res) {
    const raw = res?.headers?.get?.('Retry-After');
    if (raw === null || raw === undefined || String(raw).trim() === '') return RETRY_AFTER_DEFAULT_MS;
    const seconds = Number(raw);
    const ms = Number.isFinite(seconds) ? seconds * 1000 : (Date.parse(raw) - Date.now());
    if (!Number.isFinite(ms)) return RETRY_AFTER_DEFAULT_MS;
    return Math.min(Math.max(1000, ms), RETRY_AFTER_MAX_MS);  // 'Retry-After: 0' still pauses a second
}
