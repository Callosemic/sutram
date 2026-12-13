// sutram/sutram/js/projection_engine.js
// Projection identity (ADR-0009): which projections exist and which surface holds each. The compiler turns registered
// slots into projections, the pool keeps one surface per projection across renders, and pin resolution matches a
// layout pin to its slot (pinMatchesSlot) and migrates pins, windows and history to slot ids (migrateLayoutPins).
// Nothing here draws; the app shell draws columns and windows and handles input.
import { ExtensionRegistry } from './sutram_sdk.js';
import { COLUMN_ORDER } from './projection_visibility.js';

export class SutramProjectionCompiler {
    static getCompiledLayout() {
        const registry = window.ExtensionRegistry || ExtensionRegistry;
        const slots = typeof registry.getLayoutSlots === 'function' ? registry.getLayoutSlots() : [];

        const primarySlotsMap = new Map();
        const finalSlots = [];

        slots.forEach(s => {
            if (s.slot === 'slots:primary-navigation') {
                const normId = (s.id || '').toLowerCase();
                if (!normId) return;
                
                if (!primarySlotsMap.has(normId)) {
                    primarySlotsMap.set(normId, s);
                } else {
                    const existing = primarySlotsMap.get(normId);
                    if ((s.order || 99) < (existing.order || 99)) {
                        existing.order = s.order;
                        existing.label = s.label; 
                    }
                }
            } else {
                finalSlots.push(s);
            }
        });

        // Auto-infer missing primary tabs
        finalSlots.filter(s => s.slot === 'slots:sub-navigation').forEach(s => {
            if (s.targetParent) {
                const normId = s.targetParent.toLowerCase();
                if (!primarySlotsMap.has(normId)) {
                    primarySlotsMap.set(normId, {
                        slot: 'slots:primary-navigation',
                        id: normId,
                        label: s.targetParent.charAt(0).toUpperCase() + s.targetParent.slice(1),
                        order: 50
                    });
                }
            }
        });

        const combinedSlots = finalSlots.filter(s => s.slot !== 'slots:primary-navigation');
        combinedSlots.push(...primarySlotsMap.values());

        const tabOrder = registry.tabOrder || [];
        return combinedSlots.sort((a, b) => {
            if (a.slot === 'slots:primary-navigation' && b.slot === 'slots:primary-navigation') {
                let idxA = tabOrder.findIndex(t => t.toLowerCase() === (a.id || '').toLowerCase());
                let idxB = tabOrder.findIndex(t => t.toLowerCase() === (b.id || '').toLowerCase());
                if (idxA === -1) idxA = 999;
                if (idxB === -1) idxB = 999;
                if (idxA !== idxB) return idxA - idxB;
                return (a.order || 99) - (b.order || 99);
            }
            if (a.slot === 'slots:primary-navigation') return -1;
            if (b.slot === 'slots:primary-navigation') return 1;
            return (a.order || 99) - (b.order || 99);
        });
    }
}

export class SutramProjectionPool {
    constructor() {
        this._activeNodes = new Map();
        this._nextNodes = null;
        this._createdInPass = new Set();
        this.lastPassCreated = new Set();
    }

    beginPass() {
        this._nextNodes = new Map();
        this._createdInPass = new Set();
    }

    resolve(componentTag, subId = null, props = null) {
        if (!componentTag) return '';
        const cacheKey = subId ? `${componentTag}:${subId}` : componentTag;
        let node = this._activeNodes.get(cacheKey) || (this._nextNodes && this._nextNodes.get(cacheKey));
        if (!node) {
            this._createdInPass.add(cacheKey);
            try {
                node = document.createElement(componentTag);
            } catch (e) {
                node = document.createElement('div');
                node.style.cssText = "padding: 15px; color: var(--intent-danger); font-family: monospace; display: flex; align-items: center; gap: 6px;";
                const iconEl = document.createElement('sutram-icon');
                iconEl.setAttribute('name', 'alert-triangle');
                iconEl.setAttribute('size', 'sm');
                const textEl = document.createElement('span');
                textEl.textContent = `Failed to initialize <${componentTag}>`;
                node.replaceChildren(iconEl, textEl);
            }
        }
        if (subId && node.dataset) {
            node.dataset.subId = subId;
        }
        if (props && typeof props === 'object') {
            Object.assign(node, props);
        }
        if (this._nextNodes) {
            this._nextNodes.set(cacheKey, node);
        } else {
            this._activeNodes.set(cacheKey, node);
        }
        return node;
    }

    commitPass() {
        if (this._nextNodes) {
            this._activeNodes = this._nextNodes;
            this._nextNodes = null;
        }
        // Nodes made in this pass, so the visibility tracker can leave their first showing to connectedCallback (ADR-0037).
        this.lastPassCreated = new Set([...this._createdInPass].map(key => this._activeNodes.get(key)).filter(Boolean));
        this._createdInPass = new Set();
    }

    rekey(oldId, newId) {
        if (!oldId || !newId || oldId === newId) return false;
        let mutated = false;
        const suffix = `:${oldId}`;
        for (const [cacheKey, node] of Array.from(this._activeNodes.entries())) {
            if (cacheKey.endsWith(suffix)) {
                const tagPrefix = cacheKey.slice(0, cacheKey.length - suffix.length);
                this._activeNodes.delete(cacheKey);
                if (node && node.dataset) {
                    node.dataset.subId = newId;
                }
                this._activeNodes.set(`${tagPrefix}:${newId}`, node);
                mutated = true;
            }
        }
        return mutated;
    }

    evictExtension(unloadedExt) {
        if (!unloadedExt) return false;
        let mutated = false;
        for (const [key, node] of Array.from(this._activeNodes.entries())) {
            const nodeExt = node?.extName || node?.dataset?.ext || (node?.tagName ? node.tagName.toLowerCase().replace(/^[a-z0-9_-]+-ext-/, '') : '');
            if (nodeExt === unloadedExt || key.includes(`:${unloadedExt}:`)) {
                try { node.remove(); } catch (_) {}
                this._activeNodes.delete(key);
                this.lastPassCreated.delete(node);
                mutated = true;
            }
        }
        return mutated;
    }

    clear() {
        this._activeNodes.clear();
        this._nextNodes = null;
        this._createdInPass = new Set();
        this.lastPassCreated = new Set();
    }
}

export const pinMatchesSlot = (pin, slotOrId) => {
    if (!pin || !slotOrId) return false;
    const targetId = typeof slotOrId === 'string' ? slotOrId : (slotOrId.id || '');
    const targetRaw = typeof slotOrId === 'object' && slotOrId.rawId
        ? slotOrId.rawId
        : (targetId.includes('://') ? targetId : (targetId.includes(':') ? targetId.split(':').slice(1).join(':') : targetId));
    const targetExt = typeof slotOrId === 'object' && slotOrId.extName
        ? slotOrId.extName
        : (!targetId.includes('://') && targetId.includes(':') ? targetId.split(':')[0] : null);

    if (pin.id === targetId) return true;
    if (pin.rawId && pin.rawId === targetRaw && (!targetExt || !pin.extName || pin.extName === targetExt)) return true;
    if (targetExt && pin.id === targetRaw && (!pin.extName || pin.extName === targetExt)) return true;
    if (pin.id && !pin.id.includes('://') && pin.id.includes(':')) {
        const [pExt, pRaw] = pin.id.split(':');
        if (pRaw === targetRaw && (!targetExt || pExt === targetExt)) return true;
    }
    if (pin.id === targetRaw && !targetExt) return true;
    return false;
};

/**
 * Drops pins and windows of inactive extensions and migrates legacy projection ids to their slot's id, in columns,
 * active tabs, history, windows and focus history. Pure: returns the new state parts, the migration map and whether
 * anything changed. Moved out of the shell's _compileLayout unchanged.
 */
export function migrateLayoutPins(state, subSlots, isExtActive) {
    let changed = false;
    const migrationMap = {};
    const newCols = { ...state.columns };

    COLUMN_ORDER.forEach(col => {
        if (!newCols[col] || !newCols[col].pinned) return;
        const validPins = newCols[col].pinned
            .filter(p => !p.extName || isExtActive(p.extName))
            .map(p => {
                const slotDef = subSlots.find(s => pinMatchesSlot(p, s));

                if (slotDef) {
                    if (p.id !== slotDef.id) {
                        migrationMap[p.id] = slotDef.id;
                        changed = true;
                    }
                    // Compare against what would be written, so a slot that omits an optional field settles.
                    const synced = {
                        id: slotDef.id,
                        rawId: slotDef.rawId || slotDef.id,
                        icon: slotDef.icon || p.icon,
                        label: slotDef.label || p.label,
                        intent: slotDef.intent || p.intent
                    };
                    const needsMetadataSync = Object.keys(synced).some(key => synced[key] !== p[key]);
                    if (needsMetadataSync) {
                        changed = true;
                        return { ...p, ...synced, extName: slotDef.extName };
                    }
                }
                return p;
            });

        if (validPins.length !== newCols[col].pinned.length || changed) {
            if (validPins.length !== newCols[col].pinned.length) changed = true;  // a dropped ghost pin is a change to save
            newCols[col] = { ...newCols[col], pinned: validPins };
            if (newCols[col].active && migrationMap[newCols[col].active]) {
                newCols[col].active = migrationMap[newCols[col].active];
                changed = true;
            } else if (newCols[col].active && !validPins.some(p => pinMatchesSlot(p, newCols[col].active))) {
                newCols[col].active = validPins.length > 0 ? validPins[0].id : null;
                changed = true;
            }
            if (Array.isArray(newCols[col].history)) {
                newCols[col].history = newCols[col].history.map(h => migrationMap[h] || h);
            }
        }
    });
    const rawWindows = state.windows || [];
    const activeWindows = rawWindows.filter(w => !w.extName || isExtActive(w.extName));
    if (activeWindows.length !== rawWindows.length) {
        changed = true;
    }
    let newWindows = activeWindows.map(w => {
        const slotDef = subSlots.find(s => s.id === w.id || (w.extName && s.extName === w.extName && s.rawId === w.id));
        if (slotDef && w.id !== slotDef.id) {
            migrationMap[w.id] = slotDef.id;
            changed = true;
            return { ...w, id: slotDef.id, rawId: slotDef.rawId, extName: slotDef.extName, icon: slotDef.icon || w.icon, label: slotDef.label || w.label };
        }
        return w;
    });

    let newFocusHistory = (state.focusHistory || []).map(f => {
        if (f && f.id && migrationMap[f.id]) {
            changed = true;
            return { ...f, id: migrationMap[f.id] };
        }
        return f;
    });
    return { changed, migrationMap, columns: newCols, windows: newWindows, focusHistory: newFocusHistory };
}
