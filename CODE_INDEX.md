# Sutram / yenVUI Code Index

This index serves as the architectural map. It outlines the core directories and their operational purpose to maintain a clear mental model of the ecosystem, preventing cognitive overload and logic drift.

```text
sutram/
├── .github/                        # GitHub repository configuration
│   └── workflows/                  # GitHub Actions workflows
│       └── ci.yml                  # Runs the shared Callosemic stack battery (akasa -> sutram -> insetu) on every push to main.
├── .gitignore                      # Git exclusion rules and workspace tracking ignores
├── .gitkeep                        # Folder preservation tracking marker
├── CHANGELOG.md                    # Automated semantic release change log ledger
├── CODE_INDEX.md                   # Architectural directory map and operational index
├── LICENSE                         # Apache-2.0 open-source software license
├── NOTICE                          # Copyright notice and attribution ledger
├── build_matrix.json               # Vendor artifact distribution build matrix schema
├── docs/                           # Central Single Source of Truth for documentation
│   ├── 00_index.md                 # Master ecosystem documentation index
│   ├── 01_engineering_standards.md # Unified Sutram and yenVUI engineering standards & guardrails
│   ├── 02_yenvui_blueprint.md      # Presentation chassis philosophy and atomic component arsenal
│   ├── ADR_INDEX.md                # Global Architectural Decision Record (ADR) ledger index
│   ├── adrs/                       # Centralized ADR chronological decision ledger
│   │   ├── 0005_yenvui_popover_toasts_gesture_selection.md # ADR-0005: Native popover API and selection physics
│   │   ├── 0006_yenvui_gesture_swipe_axis_locking.md # ADR-0006: Gesture swipe axis locking and event handshakes
│   │   ├── 0007_sutram_offline_microkernel_and_metronome_backoff.md # ADR-0007: Offline micro-kernel architecture and metronome visibility backoff
│   │   ├── 0008_yenvui_duck_typed_selection_contracts.md # ADR-0008: Duck-typed selection contracts for gesture targets
│   │   ├── 0009_sutram_spatial_layout_and_projection_engine.md # ADR-0009: Spatial 3-column layout engine and DOM projection pooling
│   │   ├── 0010_sutram_floating_window_projection.md # ADR-0010: Floating window projection layer and z-index management
│   │   ├── 0011_sutram_context_mixin_and_grid_constrained_windows.md # ADR-0011: SutramContextMixin and grid-constrained spatial window projections
│   │   ├── 0012_yv_icon_component_and_direct_node_retention.md # ADR-0012: Native yv-icon component and direct Lit element node retention
│   │   ├── 0013_sutram_dynamic_spatial_ratios_and_light_dom_bem_styles.md # ADR-0013: Proportional column layout ratios and Light-DOM BEM primitive consolidation
│   │   ├── 0014_sutram_focus_backstack_worker_broker_and_content_visibility.md # ADR-0014: Focus MRU backstack, singleton worker broker, and content-visibility pruning
│   │   ├── 0015_sutram_decoupled_host_contracts_popout_shell_and_action_aggregation.md # ADR-0015: Decoupled host contracts, popout shell projection, and action aggregation
│   │   ├── 0016_yenvui_diff_viewer_and_diff_utils.md # ADR-0016: Kinetic diff-viewer primitive, LCS diff utilities, and theme-neutral observation
│   │   ├── 0017_yenvui_top_layer_popover_anchoring_and_spatial_geometry_tokens.md # ADR-0017: Top-layer popover anchoring engine and standardized spatial geometry tokens
│   │   ├── 0018_spatial_drag_hud_css_mask_icons_and_offline_write_through.md # ADR-0018: Spatial drag HUD coordinator, CSS mask-image icon primitive, and offline cache write-through
│   │   ├── 0019_codemirror_tag_completion_defense_ligature_suppression_and_innerhtml_ban.md # ADR-0019: CodeMirror tag completion defense, ligature suppression, and innerHTML ban
│   │   ├── 0020_multi_window_popout_lifecycle_broadcast_channel_and_declarative_job_runner.md # ADR-0020: Multi-window popout lifecycle, BroadcastChannel IPC synchronization, and declarative job runner
│   │   ├── 0021_declarative_settings_form_engine_configuration_hooks_and_native_esm_caching.md # ADR-0021: Declarative settings form engine, configuration hooks, and native ESM caching
│   │   ├── 0022_store_registry_multi_tenancy_three_way_merge_and_projection_rekeying.md # ADR-0022: StoreRegistry multi-tenancy scoping, three-way text merge, and projection rekeying
│   │   ├── 0023_codemirror_viewport_preservation_prose_engine_and_virtualizer_sizing.md # ADR-0023: CodeMirror viewport preservation, prose typography engine, and virtualizer intrinsic sizing
│   │   ├── 0024_generational_projection_pooling_debounced_persistence_and_lazy_lru_caching.md # ADR-0024: Generational projection pooling, debounced store persistence, and lazy LRU cache buffering
│   │   ├── 0025_root_viewport_physics_guard_kinetic_throw_and_reentrant_scroll_lock.md # ADR-0025: Root viewport physics guard, kinetic momentum throw engine, and reentrant scroll locking
│   │   ├── 0026_pluggable_chassis_contract_ui_adapter_and_kernel_entrypoint.md # ADR-0026: Pluggable Chassis Provider Contract, SutramUIAdapter, Input Event Bridging, and Public Kernel Entrypoint
│   │   ├── 0027_yenvui_autonomous_chassis_provider_and_input_primitives.md # ADR-0027: yenVUI Autonomous Chassis Provider Implementation, Input Primitives Extraction, and Upward Kernel Decoupling
│   │   ├── 0028_compound_target_binding_and_sw_dev_cache_bypass.md # ADR-0028: Compound Target Binding Controls, Dynamic Schema Option Sources, and Development Service Worker Cache Bypass
│   │   ├── 0029_host_agnostic_language_descriptors_stream_modes_and_plaintext_fallback.md # ADR-0029: Host-Agnostic Editor Language Descriptors, StreamLanguage Wrapping, Per-Language Caching, and Plain-Text Fallback
│   │   ├── 0030_zero_css_lego_layout_primitives_semantic_tokens_and_composer.md # ADR-0030: Zero-CSS Lego Layout Primitives, Semantic Token Parameterization, SutramComposer, and Floating HUD
│   │   ├── 0031_offline_app_shell_vault_atomic_cache_overlays_and_markdown_link_widgets.md # ADR-0031: Offline App Shell Vault, Atomic Read-Your-Writes Cache Overlays, Functional Store Initializers, User Column Capacity, and Editor Markdown Link Widgets
│   │   ├── 0032_versioned_build_staging_navigation_cutover_and_esm_loader.md # ADR-0032: Versioned Build Staging, Navigation-Gated Cutover, Captive-Portal Defense, and Zero-Dependency ESM Test Loader
│   │   ├── 0033_pluggable_backend_adapter_and_authenticated_offline_transport.md # ADR-0033: Pluggable Backend Adapter Contract, Akasa Reference Adapter, and Adapter-Routed Offline Transport
│   │   ├── 0034_fit_then_overflow_entity_actions_card_width_tiers_and_variant_sets.md # ADR-0034: Fit-Then-Overflow Entity Action Rows, Self-Measured 720px Card Width Tiers, Variant-Set Split Buttons, and 900ms Confirmation Holds
│   │   ├── 0035_single_row_column_headers_position_bar_slot_observation_and_click_suppression.md # Draft ADR-0035 documenting single-row spatial column headers, the 4px top position bar, post-render overflow clamping, slot-piercing contain...
│   │   ├── 0036_column_bands.md    # ADR-0036.
│   │   ├── 0037_projection_visibility.md # ADR-0037: the shell tells surfaces when they come on screen or leave it (onProjectionShown and onProjectionHidden), from what render drew.
│   │   ├── 0038_offline_reliability_outbox_revisions_timeouts_and_build_probation.md # ADR-0038: outbox rows carry a revision, requests time out, 401/429 stay queued, and a promoted build keeps its fallback until it boots.
│   │   └── archived/               # Deeply embedded baseline architectural records preserved for historical reference
│   │       ├── 0001_sutram_ioc_microkernel_architecture.md # ADR-0001: IoC microkernel and slot layout architecture
│   │       ├── 0002_sutram_bootloader_and_resilience_patterns.md # ADR-0002: Stage 1 bootloader and error boundary standards
│   │       ├── 0003_yenvui_theme_mutation_observers.md # ADR-0003: Dynamic theme mutation observer pattern
│   │       └── 0004_yenvui_codemirror6_tab_view_caching.md # ADR-0004: Encapsulated CodeMirror 6 and tab caching
│   └── yenvui_contracts.md         # Interface contract specification and CSS intent tokens for yenVUI presentation chassis
├── package-lock.json               # Lockfile for the test-only npm dependencies
├── package.json                    # Test-only npm dependencies (fake-indexeddb for the outbox tests); sutram ships no npm package
├── pyproject.toml                  # Python project metadata and semantic release configuration
├── readme.md                       # Master repository architecture map and component reference
├── sutram/                         # Core Sutram IoC Micro-Kernel runtime
│   └── js/                         # Pure ES module frontend runtime kernel and utilities
│       ├── app_shell.js            # Declarative web component app shell and tab layout router
│       │   ├── function getSpatialMetrics(capacity, activeViewport, layout...) # Computes proportional column widths, track offsets, and window bounds using normalized layout ratios across 1-3 column capacities.
│       │   └── class SutramAppShell # Top-level 3-column spatial viewport shell coordinating single-row column headers, chip-row tab launchers, whole-header column panning, intent position bar, projection pooling, visibility hooks, and windowed surfaces.
│       ├── chassis_adapter.js      # Composite DAG tree and corner-pinned floating telemetry HUD primitives
│       │   ├── class SutramDagTree # Universal wavefront and hierarchy DAG tree visualization primitive.
│       │   └── class SutramFloatingHud # Corner-pinned collapsible status and telemetry HUD drawer.
│       ├── client.js               # Pluggable backend adapter contract, Akasa reference adapter, and HTTP transport provider interface
│       │   ├── class SutramApiError # Structured HTTP error subclass carrying status and parsed JSON body for backend adapter JSON helpers.
│       │   ├── function validateBackendAdapter(adapter) # Verifies that a backend adapter implements all required transport, auth, and stream methods.
│       │   ├── function registerBackendAdapter(adapter) # Validates and registers the active BackendAdapterRegistry singleton instance.
│       │   ├── function getBackendAdapter() # Returns the currently registered backend adapter instance or null.
│       │   ├── class SutramBackendAdapter # Base pluggable backend transport adapter defining default scoped fetch, health probe, and job polling hooks.
│       │   ├── class AkasaBackendAdapter # Reference backend adapter implementing timeout-bounded token bootstrap, 401 retry, build ID sniffing, scoped abort signals, timeout-configured OfflineHttpProvider delegation, SSE streams, and SutramApiError JSON helpers.
│       │   ├── class SutramDataClient # Agnostic data provider client delegating reads and mutations to an injected transport provider.
│       │   └── class HttpProvider  # Default globalThis.fetch-backed HTTP transport provider for GET, POST, and DELETE requests.
│       ├── drag-coordinator.js     # Spatial drag-and-drop overlay coordinator for interactive column reordering
│       │   └── class SutramDragCoordinator # Dual-mode spatial drag HUD coordinating tab docking, column reordering, window spanning, and popout ejection.
│       ├── index.js                # Public Layer 2 barrel entrypoint exporting Sutram stores, offline engines, and UI primitives
│       ├── inputs.js               # Standard form input elements (text, select, textarea, toggle, combobox, target binding, composer)
│       │   ├── function bridgeInputEvents(BaseClass) # Event bridge wrapping chassis form inputs to emit sutram-input-changed
│       │   ├── class SutramInput   # Single-line text input bridged to Sutram event bus
│       │   ├── class SutramSelect  # Dropdown select control bridged to Sutram event bus
│       │   ├── class SutramTextarea # Multiline auto-sizing textarea bridged to Sutram event bus
│       │   ├── class SutramToggle  # Boolean toggle switch bridged to Sutram event bus
│       │   ├── class SutramCombobox # Searchable and filterable text combobox with dropdown options
│       │   ├── class SutramTargetBinding # Compound endpoint and model selector pairing select and combobox with model candidate validity retention
│       │   └── class SutramComposer # Slash-command message composer with token chip extraction and native textarea synchronization
│       ├── merge.js                # The three-way text merge moves into its own module.
│       │   └── function threeWayMergeText(baseText, localText, remoteText) # Deterministic three-way text merge of two edits of baseText: the local one and the remote one.
│       ├── net_timeouts.js         # Request bounds for hangs (fetchWithTimeout, OFFLINE_DEFAULT_TIMEOUTS) and the 429 Retry-After reading, used by offline.js
│       │   ├── function fetchWithTimeout(fetchFn, options = {}, timeoutMs...) # Runs fetchFn(options) with a signal that aborts after timeoutMs or when the caller's own signal aborts.
│       │   ├── function withinTimeout(promise, ms) # Settles with promise, or rejects with a TimeoutError after ms (0 or less: no bound).
│       │   └── function retryAfterMs(res) # Parses HTTP Retry-After headers (delta-seconds or HTTP-date) into clamped backoff milliseconds (1s min, 15s default, 10m cap).
│       ├── offline.js              # Offline IndexedDB persistence manager, outbox reconciler, and network hysteresis manager
│       │   ├── function getBackendAdapter() # Resolves the active BackendAdapterRegistry instance from globalThis or window.Sutram.
│       │   ├── function emitOfflineTelemetry(message, type = 'info', category...) # Dispatches structured sutram:offline-telemetry events across the window bus.
│       │   ├── class SutramDB      # [stale?] IndexedDB storage engine for VFS blob caching, atomic cache overlays, prefix eviction, lazy LRU tracking, revisioned outbox mutations, non-overwriting DLQ retry, and abort/versionchange-safe transactions.
│       │   ├── class OfflineHttpProvider # [stale?] Adapter-routed network-first HTTP gateway with bounded read/mutation timeouts, scope-signal chaining, 502/503/504 gateway fallback, IoC cache predicates, and unreachable-verified offline outbox queueing.
│       │   ├── class NetworkHysteresisManager # Adapter-aware burst-verification connectivity probe preventing premature online transitions on flaky networks.
│       │   ├── class OutboxReconciler # [stale?] Sequential outbox drainer: deletes only unchanged rows, holds on 401, backs off on 429, dead-letters other 4xx, and tells every tab when it reconciled.
│       │   └── class SutramCacheWarmer # Background low-priority cache warmer routing requests through the registered backend adapter with queue inspection and offline circuit-breaking.
│       ├── poller.js               # Background job status polling factory with tier-0 API integration
│       │   └── function createJobPoller(apiClient) # sutram/js/poller.js Standalone background job status polling routine
│       ├── primitives.js           # Presentation primitives (buttons, modals, toast, selection, status)
│       │   ├── function validateChassisContract(chassisProvider) # Verifies that a mounted presentation chassis exports all 28 required UI primitive classes.
│       │   ├── class SutramUIAdapter # Registers pass-through <sutram-*> custom element wrappers over the active chassis provider.
│       │   ├── class SutramVirtualList # Virtualized scroll list wrapper around lit-virtualizer with double-virtualization de-escalation.
│       │   ├── function renderAdaptiveLabel({ icon = '', label = '', badge =...) # Renders a responsive icon + label or icon + badge pair based on available container width.
│       │   ├── class SutramIcon    # 0.5 Semantic Icon & Layout Bricks
│       │   ├── class SutramView    # Primary viewport container bridging zen-mode exit events to the Sutram event bus.
│       │   ├── class SutramStack   # Flexbox and auto-fit CSS Grid layout stack primitive.
│       │   ├── class SutramSurface # Semantic container surface supporting panel, inset, tinted, floating, and banner variants.
│       │   ├── class SutramActionBar # Responsive horizontal action bar that auto-collapses button labels on overflow.
│       │   ├── class SutramSidebarLayout # Responsive split-pane sidebar and stage layout with mobile drawer collapse.
│       │   ├── class SutramBtn     # Synchronous action button primitive.
│       │   ├── class SutramProjectionWindowControls # Multi-window pop-out and dock-in toolbar control with pre-action save hooks.
│       │   ├── class SutramAsyncBtn # State-aware asynchronous action button with offline read-only degradation, jobRoute execution, and 900ms confirmation holds.
│       │   ├── class SutramStatusBar # 2.
│       │   ├── class SutramToastContainer # Notification container binding toast store state to UI render cycles.
│       │   ├── function formatTokenEstimate(tokens) # A token count for people: 384, 4.3k, 12k.
│       │   ├── class SutramSelectionTray # Multi-item selection staging tray with empty host collapse, slot-piercing adaptive chip width, fit-then-overflow bulk entity actions, and keepSelection-aware auto-clear.
│       │   ├── class SutramCategorizedList # Categorized list container grouping items into SutramCategorySection and SutramCardGroup blocks.
│       │   ├── class SutramFolderBrowser # Interactive directory tree browser with breadcrumb navigation and off-main-thread tree building.
│       │   ├── class SutramModal   # Native dialog modal wrapper bridging closure events to the Sutram event system.
│       │   ├── class SutramWindow  # Grid-constrained floating window surface supporting column spanning, focus elevation, and tab docking.
│       │   ├── class SutramFieldCard # Labeled form field card primitive with validation feedback and reset controls.
│       │   ├── class SutramSettingsForm # Schema-driven settings form renderer supporting hierarchical scopes, repeaters, and action triggers.
│       │   ├── class SutramGenericSettingsModal # Modal wrapper hosting SutramSettingsForm for extension and system configuration.
│       │   ├── class SutramVariantBtn # Split button primitive for variant sets with last-used default resolution, keepDrawerOpen/keepSelection forwarding, and width reservation.
│       │   ├── function computeFitActionCount(containerWidth, buttonWidths = [...) # Calculates how many action buttons fit within a container width before reserving space for the 3-dot overflow trigger.
│       │   ├── class SutramEntityActions # Fit-then-overflow entity action row and menu-bar broker supporting variant-set split buttons, post-render overflow clamping, keepSelection forwarding, and sectioned overflow dropdowns.
│       │   ├── class SutramCard    # State-aware polymorphic card primitive with SelectionStore binding, 720px inline/drawer action tiers, and confirmation-gated drawer closure.
│       │   ├── class SutramCardGroup # 10.
│       │   ├── class SutramSearchBar # Search bar wrapper bridging Yenvui search events to Sutram-standard events.
│       │   ├── class SutramSpinner # A spinner component extending the base YenvuiSpinner presentation primitive.
│       │   ├── class SutramEmptyState # An empty state indicator component extending the base YenvuiEmptyState presentation primitive.
│       │   ├── class SutramBoard   # A board layout component extending the base YenvuiBoard presentation primitive.
│       │   ├── class SutramColumn  # A column layout component extending the base YenvuiColumn presentation primitive.
│       │   ├── class SutramTag     # A tag display component extending the base YenvuiTag presentation primitive.
│       │   ├── class SutramLabel   # A label component extending the base YenvuiLabel presentation primitive.
│       │   ├── class SutramScrubTrack # A scrub track component extending the base YenvuiScrubTrack presentation primitive.
│       │   ├── class SutramScrollView # A scrollable container component extending the base YenvuiScrollView presentation primitive.
│       │   ├── class SutramToolbar # A toolbar component that re-emits search change events from the underlying YenvuiToolbar.
│       │   ├── class SutramDropdown # Context popover menu with fuzzy search filtering and status-bar error event bridging.
│       │   ├── class SutramTabs    # A tab container that intercepts and re-emits Yenvui tab selection events as sutram-tab-selected.
│       │   ├── class SutramFilterDropdown # A filter dropdown component extending the base YenvuiFilterDropdown presentation primitive.
│       │   ├── class SutramCollapsible # A collapsible section that proxies internal toggle events to the component instance level.
│       │   ├── class SutramCategorySection # A category section container extending the base YenvuiCategorySection presentation primitive.
│       │   ├── class SutramPill    # Pill filter wrapper bridging toggling events to the Sutram event bus.
│       │   ├── class SutramFilterGroup # Pill filter group wrapper bridging yenvui-filter-changed to filter-changed.
│       │   ├── class SutramEditor  # CodeMirror 6 editor wrapper bridging change, selection, scroll, and link-clicked events with word-count plugin support.
│       │   ├── class SutramSelectorModal # Fuzzy-searchable modal item picker powered by SutramWorkerBroker.
│       │   ├── class SutramReportProjection # Multi-tab spatial report and log output viewer with text_blob entity actions.
│       │   ├── class SutramDiffViewer # Dual-box diff viewer synced to DiffViewStore state for mode and wrapping preferences.
│       │   └── class SutramSubtabMenu # Column left-pinned view sub-tab header menu rendering a 4-part column-jump and refresh quick bar alongside group-scoped bulk actions, flattened variant sets, extraContentNodes view controls, and view menu actions.
│       ├── projection_engine.js    # Declarative layout projection compiler (SutramProjectionCompiler)
│       │   ├── class SutramProjectionCompiler # Compiles and sorts declarative layout slots by primary navigation priority and registry order.
│       │   ├── class SutramProjectionPool # Manages generational mark-and-sweep lifecycle, per-pass creation tracking, and caching of projection DOM nodes.
│       │   ├── function pinMatchesSlot(pin, slotOrId) # Evaluates whether a pinned projection entry matches a layout slot definition or target identifier.
│       │   └── function migrateLayoutPins(state, subSlots, isExtActive) # Drops inactive extension pins/windows and migrates legacy projection ids to canonical slot ids across columns, history, windows, and focusHistory.
│       ├── projection_visibility.js # Which columns are on screen (visibleColumns) and the tracker that diffs rendered surfaces to invoke onProjectionShown and onProjectionHidden (ADR-0037).
│       │   ├── function normalizeLayoutRatios(layoutRatios) # The layout's ratios, one positive number per column; anything else reads as equal thirds.
│       │   ├── function trackWindow(layoutState) # The track's window, read once from a layout state: how many columns it shows, the first one, the ratios and the columns themselves.
│       │   ├── function visibleColumns(layoutState) # Returns the ordered column ids currently inside the track's visible window.
│       │   ├── function callHook(node, hook) # Safely invokes an optional surface visibility hook and logs synchronous throws or rejected promises.
│       │   └── class ProjectionVisibilityTracker # Diffs staged render visibility against the previous pass to fire transition-only surface hooks and visibility-change events.
│       ├── shared_styles.js        # Lit CSS intent tokens, presentation primitives, and theme styles
│       ├── shell_vault.js          # App Shell Vault: per-build shell staging, service worker registration, and boot and rollback reports (ADR-0031, ADR-0038)
│       │   ├── function getBackendAdapter() # Resolves the active BackendAdapterRegistry instance from globalThis or window.Sutram.
│       │   ├── function purgeSutramCaches({ forceWhenOffline = false } = {}) # Safely clears CacheStorage and Service Worker registrations while guarding offline sessions.
│       │   ├── function reportSutramBuildBooted(options = {}) # Tells the service worker this page's build booted, so it may retire the fallback build it kept.
│       │   ├── function requestSutramBuildRollback({ timeoutMs = 3000 } = {}) # Asks the service worker to serve the build it kept as a fallback from the next page load on, e.g.
│       │   ├── function ensureSutramAppShellCached(options = {}) # Single-flight versioned App Shell vault stager: assets from the new page, dropped files skipped, ETag 304 revalidation, adapter-routed transport.
│       │   └── function bootSutramServiceWorker(options = {}) # Registers the Service Worker, wires reconciliation state, and schedules deferred App Shell vault warming.
│       ├── shortcuts.js            # Centralized context-aware keydown shortcut router
│       │   └── function initShortcutRouter(registry, getActiveContexts) # sutram/js/shortcuts.js Centralized hierarchical shortcut router
│       ├── sutram-boot.js          # Stage 1 bootloader for importmap synthesis, SemVer parsing, and guardrails
│       ├── sutram_sdk.js           # IoC Micro-Kernel, SutramElement base class, SutramContextMixin, and ExtensionRegistry
│       │   ├── function createSutramStore(name, initialStateOrFn, persiste...) # Creates a state store with persistence schemas, epoch-guarded async actions, and registry integration.
│       │   ├── function bindStoreInput(store, statePath, currentValue,...) # Generates reactive form inputs bound to specific state paths within a Sutram store.
│       │   ├── function SutramContextMixin(SuperClass) # Mixin equipping Web Components with automatic Zustand subscriptions, dynamic unsubscribe, slotted container resize observation, intervals, and global listener teardown.
│       │   ├── class SutramElement # Base LitElement class with SutramContextMixin lifecycle management and render error boundaries.
│       │   ├── function resolveSelectionEntityType(items = []) # Resolves a homogeneous entityType string for uniform multi-item selections or 'bulk' for mixed selections.
│       │   └── function canUseMultiWindowPopout() # Evaluates whether the current viewport and display mode support multi-window popouts.
│       ├── sw-core.js              # Abstracted Service Worker core runtime for offline caching, navigation fallbacks, and build promotion with a kept fallback
│       ├── utils.js                # Pure algorithmic utility helpers (fuzzy filter, debounce, coalescedAsync, slugify, time formatting, nativeShareFiles)
│       │   ├── function shallowEqual(a, b) # Performs a shallow equality check on two values, including specialized support for Map and Set types.
│       │   ├── function normalizeAccentText(str) # Removes diacritical marks and converts input strings to lowercase for normalized comparison.
│       │   ├── function fuzzyFilterObjects(items, query, getSearchString =...) # Filters and ranks an array of objects based on a fuzzy matching algorithm against a search string.
│       │   ├── function debounce(callback, delay = 300) # Wraps a function to execute only after a specified delay since the last invocation.
│       │   ├── function coalescedAsync(asyncFn) # Wraps an async function to ignore intermediate calls while the previous execution is pending.
│       │   ├── function slugify(str) # Converts a string into a URL-friendly slug by normalizing characters and replacing non-alphanumeric chars.
│       │   ├── function truncateFilename(filename, maxLen = 24, ellipsis...) # Truncates a filename to a max length while preserving the extension if possible.
│       │   ├── function clone(obj) # Deep clones an object using structuredClone with a fallback to JSON serialization.
│       │   ├── function compileDagWavefronts(nodes, options = {}) # Topologically sorts nodes into wavefronts of parallelizable tasks based on parent dependencies.
│       │   ├── function extractTemplateVariables(text, options = {}) # Parses text to identify unique template placeholders, excluding reserved macros and specific prefixes.
│       │   ├── function interpolateTemplateVariables(text, values = {}, options = {}) # Replaces template placeholders in text with provided values, supporting fallbacks and macro normalization.
│       │   ├── function copyToClipboard(text) # Attempts to write plain text to the system clipboard and throws an error if access is denied.
│       │   ├── function copyRichHtml(htmlStr, plainText = null) # Copies HTML content to the clipboard with a plain-text fallback, using ClipboardItem API if available.
│       │   ├── function copyRawText(text, successCallback, errorCall...) # Copies text to the clipboard and executes the provided success or error callback functions.
│       │   ├── function downloadBlob(blob, filename) # Triggers a browser download for a given Blob object using a temporary anchor element.
│       │   ├── function nativeShareFiles(fileObjects) # Uses the native Web Share API to share files, ensuring MIME type safety and guarding file references during transfer.
│       │   ├── function downloadFile(fetchUrl, fallbackFilename, fetc...) # Fetches a resource and downloads it as a file, inferring the filename from response headers if possible.
│       │   ├── function bindGhostDrag(e, label, icon = '📄', payloadDat...) # Configures a custom drag-and-drop ghost image and populates dataTransfer with the provided metadata.
│       │   ├── function buildFileTree(files, stripPrefix = '', options...) # Transforms a flat list of file paths into a hierarchical nested directory tree structure.
│       │   ├── function resolveDirectoryState(treeRoot, currentPath = [], opti...) # Retrieves the directory entries for a specific path within a file tree, optionally filtering files.
│       │   ├── function timeAgo(timestamp) # Converts a timestamp into a human-readable string indicating elapsed time since that moment.
│       │   ├── function formatDate(timestamp) # Formats a timestamp into a localized date string, defaulting to an error message if invalid.
│       │   ├── function resolveSutramAsset(relativePath, fallbackMetaUrl =...) # Resolves an asset URL by combining a relative path with the configured base public path.
│       │   └── class SutramWorkerBroker # Manages communication with a background worker for search and tree-building tasks with main-thread fallbacks.
│       ├── wordcount.js            # Ephemeral word count widget decoration plugin for CodeMirror 6
│       │   ├── class WordCountWidget # A CodeMirror 6 widget component that renders a stylized badge displaying a word count value.
│       │   └── function buildDecorations(state) # Calculates word counts from document markers and generates decoration ranges for CodeMirror 6 display.
│       └── workers/                # Dedicated off-main-thread Web Worker scripts
│           └── search-worker.js    # Web Worker for asynchronous fuzzy filtering and directory tree construction
├── tests/                          # Automated presentation chassis compliance tests and fitness functions
│   ├── fitness/                    # Modular static analysis rules for Sutram and yenVUI architectural invariants
│   │   ├── __init__.py             # Unit test package initializer
│   │   │   └── def run_all()       # Executes all fitness test suites to validate project-wide architectural rules.
│   │   ├── core.py                 # Shared file walker and violation reporting state
│   │   │   ├── class FitnessState  # Maintains a counter for the number of architectural violations discovered during fitness testing.
│   │   │   ├── def report_violation(rule_name, filepath, line_num, message) # Logs a standardized error report for architectural rule violations in the codebase.
│   │   │   └── def collect_unique_files(directories, extensions) # Recursively yields unique file paths from specified directories while skipping ignored system folders.
│   │   ├── rules_sutram.py         # Sutram micro-kernel domain isolation, metronome, and store schema rules
│   │   │   └── def check_sutram_rules() # Validates Sutram micro-kernel isolation, import safety, and domain coupling constraints.
│   │   └── rules_yenvui.py         # yenVUI presentation token, dialog lifecycle, and container query rules
│   │       └── def check_yenvui_rules() # Enforces yenVUI presentation token usage, dialog lifecycle safety, and CSS architecture requirements.
│   ├── fitness_functions.py        # CLI entrypoint for Sutram and yenVUI architectural fitness validation
│   ├── run_unit_tests.py           # CLI test runner for platform behavioral unit tests
│   ├── sutram_consumer_linter.py   # Reusable static analysis script for consumer UDF compliance
│   │   ├── def strip_lit_expressions(line) # Replaces every Lit ${...} expression on a line with an empty '${}' (brace-balanced, so arrow functions and object literals inside bindings a...
│   │   ├── def mask_js_comments_and_strings(text) # Returns the text with the inside of every comment and string, template or regex-free literal blanked to spaces (newlines and the quote chara...
│   │   ├── def iter_self_listeners_in_connected_callback(text) # Yields (line_no, event) for each listener a component adds to itself inside connectedCallback(), either this.addEventListener(...) or this.r...
│   │   ├── def iter_entity_action_objects(text) # Yields (line_number, key_name) for top-level keys inside entityActions array declarations.
│   │   ├── def iter_sutram_tags(text) # Yields every <sutram-*> opening tag with its line, attribute text, and names-only text; multi-line and ${...}-safe.
│   │   ├── def load_declared_properties(sutram_root) # Maps each sutram-* tag to its declared properties and reflected attributes, through inheritance, mixins, chassis aliases and passthrough tags.
│   │   ├── def undeclared_bindings(tag, attrs, declared) # Bindings on a sutram tag that name no declared property or attribute, so they would do nothing.
│   │   ├── def run_consumer_lint(target_dir, allow_host_globals) # Sweeps a consumer frontend directory for Sutram/yenVUI compliance.
│   │   └── def check_host_domain_decoupling(target_dir) # Fitness Function: Enforces pure host-neutral Inversion of Control.
│   └── unit/                       # Behavioral unit and integration tests for the Sutram runtime
│       ├── __init__.py             # Unit test package initializer
│       ├── js/                     # Standalone Node.js ESM behavioral integration test suites
│       │   ├── sw_core_promotion.mjs # Node behavioral test: sw-core.js keeps the previous build until the promoted one reports a boot, and falls back to it.
│       │   │   ├── class FakeCache # Simulates a browser Cache API interface for unit testing service worker fetch event behaviors.
│       │   │   ├── class FakeCacheStorage # [stale?] Provides an in-memory implementation of the CacheStorage API for staging behavioral tests.
│       │   │   └── function setup({ reported = true, spacingMs = 0...) # [stale?] A fresh service worker over storage holding build A as active and build B staged as pending.
│       │   └── sw_core_staging.mjs # Node behavioral test exercising ensureSutramAppShellCached through sw-core.js's real fetch event handler on a non-localhost origin.
│       │       ├── class FakeCache # Simulates a browser Cache API interface (match, put, delete) for unit testing service worker fetch event behaviors.
│       │       ├── class FakeCacheStorage # Provides an in-memory implementation of the CacheStorage API for staging behavioral tests.
│       │       ├── function networkFetch(input, init = {}) # Simulates network responses for service worker tests by intercepting fetch calls and mapping URLs to assets.
│       │       └── function swInterceptedFetch(input, init = {}) # Route page fetch() through sw-core.js's real fetch listener
│       ├── js_loader.mjs           # Zero-dependency Node.js ESM loader and minimal browser environment shim for Sutram & yenVUI unit tests.
│       │   └── class MemoryStorage # Implements a key-value storage interface in memory for unit testing browser environments in Node.js.
│       ├── test_consumer_linter.py # Tests the consumer linter: Lit bindings in button labels, whole-tag rules across lines, and undeclared property bindings
│       │   ├── class TestConsumerLinterButtonLabels(unittest.TestCase) # SUTRAM_BUTTON_DECLARATIVE_LABEL_MANDATE must ignore '=>' and '>' inside Lit ${...} bindings.
│       │   ├── class TestConsumerLinterWholeTags(unittest.TestCase) # Tag-level rules read whole tags; undeclared bindings and unknown entityActions schema keys are flagged.
│       │   └── class TestSelfListenerInConstructor(unittest.TestCase) # SELF_LISTENER_IN_CONSTRUCTOR: a listener a component adds to itself in connectedCallback runs once per move.
│       ├── test_offline_reliability.py # Tests for ADR-0038: outbox collapse and in-flight saves, dead-letter retry, 401/429/4xx, timeouts, IndexedDB aborts, tabs, staging and build probation.
│       │   └── class TestOfflineReliability(unittest.TestCase) # [stale?] Node tests against fake-indexeddb (skipped without npm ci) plus the service worker staging and promotion scripts.
│       ├── test_projection_visibility.py # Tests for ADR-0037: on-screen columns, hooks on transitions only, surfaces created in the same render, rekeys, throwing hooks, and the shell...
│       │   └── class TestProjectionVisibility(unittest.TestCase) # Behavioral tests verifying trackWindow, visibleColumns, ProjectionVisibilityTracker transitions, pool creation tracking, barrel exports, and pin migration.
│       └── test_sutram_registry.py # Node.js and Python behavioral tests for StoreRegistry, ExtensionRegistry, and utilities
│           └── class TestSutramRegistry(unittest.TestCase) # Contains behavioral tests for Sutram registry lifecycles, component contracts, algorithms, backend adapter error contracts, and UI adapters.
└── yenvui/                         # Edge-Native presentation chassis and Web Component UI library
    ├── css/                        # Universal CSS theme tokens and layout resets
    │   ├── theme-tokens.css        # CSS custom property tokens for Dark, Light, and E-Ink brutalist themes
    │   └── yenvui-primitives.css   # Atomic presentation resets and utility classes
    └── js/                         # Pure ES module frontend runtime kernel and utilities
        ├── async-btn.js            # Agnostic asynchronous action button with status feedback state machine
        │   ├── function accessibleName(host, label) # A button's name for tooltips and screen readers: its label, else the title set on the element (icon-only buttons).
        │   ├── class YenvuiBtn     # Standard action button with intent, variant, and loading feedback support via click event dispatching.
        │   └── class YenvuiAsyncBtn # Extended action button that manages asynchronous job states, including progress tracking and completion callbacks.
        ├── board.js                # Multi-column container-query responsive layout grid and column container
        │   ├── class YenvuiBoard   # Responsive grid layout component using CSS container queries for dynamic multi-column arrangement.
        │   └── class YenvuiColumn  # Container component for grid layouts that styles columns based on intent and container-query breakpoints.
        ├── card-group.js           # Gesture-locked card container with edge-selection swipe detection, stacked layout rendering, and accordion deck physics
        │   └── class YenvuiCardGroup # Container component for managing card collections with support for accordion behavior and edge-selection gestures.
        ├── card.js                 # Polymorphic card primitive with drawer overlay and long-press selection
        │   └── class YenvuiCard    # Polymorphic card primitive that supports content slots, selection states, and drawer-like overlay interactions.
        ├── category-section.js     # Categorized list section wrapper with header action slot
        │   └── class YenvuiCategorySection # Wrapper for grouped content sections that provides a header area for contextual action slots.
        ├── collapsible.js          # Expandable accordion container with semantic intent styling
        │   └── class YenvuiCollapsible # Accordion-style container providing expandable content regions with configurable semantic intent styling.
        ├── diff-utils.js           # Line-by-line diff calculation algorithms and patch formatting utilities
        │   ├── function computeIntraLineTokens(oldText = '', newText = '') # sutram/yenvui/js/diff-utils.js Zero-dependency diff parsing and 1:1 line alignment utility (Tier 0)
        │   ├── function computeMaxChars(searchLines, replaceLines, inter...) # Calculates the maximum character width across all lines in diff search, replace, and interleaved arrays.
        │   ├── function parseRawHunks(searchStr = '', replaceStr = '') # Computes line-by-line diffs from raw string inputs using a dynamic programming LCS-based algorithm.
        │   ├── function parseNdiff(diffStr = '') # Parses diff text generated by Python's difflib.ndiff format into structured line-by-line comparison data.
        │   ├── function parseUnifiedDiff(diffStr = '') # Parses standard unified diff strings, falling back to ndiff parsing if unified format headers are absent.
        │   └── function parseDiffPayload({ diffText = '', searchStr = '',...) # Selects the appropriate parser for diff data based on whether a unified diff string or raw strings are provided.
        ├── diff-viewer.js          # Dual-box and interleaved split-pane diff presentation component
        │   └── class YenvuiDiffViewer # Component for presenting line-by-line code comparisons using split-pane or interleaved layout modes.
        ├── drop-zone.js            # Top-layer popover drop overlay and drop target presentation primitives
        │   ├── class YenvuiDropOverlay # Top-layer popover overlay that blocks interactions and provides visual feedback for drag-and-drop operations.
        │   └── class YenvuiDropTarget # Visual drop target primitive providing configurable styling and state management for drag-and-drop zones.
        ├── dropdown.js             # Context popover trigger menus and filter dropdown panels
        │   ├── class YenvuiDropdown # Contextual menu or filter panel component that supports keyboard navigation, searching, and slot-based content.
        │   └── class YenvuiFilterDropdown # Filtering panel component that manages popover anchor positioning and filter selection state.
        ├── editor.js               # CodeMirror 6 code editor wrapper with descriptor-based language loading, StreamLanguage wrapping, and per-language caching
        │   ├── function loadLanguageExtension(lang, customResolver = null) # Resolves a CodeMirror language extension from core built-ins or a host descriptor ({url, kind, export, options}), falling back to plain text.
        │   └── class YenvuiEditor  # Encapsulated CodeMirror 6 editor with minimal diff updates, prose helpers, and interactive Markdown link widgets.
        ├── empty-state.js          # Centered empty state feedback container with icon and text slot
        │   └── class YenvuiEmptyState # Renders a centered empty state notification with an icon and optional instructional text.
        ├── filter-group.js         # Interactive pill array for multi-attribute filtering
        │   └── class YenvuiFilterGroup # Interactive pill-based filter array for managing sets of boolean attributes in a group.
        ├── icon.js                 # Create Layer 1 YenvuiIcon chassis primitive supporting semantic size and intent attributes alongside SVG mask caching.
        │   ├── function getIconMaskUrl(name, strokeWidth = '2') # Generates a CSS mask URL from an SVG icon registry with caching, stroke customization, and serialization.
        │   └── class YenvuiIcon    # Component rendering semantic icons as SVG masks with adjustable size, stroke, and color intent.
        ├── index.js                # Public Layer 1 chassis provider entrypoint exporting all yenVUI primitive classes, styles, and physics
        ├── inputs.js               # Standard form input elements (text, select, textarea, toggle)
        │   ├── class YenvuiInput   # A form-compatible text input element with label, state management, and semantic layout support.
        │   ├── class YenvuiSelect  # A custom-styled select dropdown component that manages internal options and input change events.
        │   ├── class YenvuiTextarea # An auto-resizing textarea input component with configurable size, variant, and layout properties.
        │   └── class YenvuiToggle  # A boolean checkbox toggle component with a custom track-and-thumb visual state.
        ├── label.js                # Standardized form label primitive with theme observation support
        │   └── class YenvuiLabel   # A standardized form label component supporting intent styling, truncation, and monospace formatting.
        ├── layout.js               # Implement YenvuiView, YenvuiStack, YenvuiSurface, and YenvuiActionBar layout primitives for the Zero-CSS Lego Standard.
        │   ├── class YenvuiView    # A primary application view container with full-screen, zen mode, and scroll control capabilities.
        │   ├── class YenvuiStack   # A flexible layout component for stacking elements in rows, columns, or grids with gap control.
        │   ├── class YenvuiSurface # A themed container primitive for grouping content with variable padding, background, and intent.
        │   ├── class YenvuiActionBar # A layout primitive that arranges child elements into a single-line or wrapping responsive bar.
        │   └── class YenvuiSidebarLayout # A responsive sidebar-and-main-content layout supporting drawer states and navigation grouping.
        ├── modal.js                # Native HTML5 top-layer dialog modal overlay with backdrop handling
        │   └── class YenvuiModal   # A native dialog-based modal component with configurable sizing and backdrop customization.
        ├── physics.js              # Universal gesture physics controller and Shadow DOM point resolution
        │   ├── function columnBandOf(widthPx) # The band of a column (or window) of this width: { band, capability, compact }.
        │   ├── function columnCountFor(widthPx, maxCount = 3) # How many columns the shell shows at this window width: the count switches halfway between capabilities (1.5 and 2.5 units).
        │   ├── function findColumnContainer(el, selector = BAND_CONTAINER_SE...) # The column, window or shell an element sits in, walking out through slots and shadow roots.
        │   ├── function columnBandForElement(el) # The band of the container an element sits in; outside any column, the window's width.
        │   ├── function observeColumnBand(el, callback) # Calls back with the element's column band whenever its container resizes or it moves to another one.
        │   ├── function acquireBodyScrollLock() # Prevents body scrolling and text selection while blocking operations are active.
        │   ├── function releaseBodyScrollLock() # Restores body scroll and user selection state once active locks are cleared.
        │   ├── function getEventPath(e) # Resolves the full path of an event through Shadow DOM boundaries and standard DOM elements.
        │   ├── function getEventTarget(e, selector = null) # Traverses the event path to find the first element matching a given CSS selector.
        │   ├── function anchorTopLayerPopover(triggerEl, popoverEl, options = {}) # Computes and applies true viewport coordinates for a #top-layer popover element.
        │   ├── function syncTopLayerPopover(triggerEl, popoverEl, isOpen, op...) # Promotes or dismisses a popover element in the browser's #top-layer and synchronizes its anchor coordinates.
        │   ├── function startKineticThrow(scrollEl, samples, { axis = 'y',...) # 60fps Inertial Momentum Throw Engine Applies exponential decay (0.94 friction) to a scroll container's scrollLeft/scrollTop based on recent...
        │   ├── class YenvuiViewportGuard # Singleton Root Viewport Physics Guard (Tier 0 Chassis) Centralizes iOS Safari edge-swipe history navigation prevention across the entire doc...
        │   ├── function getDeepElementFromPoint(x, y, selector = null) # Traverses through shadow roots to identify the deepest element at coordinates, optionally matching a selector.
        │   └── class YenvuiGestureController # Universal Gesture Controller Normalizes PointerEvents for unified desktop/mobile dragging with early horizontal touch claiming and capture-phase post-drag synthetic click suppression.
        ├── pill.js                 # Toggleable tag/badge primitive supporting standard and text variants
        │   └── class YenvuiPill    # A toggleable tag/badge component that dispatches custom events for state changes.
        ├── scroll-view.js          # Container-query responsive scrollable view container with adaptive edge padding
        │   └── class YenvuiScrollView # A container-query responsive scrollable wrapper with configurable edge padding.
        ├── search-bar.js           # Standardized text search input with instant clear action
        │   └── class YenvuiSearchBar # A text-based input component that debounces change events and supports a clear action.
        ├── selection-tray.js       # Floating action tray for batch selection operations
        │   └── class YenvuiSelectionTray # A floating action bar that reveals itself when batch items are selected.
        ├── shared_styles.js        # Lit CSS intent tokens, presentation primitives, and theme styles
        ├── spinner.js              # Asynchronous CSS loading indicator component with custom text label
        │   └── class YenvuiSpinner # A CSS-animated loading indicator that supports an optional text label.
        ├── status-bar.js           # System status and background synchronization indicator bar
        │   └── class YenvuiStatusBar # A bottom-aligned status indicator reflecting application synchronization and error states.
        ├── tabs.js                 # Horizontal swipe carousel tab navigation and cached view router
        │   └── class YenvuiTabs    # A horizontal tab navigation controller with swipe support and integrated view routing.
        ├── tag.js                  # Semantic intent tag primitive with high-contrast theme overrides
        │   └── class YenvuiTag     # A semantic text tag component that supports high-contrast intent-based color styling.
        ├── toast.js                # Non-blocking toast notification alert container
        │   └── class YenvuiToastContainer # A non-blocking notification host that renders a stack of toast alerts.
        ├── toolbar.js              # Sticky header toolbar integrating search, filters, and action slots
        │   └── class YenvuiToolbar # Sticky header toolbar integrating search, filters, and action slots.
        ├── window.js               # Grid-constrained floating workspace dialog surface with column anchor and span layout control
        │   └── class YenvuiWindow  # Grid-constrained floating workspace dialog surface with column anchor and span layout control.
        └── yenvui-base.js          # Base presentation class encapsulating theme mutation observation and lifecycle hooks
            ├── class YenvuiBase    # Base presentation class encapsulating theme mutation observation and lifecycle hooks.
            └── class YenvuiScrubTrack # Scrollable container base with momentum-based gesture controls and RAF-debounced scroll synchronization.
```
