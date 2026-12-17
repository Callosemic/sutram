// sutram/js/index.js
// Layer 2: Sutram Headless State, Offline and Layout Kernel Public Entrypoint
import * as Chassis from 'sutram-chassis';

export * from './sutram_sdk.js';
export * from './client.js';
export * from './offline.js';
export * from './shell_vault.js';
export * from './poller.js';
export * from './shortcuts.js';
// migrateLayoutPins stays internal to the shell (ADR-0037 split); the rest of projection_engine is public.
export { SutramProjectionCompiler, SutramProjectionPool, pinMatchesSlot } from './projection_engine.js';
export { visibleColumns, COLUMN_ORDER } from './projection_visibility.js';
export * from './drag-coordinator.js';
export * from './app_shell.js';
export * from './shared_styles.js';
export * from './primitives.js';
export * from './inputs.js';
export * from './utils.js';

export const {
    getEventPath,
    getEventTarget,
    getDeepElementFromPoint,
    anchorTopLayerPopover,
    syncTopLayerPopover,
    acquireBodyScrollLock,
    releaseBodyScrollLock
} = Chassis.physics || {};
