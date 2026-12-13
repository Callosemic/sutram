# ADR-0037: Projection Visibility: Shown and Hidden Hooks

* **Status:** Accepted (2026-12-12)
* **Date:** 2026-12-11
* **Scope:** `sutram/js/projection_visibility.js` (new), `sutram/js/projection_engine.js`, `sutram/js/app_shell.js`, `sutram/js/index.js`, `tests/unit/test_projection_visibility.py`
* **Consumer:** insetu's seventeen `onViewActivated()` handlers move to `onProjectionShown()`; the Git tab refreshes remote branches when shown (insetu `docs/plans/2026-12-11-branch-identity.md`).

## Context

A surface could not learn that it had come on screen. insetu's surfaces defined `onViewActivated()` for this, and nothing called it. The shell already knew the answer in two private places: `_isColumnOnScreen()` (the track's window over the three columns) and `render()` (the active projection drawn in each column, and each window). A surface lives in one place at a time: moving it unpins it from its old column or closes its window, so a projection is never shown twice.

## Decision

1. **`visibleColumns(layoutState)`**, exported with `COLUMN_ORDER`, pure: the columns inside the track's window, from `capacity`, `mobileViewportIndex` and `layoutRatios`. `_isColumnOnScreen()` and the position bar use it. It reads the layout through `trackWindow()`, which the shell also draws the track from: one reading of capacity (anything but a non-zero number reads as three), viewport index (anything but a number reads as 1, then clamped) and `layoutRatios` (`normalizeLayoutRatios()`: anything but one positive number per column reads as equal thirds), so the visible set and the drawn track always agree.
2. **What is visible is what `render()` drew:** the active projection of each on-screen column (after the offline filter and the first-pin fallback), each open window that spans an on-screen column (windows move with the track, so on a phone a window over another column is off screen), and a pop-out's single projection. Render records each as id to node, and keeps the record only when it completes, so a render that throws hides nothing. Visible means drawn on screen, not unobscured: a window over a column does not hide that column's projection.
3. **Two optional hooks on the mounted surface**, named like the existing `onProjectionEvicted` and `onProjectionRekeyed`: after each update the shell compares the visible set with the last one and calls `onProjectionShown()` on surfaces that came on screen and `onProjectionHidden()` on those that left. Swiping a phone between columns counts; switching tabs counts; opening or closing a window counts.
4. **Transitions only.** Nothing fires on the shell's first render (or the first after the shell reconnects), and a first render that throws does not use that up: the first render that completes is still the first, and a surface created in that same render is not "shown": its `connectedCallback` already loads it. Pinned tabs off screen are mounted hidden, so they load in `connectedCallback` too and are "shown" when they first come on screen. A surface that was closed (already disconnected) is not told it is hidden: its `disconnectedCallback` does the cleanup. A hook that throws, or an async hook that rejects, is logged and does not stop the others.
5. **For listeners that are not surfaces:** one window event, `sutram:projection-visibility-changed`, with `{ shown, hidden, visible }` (ids), on every change after the first render; the shell's `visibleProjections` getter returns the current ids. `ProjectionVisibilityTracker` is the shell's own and is not exported from the package.

## Consequences

- Every consumer's handler that was dead starts running on each switch; consumers review theirs before upgrading.
- `onProjectionHidden()` lets a surface stop polling or pause work while off screen.
- The diff is per update, so a hook runs once per transition, not once per Layout change.
