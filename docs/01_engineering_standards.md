# Sutram & yenVUI Engineering Standards & Guardrails

## 1. Core Architectural Laws

### Pluggable Chassis Provider Contract (`sutram-chassis`)
All Layer 2 presentation primitives, spatial app shells, and layout coordinators MUST import presentation components exclusively via the bare specifier `'sutram-chassis'`. Hardcoding relative filesystem imports targeting chassis repositories (e.g., `../../yenvui/js/*`) is strictly prohibited. Consuming host applications map `'sutram-chassis'` to their active presentation library via HTML import maps. All chassis providers must export all 28 primitives defined in `REQUIRED_CHASSIS_PRIMITIVES`.

### Pluggable Backend Adapter Contract (`SutramBackendAdapter`)
All Layer 2 offline transport gateways (`OfflineHttpProvider`), connectivity hysteresis probes (`NetworkHysteresisManager`), background cache warmers (`SutramCacheWarmer`), and app-shell build stagers (`ensureSutramAppShellCached`) MUST route network I/O and health checks through `getBackendAdapter()` (`fetchRaw` / `probeHealth`) when a backend adapter is registered, rather than issuing unauthenticated bare `fetch()` calls. Registered adapters MUST implement all 8 methods in `REQUIRED_BACKEND_ADAPTER_METHODS` (`bootstrap`, `fetchRaw`, `request`, `resolveScopedUrl`, `probeHealth`, `getBuildId`, `pollJob`, `connectStream`) and pass `validateBackendAdapter(adapter)`.

### Higher-Order Form Input Event Bridging
Sutram input primitives (`<sutram-input>`, `<sutram-select>`, `<sutram-textarea>`, `<sutram-toggle>`) MUST inherit directly from chassis input classes wrapped with `bridgeInputEvents`. This wrapper normalizes chassis `yenvui-input-changed` events into `@sutram-input-changed` events, eliminating duplicated template rendering while preserving standard UDF event dispatching.

### The "Dumb Component" Rule
`yenVUI` UI primitives (e.g., `<yenvui-card>`, `<yenvui-modal>`) must remain zero-state, presentation-only components. They MUST NOT query application registries, maintain business logic, or trigger side effects. Communication flows strictly via top-down property binding and bottom-up bubbleable custom events (`yenvui-*` or `yv-*`).

### Composition Over Inheritance
Consuming applications and extension modules MUST NOT extend `yenVUI` UI primitive classes directly. Host applications extend `SutramElement` for Unidirectional Data Flow (UDF) state subscriptions and project templates into `sutram` containers using native HTML `<slot>` tags.
### The Universal CSS Vacuum, Beautiful Baseline & Semantic-First Parameterization
The boundary between Sutram, yenVUI, and host consumers is a strict separation of State/Topology and Aesthetics/Dimensions:
*   **Sutram (The Micro-Kernel):** `shared_styles.js` MUST remain an atomic structural reset (e.g., `box-sizing: border-box`, `scrollbar-width: thin`, and Light-DOM `.yv-*` atomic form/button rules). It must never leak component-specific layout classes.
*   **yenVUI (The Presentation Chassis & Beautiful Baseline):** Every `yenVUI` primitive must render with complete, balanced aesthetics and layout spacing out of the box across Dark, Light, and E-Ink themes without requiring consumer CSS overrides. All structural dimension presets (`--yv-col-xs|sm|md|lg`, `--yv-view-sm|md|lg|xl`, `--yv-modal-sm|md|lg|xl`, `--yv-bubble-max-width`, `--yv-surface-min-h-sm|md|lg`) are centralized in `yenvui/css/theme-tokens.css`.
*   **Semantic-First Parameterization Mandate (`YENVUI_SEMANTIC_PROPERTY_MANDATE` & `SUTRAM_INLINE_STYLE_BAN`):** Component properties and SDK helpers across `yenVUI` and `Sutram` MUST accept only semantic role, intent, state, or scale tokens (`intent="primary|success|warning|danger|highlight|neutral"`, `size="sm|md|lg|xl|full"`, `columns="xs|sm|md|lg"`, `padding="none|xs|sm|md|lg"`, `?grow`, `?fullWidth`, `?flush`, `?scrollable`, `?interactive`, `width="auto|bubble|full"`, `alignSelf="start|center|end|stretch"`). Exposing presentational CSS-value properties (`intentColor`, `bottomBorder`, raw pixel `maxWidth`/`minColWidth`, or `style` passthrough options) is strictly banned.

### Substrate Zero-InnerHTML Law
All components across `yenVUI` and `Sutram` are strictly forbidden from assigning `.innerHTML`. All dynamic content rendering MUST utilize declarative Lit templates (`html````), native text nodes, or CSS mask-image primitives (`<yv-icon>`).
### Monospaced Ligature Suppression Standard
All monospaced text rendering surfaces (code editors, diff viewers, `<pre>`, `<code>`) MUST explicitly suppress contextual font ligatures using `font-variant-ligatures: none` and `font-feature-settings: "liga" 0, "calt" 0` to preserve 1:1 physical character-to-glyph column positioning.
### Substrate Input Control Standardization
Presentation components, workspace overlays, and modals MUST NOT render raw, un-encapsulated HTML form controls (`<input>`, `<textarea>`, `<select>`). All user input and parameter entry MUST utilize standardized substrate primitives (`<sutram-input>`, `<sutram-textarea>`, `<sutram-select>`, `<sutram-toggle>`, `<sutram-combobox>`, `<sutram-target-binding>`, `<sutram-composer>`) binding to `@sutram-input-changed` events. This guarantees uniform design token inheritance, focus trapping, and theme-neutral high-contrast compliance.

* **Post-Render `<select>` Value Synchronization:** Wrapper primitives rendering native `<select>` elements MUST NOT bind `.value` directly on `<select>` in Lit `render()` when `<option>` children are dynamically generated, as Lit evaluates `.value` prior to reconciling child `<option>` nodes. Synchronize `select.value` inside `updated()` after `<option>` elements have rendered.
### Clean Dynamic ESM Specifier Standard
Dynamic module batch loaders (`ExtensionRegistry.loadBatches`) MUST NOT append query parameters (such as `?v=timestamp`) to import URLs. All dynamic module imports must preserve bare specifiers or clean path URLs to ensure deterministic compatibility with browser-native import maps (`<script type="importmap">`) and native module graph deduplication.

### Host-Agnostic Editor Language Descriptor Contract
`<yenvui-editor>` resolves non-core languages exclusively through its injected `languageResolver(languageId)` callback (`null | string | { url, kind: "lezer" | "stream" | "builtin", export, options? }`), caching resolved promises per language in a module-level `Map`. Stream parsers (`kind: "stream"`) are wrapped via `StreamLanguage.define(module[export])`. When no language matches or resolution fails, the editor falls back to plain text (`[]`), never Markdown.

### Virtual List Double-Virtualization De-Escalation Standard
Components utilizing CSS `content-visibility: auto` must parameterize intrinsic sizing via CSS custom properties (e.g., `--card-contain-intrinsic-size`) and MUST explicitly de-escalate to `content-visibility: visible; contain-intrinsic-size: none` within virtualized containers (`:host-context(lit-virtualizer)`, `:host-context(sutram-virtual-list)`). This prevents height oscillation, scrolling micro-stutter, and WebKit paint clipping caused by competing virtualization engines.

### Minimal Buffer Reconciliation & Viewport Preservation
Text editing primitives encapsulating CodeMirror or native text areas MUST NOT execute full document replacements (`from: 0, to: length`) during external reactive updates. Components MUST compute minimal character-level prefix and suffix boundaries (`_applyMinimalDiff`), updating only the delta slice and mapping cursor anchor and scroll offsets to guarantee uninterrupted user focus.

### Isolated Child Toggle Event Containment
Collapsible sections, accordions, and disclosure widgets rendered inside composite cards or list items MUST dispatch toggle notifications with `bubbles: false` and `composed: false`. Emitting bubbling toggle events from nested disclosures leads to accidental event interception and state desynchronization in parent container controllers.

---

## 2. Interaction & Gesture Standards

### The Gesture Controller Mandate
All custom drag, swipe, spatial reordering, or long-press interactions MUST utilize `YenvuiGestureController` (`yenvui/js/physics.js`) rather than binding raw `pointerdown` or `touchstart` event listeners. 

* **Hit Detection:** Use `getDeepElementFromPoint(x, y, selector)` to pierce Shadow DOM boundaries when resolving gesture drop targets.
* **Axis Locking:** Explicitly configure `lockAxis` (`'horizontal'`, `'vertical'`, or `'both'`) to prevent interference with native vertical document scrolling.
* **OS Navigation Defeat:** `YenvuiGestureController` automatically intercepts horizontal drag sequences originating near viewport boundaries to defeat mobile browser edge-swipe back-navigation.
* **Automated Cleanup & Post-Drag Click Suppression:** Drag handles and gesture listeners attached via `YenvuiGestureController` automatically unbind global `pointermove` and `pointerup` handlers when gestures complete or cancel, and automatically intercept the trailing synthetic `click` event in the capture phase whenever a pan or long-press drag occurred so draggable buttons and menu items never double-fire `onClick`.

### Root Viewport Physics Guard Standard (`YenvuiViewportGuard` & `<yenvui-viewport>`)
All mobile and edge-native chassis shells MUST wrap their top-level application layout in `<yenvui-viewport>` or initialize `YenvuiViewportGuard.install()`.
* **Hardware Bezel Protection:** On iOS/iPadOS WebKit viewports, `YenvuiViewportGuard` captures touch events within the 20px hardware bezel to prevent `UIScreenEdgePanGestureRecognizer` history traversal.
* **Vertical Scroll Preservation:** Vertical pans within the bezel resolve ancestor scroll containers and update scroll offsets with velocity tracking.
* **Synthetic Tap Replay:** Stationary bezel taps ($\le 6\text{px}$ movement) dispatch synthetic, composed `MouseEvent('click')` events to ensure interactive controls remain responsive.

### Inertial Momentum Throw Standard (`startKineticThrow`)
Custom scroll surfaces and gesture tracks requiring momentum MUST utilize `startKineticThrow(scrollEl, samples, options)`. Custom inertia implementations using `setInterval` or manual physics loops are strictly forbidden.

### Reentrant Body Scroll Lock Standard
Components and overlays MUST NOT write directly to `document.body.style.overflow` or `document.body.style.userSelect`. All modal, drawer, and gesture locking MUST use `acquireBodyScrollLock()` and `releaseBodyScrollLock()` from `yenvui/js/physics.js`, which reference-count both `overflow: hidden` and `user-select: none` to prevent lock clobbering during concurrent overlay states.

### Column Band Standard
Components adapt to narrowness only through the column bands in `yenvui/js/physics.js` (`RAW_BAND_WIDTH_BAN`): `BAND_QUERY` container queries in CSS, `columnBandOf` / `observeColumnBand` in JavaScript, measured on the column, window or shell the component sits in, never on its own box. Layout steps (inline actions or a drawer, a detail line shown or hidden, wrap, side by side or stacked, grid columns) go by band; `compact` only saves horizontal room (edge to edge, less padding, labels giving way to icons). Smooth fitting to a parent (fit-then-overflow, a caption's font size) has no threshold and stays allowed.

### Horizontal Overscroll Containment Standard
All horizontally scrollable or swipeable chassis containers MUST declare `touch-action: pan-y;` and `overscroll-behavior-x: none;` to eliminate rubber-banding and maintain touch determinism.

### Multi-Window Popout Lifecycle & Popup Blocker Defense
External window projections (ejected editor surfaces or diagnostic panels) MUST conform to the synchronous allocation protocol:
* **Synchronous WindowProxy Allocation:** `window.open('about:blank', ...)` MUST execute synchronously within the direct user pointer gesture before awaiting any asynchronous pre-save hooks (`sutram:before-popout`). Asynchronous operations must resolve after allocation, redirecting the child window via `childWin.location.replace(targetUrl)`. Calling `window.open` after an `await` boundary is strictly prohibited.
* **Capability Gating:** Popout triggers and HUD drop zones MUST be gated behind `canUseMultiWindowPopout()`, automatically deactivating on standalone PWAs and touch-primary single-column viewports (`pointer: coarse` with `columnBandOf(window.innerWidth).capability === 1`, `< 720px`).
* **Double-Click Recall Escape Hatch:** Re-triggering a projection that is already active in a popped-out window twice within 3,500ms MUST close the external window and re-dock the projection locally into the user's active column focus.

---

## 3. DOM & State Management
### Spatial Projection & Generational Mark-and-Sweep Node Pooling
Complex workspace switching and spatial column views MUST route through `SutramProjectionPool` (`sutram/js/projection_engine.js`) and `SutramProjectionCompiler`:

* **Generational Mark-and-Sweep:** Projections must cycle through `beginPass()`, `resolve(componentTag, subId, props)`, and `commitPass()`. Referenced elements are retained across passes while unreferenced nodes are swept to permit native browser garbage collection.
* **Non-Destructive Projection Rekeying:** When identities change (e.g., file renames), projection nodes are re-mapped in place via `pool.rekey(oldId, newId)`, preserving active DOM state, scroll positions, and input buffers.
* **Extension Eviction:** Explicit extension unloading must call `pool.evictExtension(extName)` to remove nodes and destroy associated DOM trees.
* **Visibility Hooks (ADR-0037):** A surface that must react to coming on screen or leaving it defines `onProjectionShown()` / `onProjectionHidden()`; the shell calls them on transitions only (never on first mount, which `connectedCallback` covers, nor on a closed surface, which `disconnectedCallback` covers). Code that is not a surface listens for `sutram:projection-visibility-changed` or reads the shell's `visibleProjections`. Which columns are visible comes from `visibleColumns()`, and the track's window (capacity, viewport, ratios) from `trackWindow()`, which both read: never from re-derived viewport arithmetic.

### Debounced Store Persistence, Functional Initializers & Atomic Flush Barriers
Stores declaring local or session synchronization via `createSutramStore` must throttle persistent I/O and avoid Temporal Dead Zone (TDZ) self-references:
* **Functional Store Initializers & TDZ-Safe `urlParser`:** Stores referencing their own state or actions during initialization MUST pass a functional initializer `(set, get, store) => ({ ... })` to `createSutramStore`, and `schema.urlParser(hash, hydratedState)` MUST inspect its second `hydratedState` argument rather than referencing the outer store variable before assignment completes.
* **Debounced Serialization:** State mutations triggering `localStorage` or `sessionStorage` updates MUST be debounced (250ms) to eliminate main-thread serialization stalls during high-frequency changes.
* **Flush Barriers:** Scope transitions (`StoreRegistry.switchTenantScope`), extension unloading, and document unload (`pagehide`) MUST invoke `store.flushPersistence()` or `StoreRegistry.flushAll()` to guarantee all pending dirty keys commit synchronously before context teardown.

### Non-Blocking Readonly IndexedDB Transactions, Atomic Cache Overlays & App Shell Vault
Client-side offline storage (`SutramDB`), `OfflineHttpProvider`, `net_timeouts.js`, `shell_vault.js`, and `sw-core.js` must guarantee read-your-own-writes consistency, bounded network waits, and reverse-proxy resilience (ADR-0031, ADR-0032, ADR-0038):
* **Read-Only Inspection & Tenant-Agnostic Fallback:** Entity reads (`getVFSBlob`) must execute within `readonly` transactions without synchronous write locks, falling back to `default::` keys when `SutramDB._isTenantAgnosticUrl(filepath)` is true.
* **IndexedDB Settlement & Upgrade Yielding:** Every promise over an IndexedDB transaction MUST settle on `oncomplete`, `onerror` and `onabort` alike, and a promise over a write settles at commit (`oncomplete`), never at its last request: a quota failure aborts at commit. Connections close on `versionchange` and `close` and reopen on next use; `getDB()` rejects an upgrade blocked by another tab after 10 s.
* **Atomic Outbox, Revisions & Drain Classification:** `SutramDB.enqueueMutation` updates or tombstones `vfs_cache` in the same `readwrite` transaction as `sutram_outbox`, merges `pendingMutations`/`deletedMutations` as set unions, and bumps `rev` on every collapse. `OutboxReconciler.drain` removes or dead-letters a row only if `rev`, `timestamp` and `bodyString` are unchanged (a kept row may be rebased by the host's `rebaseKeptRow`), holds the queue on `401` (`sutram-outbox-auth-required`), backs off on `429` (`Retry-After`), halts on `408`, `5xx`, network errors and timeouts, dead-letters other `4xx`, and announces changes on `BroadcastChannel('sutram_outbox')`. `SutramDB.retryDeadLetter` never overwrites a newer queued row with the same `collapseKey`.
* **Bounded Requests:** Reads, writes, outbox replays (reply bodies included), build staging and `AkasaBackendAdapter.bootstrap` are bounded with `fetchWithTimeout` / `withinTimeout` (`OFFLINE_DEFAULT_TIMEOUTS`). A timed-out read falls back to the cache. A write that hits sutram's own timeout is queued only when `_verifyDaemonUnreachable()` confirms the server is out of reach; a caller's own timeout is rethrown.
* **Versioned App Shell Staging, Navigation Cutover & Build Probation:** `shell_vault.js` (`ensureSutramAppShellCached`) stages each build into its own `sutram-build-<buildId>` cache from the fetched `/` HTML plus the host's `assetsFromShell(html)`, skipping a `404`/`410` for a file only the prior page loaded. `sw-core.js` promotes a staged build only on a full navigation (`_promotePendingBuild`), so a running page never gets another build's lazy imports, and keeps the previous build as a fallback until a page reports a boot (`reportSutramBuildBooted()`, `SUTRAM_BUILD_BOOTED`). Once an origin has reported boots, a build that never reports falls back after `MAX_UNCONFIRMED_LOADS` spaced-out loads and is not promoted again; `requestSutramBuildRollback()` falls back at once.
* **Captive-Portal & Gateway Defense:** Responses with HTTP `511`, `502`, `503`, `504`, or `redirected === true` are rejected from build staging and trigger fallback to the active cached shell, preventing broken login screens from overwriting local application vaults.
* **Origin-Aware Serving Physics:** Localhost/loopback origins prioritize Network-First fetches for immediate developer feedback; remote/tailnet origins prioritize Cache-First fetches when a complete versioned build is cached, ensuring instant load performance on high-latency mobile networks.
* **Lazy LRU Buffering:** Access timestamps must be buffered in memory (`_lruBuffer`) and committed asynchronously to `manifest_cache` (`vfs_lru_index`) via `requestIdleCallback`. Cache pruning and prefix eviction (`evictByPrefix`) tasks must flush in-memory buffers prior to mutating cache state.

### Canonical Browser Identity Invariant in Test Harnesses (`globalThis.window === globalThis`)
Headless Node.js test environments and test shims MUST maintain exact reference equality between `globalThis` and `globalThis.window`. Assigning detached object literals (`globalThis.window = { ... }`) splits property resolution between `window.<api>` and `globalThis.<api>`, causing silent discrepancies in Web Component lifecycle handlers, event dispatching, and custom element registries. All Node test harnesses must use `tests/unit/js_loader.mjs` or mutate `globalThis` directly before aliasing `globalThis.window = globalThis`.

### Consolidated Theme Observer Pattern
Components requiring dynamic theme adaptation MUST NOT instantiate individual `MutationObserver` instances on `document.body`. Components MUST extend `YenvuiBase` (which auto-subscribes via `subscribeToTheme`) or call `this.observeTheme()` in `SutramElement` to utilize the shared, Set-based theme subscriber registry.

### Automated Lifecycle Teardowns
To prevent ghost memory leaks and dangling subscriptions, components extending `SutramElement` MUST register listeners and subscriptions via lifecycle helpers:

* **Zustand Subscriptions:** Use `this.subscribe(store, selector, listener)` for changes (it does not report the current value, so event- and tick-style slices never fire on mount) and `this.bindStore(store, stateMapper)` to mirror state onto properties (it applies the current slice first).
* **Timers & Metronomes:** Use `this.registerInterval(callback, delayMs)` or `ExtensionRegistry.registerTick()` instead of raw `setInterval`.
* **Global DOM Listeners & Slotted Container Observation:** Use `this.registerGlobalListener(eventType, targetNode, callback)` and `this.registerOutsideClick(callback)` for DOM events, `this.unsubscribe(unsubFn)` when dynamically re-binding store subscriptions, and `this.observeAssignedContainer(callback, selector)` when a Light-DOM widget slotted into a Shadow-DOM container (such as `.spatial-col`) needs reactive width measurements across the slot boundary (never rely on CSS `@container` queries or `this.parentElement.clientWidth` across a Shadow `<slot>` boundary).
* **Automatic Disconnection:** All registered subscriptions, intervals, resize observers, and listeners are automatically torn down within `SutramElement.disconnectedCallback()`.
* **Listeners on the Element Itself Go in the Constructor:** A component that listens to its own events (relaying a `yenvui-*` event as a `sutram-*` one, a card's tick) adds the listener once, in `constructor()`. `connectedCallback()` runs again every time the element is moved in the DOM (a tab moving to another column, a list re-sorting), so a listener added there runs once per move: `sutram-card` once toggled its selection twice per tap after two moves and looked dead until a reload. Listeners on other targets (`window`, `document`, an ancestor) stay in `connectedCallback()` through `registerGlobalListener`, which removes them on disconnect. Enforced by `SELF_LISTENER_IN_CONSTRUCTOR` in both the substrate's fitness rules and `tests/sutram_consumer_linter.py`, so consumer components are held to it too; the scan masks comments and strings first.

### Top-Layer Popover API & Viewport Coordinate Anchoring
Floating menus, dropdowns, and spatial drawers susceptible to CSS `overflow: hidden` or stacking context clipping MUST use the native browser `#top-layer` via HTML5 `popover="manual"`.
* **State Synchronization:** Components must synchronize popover visibility through `syncTopLayerPopover(triggerEl, popoverEl, isOpen, options)` in `updated(changedProperties)` and ensure clean dismissal (`isOpen = false`) in `disconnectedCallback()`.
* **Dynamic Anchoring:** Coordinate calculations must route through `anchorTopLayerPopover(triggerEl, popoverEl, options)` supporting `'menu'` (auto-reversing horizontal positioning with bidirectional vertical collision drop-up flipping) and `'column-drawer'` (spatial column bounding).
* **Viewport Tracking:** When open, components must bind capture-phase listeners (`window.addEventListener('scroll', fn, true)` and `window.addEventListener('resize', fn)`) and unbind them immediately on close or unmount.

### Multi-Window BroadcastChannel IPC Synchronization
Cross-window state coordination across detached popout surfaces and the host application shell MUST flow through a singleton `_layoutBus = new BroadcastChannel('sutram_layout_bus')`:
* **Presence Ping/Pong & Self-Healing Docking:** Child windows re-docking into the workbench (`dockInProjection`) must issue a `presence_ping` and await a `presence_pong` (120ms timeout). If the host window is active, the projection emits `dock_projection` and closes the child window. If the host has closed, the child window MUST self-heal by upgrading itself into the full workbench shell (`window.location.href = ...`).
* **Pagehide Disposal Tracking:** External popout windows MUST dispatch `popout_closed` upon `pagehide` to clean up active window handles and focus timestamps in the host `LayoutStore`.
* **Microtask Eviction Deferred Broadcast:** Eviction dispatches (`sutram-evict-projection`) must be scheduled via `queueMicrotask` to ensure synchronous callers finish inspecting buffer and uncommitted form state prior to store teardown.
### Declarative Background Job Execution
Long-running asynchronous actions attached to action buttons (`<sutram-async-btn>`) MUST NOT implement ad-hoc promise loops. Buttons declaring a `jobRoute` attribute must route execution through `ExtensionRegistry.executeJobAction`, delegating `onProgress`, `onComplete`, and `onError` callbacks to manage button state machine transitions (`idle` → `loading` → `success` / `error`) automatically.
### Transactional Scope Transition Lock & Layout Compilation Suppression
When switching tenant or workspace contexts, state hydration and layout compilation must execute atomically:
* **The Transition Lock:** Scope swaps MUST initiate via `StoreRegistry.beginScopeTransition(targetScopeId)` and conclude via `StoreRegistry.endScopeTransition()`.
* **Recompilation Suppression:** While `StoreRegistry.isTransitioning()` is true, calls to `ExtensionRegistry.compileLayout()` and dispatches of `sutram-layout-recompile` MUST be suppressed or canceled, preventing intermediate render cycles against partially hydrated stores. A single compilation pass is automatically dispatched upon `endScopeTransition()`.
* **Scope-Stamped Evictions:** Eviction broadcasts (`sutram-evict-projection`) must carry the originating `scopeId` in `event.detail` to ensure tenant-scoped stores ignore evictions emitted by alternate scopes.

### Epoch-Guarded Asynchronous Store Fetching
All asynchronous network fetch methods declared within `createSutramStore` (conventionally prefixed with `fetch*`):
* **Epoch Tracking:** Methods MUST automatically be wrapped with `_scopeEpoch` validation. If the workspace scope switches or `store.resetMemoryOnly()` executes while a request is in flight, the returned payload must be silently discarded to prevent stale state poisoning.
* **Request Coalescing:** Identical concurrent async requests must be coalesced via `coalescedAsync` to eliminate redundant network traffic.

### Non-Destructive Projection Rekeying Protocol
When a file, document, or projection identity changes:
* **Identity Re-Mapping:** The layout kernel MUST update projection identifiers across pinned columns, history backstacks, and active popout windows via `LayoutStore.rekeyProjection(oldId, newId, newLabel)`.
* **DOM Retention:** Shells and presentation containers MUST NOT unmount or recreate DOM nodes during a rekey. Components must update internal cache keys (`sutram-rekey-projection`) and retain active editor buffers, scroll positions, and DOM instances.
* **Cross-Window IPC:** Rekey events must broadcast across `_layoutBus` (`BroadcastChannel`) to synchronize popout and host window instances simultaneously.

### Causal Monotonicity & The Procedural Timer Ban
State synchronization across stores, projections, and network gateways MUST be strictly event-, revision-, and hash-driven rather than time-bound:
* **The Determinism Law:** Timers (`setTimeout`, `utils.debounce`) are permitted strictly for rate-limiting (slew limiting), network transport timeouts, and visual toast/status decay. Using timers or `Date.now()` timestamp deltas to order state transitions, await DOM/store hydration, or suppress mutation echoes is strictly prohibited.
* **Pre-Broadcast Mutation Settlement:** Network mutation gateways (`executeWorkspaceMutation`) MUST await the caller's `onSuccess` state update callback *before* broadcasting global mutation events, ensuring local stores reflect confirmed revisions and baseline hashes before reactive listeners evaluate the event.
* **Monotonic Revision & Ancestor Guards:** Asynchronous read-reconciliation tasks must snapshot the local buffer/store revision (`docRevision`) and `baseHash` prior to network dispatch, aborting if local state advances while the request is in flight or if the fetched payload matches a known historical ancestor hash (`ancestorHashes`).

---

## 4. Iconography & Graphic Dictionary Standard

### The ExtensionRegistry Icon Contract
All core modules and extension components MUST use standard Lucide string identifiers (e.g., `icon: 'trash-2'`) rather than raw emoji strings across all registry schemas (`layoutSlots`, `entityActions`, `settingsActions`, `batchActions`)[cite: 10].
### CSS Mask Icon Rendering Standard
Web Components rendering icons MUST utilize the native `<yv-icon>` micro-primitive or CSS mask-image styles (`mask-image`, `-webkit-mask-image`) rather than imperative DOM scanning (`window.lucide.createIcons`) or `.innerHTML` parsing. This ensures zero-cost paint updates, immune to DOM traversal churn.

### Graphic Dictionary
When building new features or declaring actions, semantic concepts MUST map directly to these canonical Lucide tokens[cite: 10]:

| Semantic Concept | Lucide Token (`data-lucide`) |
| --- | --- |
| **Save / Persist / Disk** | `save` |
| **Sync / Patch / Execute** | `zap` |
| **Repository / Archive / Bundle** | `package` |
| **Tools / Settings / Config** | `wrench` / `settings` |
| **Delete / Remove / Clear** | `trash-2` |
| **Edit / Rename / Modify** | `edit-3` |
| **File / Document / Receipt** | `file-text` |
| **Folder / Directory** | `folder` |
| **Copy / Clipboard** | `clipboard` |
| **Download / Pull** | `download` |
| **Share / Upload / Export** | `share` / `upload` |
| **Undo / Revert / Pre-State** | `rewind` |
| **Restore / Target / Post-State** | `target` |
| **Swap / Refresh / Retry** | `refresh-cw` |
| **Warning / Alert / Poison** | `alert-triangle` |
| **Success / Confirm / Check** | `check-circle` |
| **Error / Cancel / Close** | `x-circle` / `x` |
| **Search / Inspect** | `search` |
| **Parts / Chunks / Components** | `puzzle` |
| **Move / Transfer** | `truck` |
| **History / Timeline** | `history` |
| **Terminal / Console / Command** | `terminal` |
| **Prose / Write / Essay** | `pen-tool` |

---

## 5. The Three-Tier Bug Diagnostic & Verification Governance

Every defect or regression discovered across the `sutram` micro-kernel or `yenVUI` presentation chassis must be triaged through a three-tier decision tree before writing a fix:

```text
                                                                BUG DIAGNOSED
                                                                            │
                ┌──────────────────────────────┼──────────────────────────────┐
                ▼                              ▼                              ▼
1. Structural / Form           2. Behavioral Invariant        3. Isolated Logic
        (DOM/CSS purity, innerHTML,    (StoreRegistry transitions,    (LCS diff math,
        upward host domain leaks,      generational node pooling,     3-way text merge,
        unmanaged listeners)           consumer SDK contracts)        gesture axis locking)
                │                              │                              ▼
                ▼                              ▼                       Local Regression Test
    Fitness Linter                 Contract / Matrix Test       (Headless Node ESM test)
    (`fitness_functions.py` &      (Headless Node ESM suite)
        `sutram_consumer_linter.py`)

```

1. **Structural Anti-Pattern $\rightarrow$ Substrate & Consumer Fitness Linters (`tests/fitness_functions.py` & `tests/sutram_consumer_linter.py`):**
* *Criterion:* If the defect is caused by a structural or presentation violation—such as `.innerHTML` assignment, upward references to host application domains (`inSetu`, `yomama://`, `vfs:diff:`), raw un-encapsulated HTML form controls, coarse store subscriptions, or bubbling toggle events—that an LLM or developer could repeat in another component tomorrow, codify it in the static fitness linters.


2. **Behavioral Invariant $\rightarrow$ Headless ESM Contract Test (Node.js):**
* *Criterion:* If the defect represents a breach of a cross-component or multi-tenant state contract (e.g., `StoreRegistry.beginScopeTransition()` / `endScopeTransition()` suppressing intermediate layout recompiles, non-destructive `localStorage`/`sessionStorage` hydration, `_scopeEpoch` stale-fetch discarding, or `SutramProjectionPool` mark-and-sweep retention), codify it as a deterministic headless Node.js ESM test.


3. **Isolated Logic Flaw $\rightarrow$ Local Unit Regression Test:**
* *Criterion:* If the defect is an algorithmic edge case inside a pure utility or physics function (e.g., `threeWayMergeText` in `sutram/js/merge.js`, `_applyMinimalDiff` cursor anchor mapping, or `anchorTopLayerPopover` viewport boundary flipping), add a targeted assertion to the unit test suite and keep cross-language parity twins (`sutram/js/merge.js` and Python `akasa/merge.py`) synchronized statement-for-statement.


