"""ADR-0037: which columns are on screen, and the shown/hidden hooks the shell calls on surfaces."""
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

JS_LOADER_PATH = Path(__file__).resolve().parent / "js_loader.mjs"


class TestProjectionVisibility(unittest.TestCase):

    def _run(self, body: str) -> None:
        node_bin = shutil.which("node")
        if not node_bin:
            self.skipTest("Node.js is not installed")
        with tempfile.TemporaryDirectory() as tmp:
            script = Path(tmp) / "run_test.mjs"
            script.write_text("import assert from 'node:assert/strict';\n" + body, encoding="utf-8")
            res = subprocess.run([node_bin, f"--import={JS_LOADER_PATH.as_uri()}", script.name],
                                 cwd=tmp, capture_output=True, text=True, timeout=10)
        self.assertEqual(res.returncode, 0, f"Node test failed:\nSTDOUT:\n{res.stdout}\nSTDERR:\n{res.stderr}")

    def test_visible_columns_follow_capacity_and_viewport(self):
        self._run(r"""
const { visibleColumns } = await import('sutram/projection_visibility.js');
assert.deepEqual(visibleColumns({ capacity: 3, mobileViewportIndex: 1 }), ['left', 'center', 'right']);
assert.deepEqual(visibleColumns({ capacity: 1, mobileViewportIndex: 0 }), ['left']);
assert.deepEqual(visibleColumns({ capacity: 1, mobileViewportIndex: 1 }), ['center']);
assert.deepEqual(visibleColumns({ capacity: 1, mobileViewportIndex: 2 }), ['right']);
assert.deepEqual(visibleColumns({ capacity: 2, mobileViewportIndex: 0 }), ['left', 'center']);
assert.deepEqual(visibleColumns({ capacity: 2, mobileViewportIndex: 1 }), ['center', 'right']);
// The viewport index is clamped so the window never runs past the last column.
assert.deepEqual(visibleColumns({ capacity: 2, mobileViewportIndex: 2 }), ['center', 'right']);
assert.deepEqual(visibleColumns({ capacity: 3, mobileViewportIndex: 2 }), ['left', 'center', 'right']);
// Defaults match the shell's: three columns, viewport 1.
assert.deepEqual(visibleColumns({}), ['left', 'center', 'right']);
assert.deepEqual(visibleColumns(null), ['left', 'center', 'right']);
""")

    def test_visible_columns_read_layout_ratios_as_the_track_does(self):
        # visibleColumns and the track's geometry read layoutRatios through one normalizer, so they agree.
        self._run(r"""
const { visibleColumns, normalizeLayoutRatios } = await import('sutram/projection_visibility.js');
assert.deepEqual(normalizeLayoutRatios([1, 2, 1]), [1, 2, 1]);
// Anything that is not one positive number per column falls back to equal thirds.
for (const bad of [null, undefined, [], 'wide', [1, 1], [1, 1, 1, 1], [1, 'a', 1], [1, 0, 1], [1, -2, 1], [1, NaN, 1]]) {
    assert.deepEqual(normalizeLayoutRatios(bad), [1, 1, 1], `fallback for ${JSON.stringify(bad)}`);
}
assert.deepEqual(visibleColumns({ capacity: 2, mobileViewportIndex: 1, layoutRatios: [1, 2, 1] }), ['center', 'right']);
assert.deepEqual(visibleColumns({ capacity: 3, layoutRatios: [] }), ['left', 'center', 'right']);
assert.deepEqual(visibleColumns({ capacity: 3, mobileViewportIndex: 1, layoutRatios: [1, 1, 1, 1] }), ['left', 'center', 'right']);
assert.deepEqual(visibleColumns({ capacity: 2, mobileViewportIndex: 1, layoutRatios: 'wide' }), ['center', 'right']);
// A viewport index that is not a number reads as the default, never as an empty screen.
assert.deepEqual(visibleColumns({ capacity: 1, mobileViewportIndex: NaN }), ['center']);
assert.deepEqual(visibleColumns({ capacity: 1, mobileViewportIndex: '2' }), ['center']);
""")

    def test_hooks_fire_on_transitions_only(self):
        self._run(r"""
const { ProjectionVisibilityTracker } = await import('sutram/projection_visibility.js');
const calls = [];
const surface = (id) => ({
    onProjectionShown() { calls.push(`shown:${id}`); },
    onProjectionHidden() { calls.push(`hidden:${id}`); },
});
const git = surface('git'), notes = surface('notes'), tasks = surface('tasks');
const events = [];
window.addEventListener('sutram:projection-visibility-changed', (e) => events.push(e.detail));
const t = new ProjectionVisibilityTracker();

// First render: nothing fires, but the set is known.
t.commit(new Map([['git', git], ['tasks', tasks]]));
assert.deepEqual(calls, []);
assert.deepEqual(events, []);
assert.deepEqual(t.visible.sort(), ['git', 'tasks']);

// Same set again (a Layout change that moved nothing on screen): nothing fires.
t.commit(new Map([['git', git], ['tasks', tasks]]));
assert.deepEqual(calls, []);
assert.deepEqual(events, []);

// Switch the column showing git to notes.
t.commit(new Map([['notes', notes], ['tasks', tasks]]));
assert.deepEqual(calls, ['shown:notes', 'hidden:git']);
assert.deepEqual(events.at(-1), { shown: ['notes'], hidden: ['git'], visible: ['notes', 'tasks'] });

// Back again: git is shown once.
calls.length = 0;
t.commit(new Map([['git', git], ['tasks', tasks]]));
assert.deepEqual(calls, ['shown:git', 'hidden:notes']);
""")

    def test_a_surface_created_in_this_render_is_not_shown(self):
        self._run(r"""
const { ProjectionVisibilityTracker } = await import('sutram/projection_visibility.js');
const calls = [];
const fresh = { onProjectionShown() { calls.push('shown'); } };
const events = [];
window.addEventListener('sutram:projection-visibility-changed', (e) => events.push(e.detail));
const t = new ProjectionVisibilityTracker();
t.commit(new Map());
t.commit(new Map([['fresh', fresh]]), new Set([fresh]));
assert.deepEqual(calls, [], 'its connectedCallback already loads it');
assert.deepEqual(events.at(-1).shown, ['fresh'], 'listeners still learn it is on screen');
""")

    def test_staged_records_commit_once_and_reset_starts_over(self):
        self._run(r"""
const { ProjectionVisibilityTracker } = await import('sutram/projection_visibility.js');
const calls = [];
const a = { onProjectionShown() { calls.push('shown:a'); }, onProjectionHidden() { calls.push('hidden:a'); } };
const b = { onProjectionShown() { calls.push('shown:b'); } };
const t = new ProjectionVisibilityTracker();
t.stage(new Map([['a', a]]));
t.commitStaged();
t.stage(new Map([['b', b]]));
t.commitStaged();
assert.deepEqual(calls, ['shown:b', 'hidden:a']);
// No new stage (a render that threw): committing again changes nothing.
t.commitStaged();
assert.deepEqual(calls, ['shown:b', 'hidden:a']);
// After reset, the next commit is a first commit.
t.reset();
assert.deepEqual(t.visible, []);
t.stage(new Map([['a', a]]));
t.commitStaged();
assert.deepEqual(calls, ['shown:b', 'hidden:a']);
""")

    def test_the_track_window_is_read_once_for_columns_and_geometry(self):
        self._run(r"""
const { trackWindow, visibleColumns } = await import('sutram/projection_visibility.js');
// Capacity that is not a positive number reads as the default (three); a negative one as one column.
for (const capacity of [null, undefined, 0, NaN, 'wide', {}]) {
    assert.deepEqual(trackWindow({ capacity }).columns, ['left', 'center', 'right'], `capacity ${String(capacity)}`);
    assert.equal(trackWindow({ capacity }).capacity, 3);
}
assert.equal(trackWindow({ capacity: -2 }).capacity, 1);
// A viewport index that is not a number reads as the default, and the index is clamped.
for (const v of [null, undefined, NaN, '2', {}]) {
    assert.deepEqual(trackWindow({ capacity: 1, mobileViewportIndex: v }), { capacity: 1, viewport: 1, layoutRatios: [1, 1, 1], columns: ['center'] });
}
assert.equal(trackWindow({ capacity: 2, mobileViewportIndex: 9 }).viewport, 1);
assert.deepEqual(trackWindow({ layoutRatios: [1, 2, 1] }).layoutRatios, [1, 2, 1]);
assert.deepEqual(visibleColumns({ capacity: 'wide', mobileViewportIndex: 1 }), ['left', 'center', 'right']);
""")

    def test_the_drawn_track_follows_the_same_window_as_the_visible_columns(self):
        self._run(r"""
const { SutramAppShell } = await import('sutram/app_shell.js');
const { ExtensionRegistry } = await import('sutram/sutram_sdk.js');
ExtensionRegistry.registerExtension('trk', { layoutSlots: [
    { slot: 'slots:sub-navigation', targetParent: 'ctrl', id: 'one', component: 'trk-one' },
]});
const shell = new SutramAppShell();
const track = { style: {} };
Object.defineProperty(shell, 'shadowRoot', { value: { querySelector: (sel) => sel === '.spatial-track' ? track : null, querySelectorAll: () => [] } });
shell._layoutConfig = ExtensionRegistry.getLayoutSlots();
const columns = { left: { pinned: [] }, center: { pinned: [{ id: 'trk:one' }], active: 'trk:one' }, right: { pinned: [] } };
const paint = (state) => { shell._spatialState = state; shell.render(); shell.updated(new Map()); };
// A phone with no usable viewport index shows the center column, and the track is moved to the center column.
paint({ capacity: 1, mobileViewportIndex: null, columns, windows: [] });
assert.deepEqual(shell.visibleProjections, ['trk:one']);
assert.equal(track.style.transform, 'translateX(-100%)');
// No usable capacity reads as three columns: the track rests at the start and a window counts as on screen.
paint({ capacity: 0, mobileViewportIndex: 1, columns, windows: [{ id: 'win:w', component: 'trk-win', anchorCol: 'center', span: 1 }] });
assert.equal(track.style.transform, 'translateX(-0%)');
assert.ok(shell.visibleProjections.includes('win:w'));
assert.equal(shell._isColumnOnScreen('left'), true);
""")

    def test_dropping_a_ghost_pin_that_is_not_active_is_saved(self):
        self._run(r"""
const { migrateLayoutPins } = await import('sutram/projection_engine.js');
const subSlots = [{ slot: 'slots:sub-navigation', id: 'git:git', rawId: 'git', extName: 'git', icon: 'git', label: 'Git' }];
const pin = { id: 'git:git', rawId: 'git', extName: 'git', icon: 'git', label: 'Git' };
const out = migrateLayoutPins({ columns: { left: { pinned: [pin, { id: 'gone:x', extName: 'gone' }], active: 'git:git' } } }, subSlots, (e) => e !== 'gone');
assert.equal(out.changed, true, 'the shell writes the layout only when changed');
assert.deepEqual(out.columns.left.pinned, [pin]);
assert.equal(out.columns.left.active, 'git:git');
""")

    def test_evicting_an_extension_forgets_its_new_surfaces_and_null_created_is_empty(self):
        self._run(r"""
const { SutramProjectionPool } = await import('sutram/projection_engine.js');
const { ProjectionVisibilityTracker } = await import('sutram/projection_visibility.js');
const pool = new SutramProjectionPool();
pool.beginPass();
const node = pool.resolve('sutram-test-a', 'a');
node.extName = 'gone';
pool.commitPass();
assert.ok(pool.lastPassCreated.has(node));
pool.evictExtension('gone');
assert.equal(pool.lastPassCreated.has(node), false);
const t = new ProjectionVisibilityTracker();
t.commit(new Map());
t.commit(new Map([['a', {}]]), null);
""")

    def test_a_first_render_that_throws_keeps_the_next_render_a_first_render(self):
        self._run(r"""
const { ProjectionVisibilityTracker } = await import('sutram/projection_visibility.js');
const calls = [];
const events = [];
window.addEventListener('sutram:projection-visibility-changed', (e) => events.push(e.detail));
const a = { onProjectionShown() { calls.push('shown:a'); } };
const t = new ProjectionVisibilityTracker();
// The first render threw, so it staged nothing; its updated() still commits.
t.commitStaged();
assert.deepEqual(t.visible, []);
// The first render that draws is still a first render: it records and fires nothing.
t.stage(new Map([['a', a]]));
t.commitStaged(new Set());
assert.deepEqual(calls, []);
assert.deepEqual(events, []);
assert.deepEqual(t.visible, ['a']);
// The same after a reset (a reconnected shell whose first render throws).
t.reset();
t.commitStaged();
t.stage(new Map([['a', a]]));
t.commitStaged();
assert.deepEqual(events, []);
""")

    def test_the_shell_defaults_a_partial_layout_and_counts_windows_by_the_columns_they_span(self):
        self._run(r"""
const { SutramAppShell } = await import('sutram/app_shell.js');
const { ExtensionRegistry } = await import('sutram/sutram_sdk.js');
ExtensionRegistry.registerExtension('span', { layoutSlots: [
    { slot: 'slots:sub-navigation', targetParent: 'ctrl', id: 'one', component: 'span-one' },
]});
const shell = new SutramAppShell();
Object.defineProperty(shell, 'shadowRoot', { value: { querySelector: () => null, querySelectorAll: () => [] } });
shell._layoutConfig = ExtensionRegistry.getLayoutSlots();
const columns = { left: { pinned: [] }, center: { pinned: [{ id: 'span:one' }], active: 'span:one' }, right: { pinned: [] } };
const paint = (state) => { shell._spatialState = state; shell.render(); shell.updated(new Map()); };
const win = (anchorCol, span) => [{ id: 'win:w', component: 'span-win', anchorCol, span }];

// A layout state without capacity or viewport reads as the defaults (three columns), windows included.
paint({ columns, windows: win('center', 1) });
assert.deepEqual(shell.visibleProjections.sort(), ['span:one', 'win:w']);

// On a tablet showing center and right, a window anchored left that spans two columns reaches the screen.
paint({ capacity: 2, mobileViewportIndex: 1, columns, windows: win('left', 2) });
assert.ok(shell.visibleProjections.includes('win:w'));
// One that spans only the left column does not.
paint({ capacity: 2, mobileViewportIndex: 1, columns, windows: win('left', 1) });
assert.equal(shell.visibleProjections.includes('win:w'), false);
// Malformed ratios do not empty the screen.
paint({ capacity: 3, mobileViewportIndex: 1, layoutRatios: [], columns, windows: [] });
assert.deepEqual(shell.visibleProjections, ['span:one']);
""")

    def test_a_rekeyed_surface_is_neither_hidden_nor_shown(self):
        self._run(r"""
const { ProjectionVisibilityTracker } = await import('sutram/projection_visibility.js');
const calls = [];
const editor = { onProjectionShown() { calls.push('shown'); }, onProjectionHidden() { calls.push('hidden'); } };
const t = new ProjectionVisibilityTracker();
t.commit(new Map([['vfs://a/old.md', editor]]));
t.commit(new Map([['vfs://a/new.md', editor]]));
assert.deepEqual(calls, []);
""")

    def test_an_async_hook_that_rejects_is_logged_not_left_unhandled(self):
        self._run(r"""
const { ProjectionVisibilityTracker } = await import('sutram/projection_visibility.js');
const errors = [];
const unhandled = [];
process.on('unhandledRejection', (r) => unhandled.push(r));
const origError = console.error;
console.error = (...args) => errors.push(args);
const asyncBad = { async onProjectionShown() { throw new Error('async boom'); } };
const t = new ProjectionVisibilityTracker();
t.commit(new Map());
t.commit(new Map([['asyncBad', asyncBad]]));
await new Promise(r => setTimeout(r, 20));
console.error = origError;
assert.equal(unhandled.length, 0);
assert.equal(errors.length, 1);
""")

    def test_a_surface_already_disconnected_is_not_told_it_is_hidden(self):
        self._run(r"""
const { ProjectionVisibilityTracker } = await import('sutram/projection_visibility.js');
const calls = [];
const closed = { isConnected: true, onProjectionHidden() { calls.push('closed'); } };
const swiped = { isConnected: true, onProjectionHidden() { calls.push('swiped'); } };
const t = new ProjectionVisibilityTracker();
t.commit(new Map([['closed', closed], ['swiped', swiped]]));
closed.isConnected = false;  // closed: Lit removed it, and its disconnectedCallback already cleaned up
t.commit(new Map());
assert.deepEqual(calls, ['swiped']);
""")

    def test_the_barrel_exports_visible_columns_but_not_the_tracker(self):
        self._run(r"""
const idx = await import('sutram/index.js');
assert.equal(typeof idx.visibleColumns, 'function');
assert.equal(idx.ProjectionVisibilityTracker, undefined);
assert.deepEqual(idx.COLUMN_ORDER, ['left', 'center', 'right']);
// The barrel's projection_engine surface is what it was before the pin identity split.
assert.equal(typeof idx.SutramProjectionCompiler, 'function');
assert.equal(typeof idx.SutramProjectionPool, 'function');
assert.equal(typeof idx.pinMatchesSlot, 'function');
assert.equal(idx.migrateLayoutPins, undefined, 'the shell\'s migration helper is internal');
assert.equal(idx.normalizeLayoutRatios, undefined);
""")

    def test_a_throwing_hook_does_not_stop_the_others(self):
        self._run(r"""
const { ProjectionVisibilityTracker } = await import('sutram/projection_visibility.js');
const calls = [];
const errors = [];
const origError = console.error;
console.error = (...args) => errors.push(args);
const bad = { onProjectionShown() { throw new Error('boom'); } };
const good = { onProjectionShown() { calls.push('good'); } };
const t = new ProjectionVisibilityTracker();
t.commit(new Map());
t.commit(new Map([['bad', bad], ['good', good]]));
console.error = origError;
assert.deepEqual(calls, ['good']);
assert.equal(errors.length, 1);
// Surfaces without hooks are fine.
t.commit(new Map([['plain', {}]]));
""")

    def test_pool_clear_drops_its_record_of_created_surfaces(self):
        self._run(r"""
const { SutramProjectionPool } = await import('sutram/projection_engine.js');
const pool = new SutramProjectionPool();
pool.beginPass();
pool.resolve('sutram-test-a', 'a');
pool.commitPass();
assert.equal(pool.lastPassCreated.size, 1);
pool.beginPass();
pool.resolve('sutram-test-b', 'b');
pool.clear();
assert.equal(pool.lastPassCreated.size, 0);
pool.beginPass();
pool.commitPass();
assert.equal(pool.lastPassCreated.size, 0, 'a node made before clear() is not reported later');
""")

    def test_pool_reports_the_surfaces_it_created_this_pass(self):
        self._run(r"""
const { SutramProjectionPool } = await import('sutram/projection_engine.js');
const pool = new SutramProjectionPool();
pool.beginPass();
const a = pool.resolve('sutram-test-a', 'a');
pool.commitPass();
assert.ok(pool.lastPassCreated.has(a));
pool.beginPass();
const again = pool.resolve('sutram-test-a', 'a');
const b = pool.resolve('sutram-test-b', 'b');
pool.commitPass();
assert.strictEqual(again, a);
assert.equal(pool.lastPassCreated.has(a), false);
assert.ok(pool.lastPassCreated.has(b));
""")

    def test_the_shell_records_what_it_drew_and_swiping_shows_and_hides(self):
        self._run(r"""
const { SutramAppShell } = await import('sutram/app_shell.js');
const { ExtensionRegistry } = await import('sutram/sutram_sdk.js');
ExtensionRegistry.registerExtension('demo', { layoutSlots: [
    { slot: 'slots:sub-navigation', targetParent: 'ctrl', id: 'one', component: 'demo-one' },
    { slot: 'slots:sub-navigation', targetParent: 'ctrl', id: 'two', component: 'demo-two' },
    { slot: 'slots:sub-navigation', targetParent: 'ctrl', id: 'three', component: 'demo-three' },
]});
const shell = new SutramAppShell();
// The Node shim has no shadow DOM; a stub lets the shell's real updated() run.
Object.defineProperty(shell, 'shadowRoot', { value: { querySelector: () => null, querySelectorAll: () => [] } });
shell._layoutConfig = ExtensionRegistry.getLayoutSlots();
const columns = {
    left: { pinned: [{ id: 'demo:two' }], active: 'demo:two' },
    center: { pinned: [{ id: 'demo:one' }, { id: 'demo:three' }], active: 'demo:one' },
    right: { pinned: [] },
};
const phone = (viewport, extra = {}) => ({ capacity: 1, focusedColumn: 'center', mobileViewportIndex: viewport,
                                           layoutRatios: null, columns, windows: [], ...extra });
// Render, then Lit's updated(), as the shell runs.
const paint = (state) => {
    shell._spatialState = state;
    shell.render();
    shell.updated(new Map());
};

paint(phone(1));
assert.deepEqual(shell.visibleProjections, ['demo:one'], 'only the center column is on a phone screen');

const calls = [];
for (const [id, node] of shell._projectionPool._activeNodes) {
    node.onProjectionShown = () => calls.push(`shown:${node.dataset.subId}`);
    node.onProjectionHidden = () => calls.push(`hidden:${node.dataset.subId}`);
}
// Swipe to the left column: its active tab is shown, the center's is hidden.
paint(phone(0));
assert.deepEqual(calls, ['shown:demo:two', 'hidden:demo:one']);

// Switch the center column's tab while it is off screen: nothing changes on screen.
calls.length = 0;
columns.center = { ...columns.center, active: 'demo:three' };
paint(phone(0));
assert.deepEqual(calls, []);

// Desktop: all three columns; the center now shows three.
paint({ ...phone(1), capacity: 3 });
assert.deepEqual(shell.visibleProjections.sort(), ['demo:three', 'demo:two']);

// A window anchored to an on-screen column counts; on a phone, one anchored to an off-screen column does not.
paint({ ...phone(1), capacity: 3, windows: [{ id: 'win:a', component: 'demo-win', anchorCol: 'center', span: 1 }] });
assert.ok(shell.visibleProjections.includes('win:a'));
paint(phone(1, { windows: [{ id: 'win:a', component: 'demo-win', anchorCol: 'left', span: 1 }] }));
assert.equal(shell.visibleProjections.includes('win:a'), false);

// A render that throws keeps the last record: nothing is hidden by the failure.
paint(phone(0));
calls.length = 0;
const resolve = shell._projectionPool.resolve.bind(shell._projectionPool);
shell._projectionPool.resolve = () => { throw new Error('render failed'); };
const origError = console.error;
console.error = () => {};
paint(phone(0));
console.error = origError;
shell._projectionPool.resolve = resolve;
assert.deepEqual(calls, []);
assert.deepEqual(shell.visibleProjections, ['demo:two']);

// A pin whose slot has no component draws nothing, so it is not visible.
ExtensionRegistry.registerExtension('bare', { layoutSlots: [
    { slot: 'slots:sub-navigation', targetParent: 'ctrl', id: 'empty' },
]});
shell._layoutConfig = ExtensionRegistry.getLayoutSlots();
paint(phone(1, { columns: { ...columns, center: { pinned: [{ id: 'bare:empty' }], active: 'bare:empty' } } }));
assert.equal(shell.visibleProjections.includes('bare:empty'), false);

// Disconnecting resets the record, so a reconnected shell starts as on its first render.
shell.disconnectedCallback();
assert.deepEqual(shell.visibleProjections, []);
calls.length = 0;
paint(phone(0));
assert.deepEqual(calls, []);
""")

    def test_a_pop_out_shell_records_its_one_projection(self):
        self._run(r"""
const { SutramAppShell } = await import('sutram/app_shell.js');
const { ExtensionRegistry } = await import('sutram/sutram_sdk.js');
ExtensionRegistry.registerExtension('pop', { layoutSlots: [
    { slot: 'slots:sub-navigation', targetParent: 'ctrl', id: 'one', component: 'pop-one', allow_popout: true },
]});
const shell = new SutramAppShell();
Object.defineProperty(shell, 'shadowRoot', { value: { querySelector: () => null, querySelectorAll: () => [] } });
shell._layoutConfig = ExtensionRegistry.getLayoutSlots();
shell.variant = 'popout';
// A pop-out window names its projection in the URL hash (#/<workspace>/<view>/<id>).
window.location.hash = '#/ws/view/pop:one';
shell._spatialState = { capacity: 3, mobileViewportIndex: 1, columns: { left: { pinned: [] }, center: { pinned: [] }, right: { pinned: [] } }, windows: [] };
shell.render();
shell.updated(new Map());
assert.deepEqual(shell.visibleProjections, ['pop:one']);
""")

    def test_layout_pin_migration_moves_out_of_the_shell_unchanged(self):
        # The shell's ghost-pin cleanup and legacy id migration, now a pure function in projection_engine.js.
        self._run(r"""
const { migrateLayoutPins, pinMatchesSlot } = await import('sutram/projection_engine.js');
const subSlots = [
    { slot: 'slots:sub-navigation', id: 'git:git', rawId: 'git', extName: 'git', icon: 'git', label: 'Git' },
    { slot: 'slots:sub-navigation', id: 'notes:notes', rawId: 'notes', extName: 'notes', icon: 'note', label: 'Notes' },
];
const active = (ext) => ext !== 'gone';

// A legacy raw id is migrated everywhere it appears; a pin of an inactive extension is dropped.
const state = {
    columns: {
        left: { pinned: [{ id: 'git', extName: 'git' }, { id: 'gone:x', extName: 'gone' }], active: 'git', history: ['git', 'notes:notes'] },
        center: { pinned: [{ id: 'notes:notes', rawId: 'notes', extName: 'notes', icon: 'note', label: 'Notes' }], active: 'notes:notes' },
        right: { pinned: [] },
    },
    windows: [{ id: 'notes', extName: 'notes' }, { id: 'w:gone', extName: 'gone' }],
    focusHistory: [{ id: 'git' }, null],
};
const out = migrateLayoutPins(state, subSlots, active);
assert.equal(out.changed, true);
assert.deepEqual(out.migrationMap, { git: 'git:git', notes: 'notes:notes' });
assert.deepEqual(out.columns.left.pinned, [{ id: 'git:git', rawId: 'git', extName: 'git', icon: 'git', label: 'Git', intent: undefined }]);
assert.equal(out.columns.left.active, 'git:git');
assert.deepEqual(out.columns.left.history, ['git:git', 'notes:notes']);
// As in the shell: one changed flag spans the columns, so later columns are copied with the same content.
assert.deepEqual(out.columns.center, state.columns.center);
assert.deepEqual(out.windows, [{ id: 'notes:notes', rawId: 'notes', extName: 'notes', icon: 'note', label: 'Notes' }]);
assert.deepEqual(out.focusHistory, [{ id: 'git:git' }, null]);

// The active pin falls back to the first valid pin when its own pin is dropped.
const dropped = migrateLayoutPins({ columns: { left: { pinned: [{ id: 'gone:x', extName: 'gone' }, { id: 'git:git', rawId: 'git', extName: 'git', icon: 'git', label: 'Git' }], active: 'gone:x' } } }, subSlots, active);
assert.equal(dropped.columns.left.active, 'git:git');

// Nothing to do: unchanged.
const clean = migrateLayoutPins({ columns: { left: { pinned: [{ id: 'git:git', rawId: 'git', extName: 'git', icon: 'git', label: 'Git' }], active: 'git:git' } } }, subSlots, active);
assert.equal(clean.changed, false);
assert.deepEqual(clean.migrationMap, {});

assert.equal(pinMatchesSlot({ id: 'git' }, 'git:git'), true);

// A slot without an optional field keeps the pin's value and settles: a second pass changes nothing.
const sparse = [{ slot: 'slots:sub-navigation', id: 'git:git', rawId: 'git', extName: 'git', label: 'Git' }];
const first = migrateLayoutPins({ columns: { left: { pinned: [{ id: 'git:git', rawId: 'git', extName: 'git', icon: 'git', label: 'Git' }], active: 'git:git' } } }, sparse, active);
assert.equal(first.columns.left.pinned[0].icon, 'git');
const second = migrateLayoutPins({ columns: first.columns, windows: first.windows, focusHistory: first.focusHistory }, sparse, active);
assert.equal(second.changed, false);
""")


if __name__ == "__main__":
    unittest.main()
