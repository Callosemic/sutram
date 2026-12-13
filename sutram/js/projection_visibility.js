// sutram/sutram/js/projection_visibility.js
// Which projections are on screen, and the shown/hidden hooks the shell calls on surfaces (ADR-0037).

export const COLUMN_ORDER = ['left', 'center', 'right'];

/** The layout's ratios, one positive number per column; anything else reads as equal thirds. Pure. */
export function normalizeLayoutRatios(layoutRatios) {
    const valid = Array.isArray(layoutRatios) && layoutRatios.length === COLUMN_ORDER.length
        && layoutRatios.every(r => typeof r === 'number' && Number.isFinite(r) && r > 0);
    return valid ? layoutRatios : COLUMN_ORDER.map(() => 1);
}

/**
 * The track's window, read once from a layout state: how many columns it shows, the first one, the ratios and
 * the columns themselves. The shell draws the track from this and visibleColumns() reads it, so they agree.
 * A capacity that is not a non-zero number reads as three; a viewport index that is not a number reads as 1. Pure.
 */
export function trackWindow(layoutState) {
    const state = layoutState || {};
    const layoutRatios = normalizeLayoutRatios(state.layoutRatios);
    const count = layoutRatios.length;
    const wanted = Number.isFinite(state.capacity) && state.capacity !== 0 ? state.capacity : 3;
    const capacity = Math.max(1, Math.min(wanted, count));
    const asked = Number.isFinite(state.mobileViewportIndex) ? state.mobileViewportIndex : 1;
    const viewport = Math.max(0, Math.min(asked, count - capacity));
    return { capacity, viewport, layoutRatios, columns: COLUMN_ORDER.slice(viewport, viewport + capacity) };
}

/** The columns inside the track's window. Pure. */
export function visibleColumns(layoutState) {
    return trackWindow(layoutState).columns;
}

function callHook(node, hook) {
    if (!node || typeof node[hook] !== 'function') return;
    const report = (err) => console.error(`[Sutram] ${hook} failed in <${node.tagName ? node.tagName.toLowerCase() : 'surface'}>:`, err);
    try {
        const result = node[hook]();
        // An async hook's rejection is reported the same way, never left unhandled.
        if (result && typeof result.then === 'function') result.then(undefined, report);
    } catch (err) {
        report(err);
    }
}

/**
 * Compares what each render drew with the last render, and tells surfaces and listeners what changed.
 * The shell's first commit only records; a surface created in the same render is not "shown" (its
 * connectedCallback loads it), though listeners still see it in `shown`. A surface that only changed id
 * (a rekey) is neither hidden nor shown, and one already disconnected (closed) is not told it is hidden.
 */
export class ProjectionVisibilityTracker {
    constructor() {
        this.reset();
    }

    /** Forgets everything, so the next commit is a first commit (a shell that disconnects starts over). */
    reset() {
        this._visible = null;
        this._staged = null;
    }

    get visible() {
        return this._visible ? Array.from(this._visible.keys()) : [];
    }

    /** Records what a completed render drew; a render that throws stages nothing, so the last record stands. */
    stage(visible) {
        this._staged = new Map(visible || []);
    }

    /** Commits what the last render staged, once; with nothing staged (it threw) this changes nothing. */
    commitStaged(created = new Set()) {
        const staged = this._staged;
        if (!staged) return { shown: [], hidden: [] };
        this._staged = null;
        return this.commit(staged, created);
    }

    commit(visible, created) {
        created = created || new Set();
        const next = new Map(visible || []);
        const prev = this._visible;
        this._visible = next;
        if (!prev) return { shown: [], hidden: [] };

        const shown = [...next.keys()].filter(id => !prev.has(id));
        const hidden = [...prev.keys()].filter(id => !next.has(id));
        if (shown.length === 0 && hidden.length === 0) return { shown, hidden };

        const shownNodes = new Set(shown.map(id => next.get(id)));
        const hiddenNodes = new Set(hidden.map(id => prev.get(id)));
        shown.forEach(id => {
            const node = next.get(id);
            if (!hiddenNodes.has(node) && !created.has(node)) callHook(node, 'onProjectionShown');
        });
        hidden.forEach(id => {
            const node = prev.get(id);
            // A closed surface is already out of the DOM; its disconnectedCallback did the cleanup.
            if (!shownNodes.has(node) && node?.isConnected !== false) callHook(node, 'onProjectionHidden');
        });
        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
            window.dispatchEvent(new CustomEvent('sutram:projection-visibility-changed', {
                detail: { shown, hidden, visible: [...next.keys()] }
            }));
        }
        return { shown, hidden };
    }
}
