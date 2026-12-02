# What the scripts depend on in Agileday

This document is for Agileday's developers. It lists every part of Agileday's page the
userscripts in this repository rely on, so that you can see which changes would break
them. It also describes which gaps in the time reporting UX each script fills, in case
that is useful as product input.

None of the scripts call Agileday's APIs or make any network requests. Everything below
is about the rendered page: selectors, attributes, visible texts and, in one script, React
component props.

If you change one of these parts, the scripts' shared health check shows users a yellow
"⚠ Agileday-skripti ei toimi odotetusti" ("An Agileday script is not working as
expected") notice naming the script and the missing part. That is intended. A broken
script then fails visibly instead of doing something wrong, and we update it. A heads-up
before a larger change to the time card or My hours is always welcome, but not expected.

## Summary: the most fragile dependencies

| Dependency | Used by |
|---|---|
| `data-testid` values `project-row`, `task-row` on time card rows | accordion, drag-clone, plain-task-names, merge-task-rows, lock-unplanned, demo-mode, billable-colors, repeat-task |
| Chip text `Unplanned` (any case) in a project row's first cell; button text `Add task` | lock-unplanned, repeat-task, merge-task-rows |
| `data-testid` prefix `input-` on hour inputs | accordion, drag-clone, plain-task-names, merge-task-rows |
| Task picker `[data-testid^="task-autocomplete-"]` on task rows, its `input` value being the task name; on rows of submitted entries there is no picker and the name is the text of the row's first cell | plain-task-names, merge-task-rows, billable-colors, repeat-task, unsubmitted, demo-mode |
| Task picker menu: MUI Autocomplete options `[role="option"]` in the listbox named by the `input`'s `aria-controls` | repeat-task |
| `data-testid` `total-YYYY-MM-DD` on summary row cells | sticky-totals, day-colors, accordion |
| Summary cell structure: one wrapper element whose first two children are *Reported* and *Flex*, as `h:mm` or `-` | day-colors |
| Day columns aligned by `cellIndex` across all rows of the time card table, header row included | day-colors |
| Comment button `button[aria-label="Edit description"]` in hour cells; its `svg` has an `aria-label` **with the comment text** when the cell has a comment, and none when it is empty | copy-comments, drag-clone, merge-task-rows |
| Comment dialog: a `textarea` inside a `[role="presentation"]` modal root, saved with a button labelled *Update* (or *Save*) | drag-clone, merge-task-rows, demo-mode |
| Button labels `Submit`, `Current month`, `Current year`; text `Agent`; chip text `UNSUBMITTED`; the word *freeze*/*frozen* in the freeze notice | sticky-totals, accordion, my-hours |
| My hours MUI DataGrid: `role`, `aria-level`, `data-id`, `data-field`; `aria-expanded` on the group row's expand button in the tree column; field names `__tree_data_group__`, `date`, `project`, `task`, `description`; a header title starting with *Actual* | my-hours, demo-mode |
| Time card: the hour cell component's props `hour` (`id`, `minutes`, `status`, `description`), `timeCardRowId` and `updateHours`, reached through React fiber props | unsubmitted |
| Week status chip outside the table (`Unsubmitted`, `Submitted`, `Approved`, …) next to the `Submit` button | unsubmitted, accordion |
| Time card: the task row component's props `row.row.task.billable` (five components above the `tr`), or another object with a boolean `billable` / `isBillable` in the fiber props between the row's first cell and up to six components above the `tr` | billable-colors |
| My hours: DataGrid `apiRef` and the date range picker's `onChange`/`onAccept`, reached through React fiber props | my-hours |
| Time card: notice text `Week frozen`; component props `isFrozen` (boolean) and `freezesAt`; the signed-in employee's record in a hook's state (`data` with `supervisorId`, `supervisor { id, name }`, `firstName`) | unlock-request |

The React fiber rows are the ones we know are fragile. The My hours one has DOM
fallbacks, but they are weaker; unsubmitted has none and simply stays off when the props
are missing, and billable-colors falls back to the task name. A public, stable way to do the same would help: for example URL parameters
for the date range, a persisted column layout, and entry ids and dates as `data-`
attributes on the hour cells. See [UX gaps](#ux-gaps-the-scripts-fill).

## Routes

- **Time card:** `/hours` with no `tab` or `tab=timecard`, week view (`view` / `mode`
  missing or containing `week`). Health checks run only here, except for my-hours.
- **My hours:** `/hours?tab=hoursActuals`. `agileday-my-hours` is active only here and
  removes everything it added when you leave the tab.
- Every script matches `https://*.agileday.io/*` and runs at `document-idle`, except
  unlock-request, which also matches `https://app.slack.com/*` and runs at
  `document-start` (its Agileday part waits for `DOMContentLoaded`). Apart from
  my-hours, the scripts do not check the route themselves: they act wherever their
  selectors match, and re-run on DOM mutations (debounced 100–200 ms) because Agileday is
  a single-page app.

## Per script

### agileday-sticky-totals

Keeps the summary row (*Reported hours*, *Flex time*, *Total flex time*) pinned above
the Submit bar.

- Summary row: `tr:has(> td[data-testid^="total-"])`.
- Submit bar: the first `button` whose trimmed text is exactly `Submit`, then its
  nearest ancestor with computed `position: sticky` or `fixed`. The bar's height is
  followed with a `ResizeObserver`.
- Visual only: makes the row's cells `position: sticky`. No clicks, no value changes.
- Health checks: the summary row exists; the Submit bar is found.

### agileday-copy-comments

Right-click on a filled comment icon copies the comment to the clipboard.

- Filled comment: `button[aria-label="Edit description"] svg[aria-label]` in the clicked
  cell. **The text is read from the icon's `aria-label`**; an empty comment's icon has no
  `aria-label`. This is what makes it work in locked
  previous-month cells too, where the popover cannot be opened.
- Hit test by coordinates (icon rectangle + 6 px), because in locked cells a disabled
  overlay on top of the icon receives the event.
- Capture-phase `contextmenu` listener; the default menu is suppressed only over a filled
  icon. Copies with `GM_setClipboard`.
- Health check: among filled cells, at least one has a `button[aria-label="Edit description"] svg`.

### agileday-day-colors

Highlights today, colours *Reported* / *Flex* by how full the day is, dims future days.

- Day columns: `td[data-testid^="total-"]`, date parsed from the `YYYY-MM-DD` suffix.
  The column is the cell's `cellIndex`, assumed to line up in every row of the table,
  header (`th`) included.
- Values: `td.firstElementChild.children[0]` (Reported) and `[1]` (Flex), parsed as
  `[+-]h:mm`; a lone `-` means no target (weekends, days off). The day's target is
  *Reported − Flex*.
- Visual only: adds classes and a CSS custom property to the day column's cells, and
  inline colour on the two values. Re-runs every minute so that "today" moves at midnight.
- Health checks: a `total-YYYY-MM-DD` cell exists; the first one has at least two
  children.

### agileday-drag-clone

Alt + drag a filled cell onto another day of the same task copies hours and comment;
Alt + × clears a cell. **This is the script that changes data**, always through
Agileday's own UI.

- Rows and inputs: `tr[data-testid="task-row"]`, `input[data-testid^="input-"]`.
  Locked cells: `input.disabled` / `input.readOnly`.
- Comment source: `button[aria-label="Edit description"] svg[aria-label]`, the `aria-label`.
- Writing hours: `focus()`, the native `HTMLInputElement` `value` setter, bubbling
  `input` and `change` events, `blur()`. The value is copied verbatim.
- Writing the comment:
  1. Wait (up to 3 s) for the cell's enabled `button[aria-label="Edit description"]`
     (it appears once the cell has hours) and click it.
  2. Wait for `[role="presentation"] textarea:not([aria-hidden])`, set the text the same
     way.
  3. In that modal root, wait for the button whose text is *Update* / *Save* (falling
     back to the last `button`) to be enabled, click it, wait for the `textarea` to leave
     the DOM.
- Captures `pointerdown` / `pointermove` / `pointerup` (and `click` while Alt is held)
  so Agileday does not focus the field or open the comment during a drag.
- Health check: task rows with hour inputs exist. At runtime it reports a problem if the
  comment button, the comment dialog or its save button cannot be found.

### agileday-accordion

Collapsible project groups, collapsible Submit/Agent bars, dismissible freeze notice.

- Project rows `tr[data-testid="project-row"]`, task rows `tr[data-testid="task-row"]`.
  **Task rows are assumed to follow their project row directly as sibling `tr`s.**
  Project name: `cells[0].firstElementChild.textContent`.
- Whether a project has hours: `input[data-testid^="input-"]` values.
- Week identity: the `data-testid` of the first `td[data-testid^="total-"]`.
- Clicks on `button, input, a, [role="button"], .MuiPopover-root` inside a project row
  are left to Agileday.
- Submit bar: first `button` matching `/submit/i` outside the table (fallback: first
  `.MuiChip-root`), then the nearest `sticky`/`fixed` ancestor. Status: a `.MuiChip-root`
  in the bar with text matching `/unsubmitted/i`.
- Agent bar: a leaf element with text exactly `Agent` within 120 px of the viewport
  bottom, then its widest ancestor (≥ 50 % of the viewport width, < 100 px tall).
- Freeze notice: a text node matching `/\b(freeze|frozen)\b/i`, then the first ancestor
  wider than 300 px with a top border or a background.
- Hides rows and bars with CSS; no clicks into Agileday, no value changes.
- Health checks: project rows and task rows exist (when the week has inputs); the Submit
  bar is found.

### agileday-plain-task-names

Shows the task name as plain text on task rows that have hours this week.

- Task rows `tr[data-testid="task-row"]`, hour inputs `input[data-testid^="input-"]`
  (a row has hours when any of them has a value).
- Task picker `[data-testid^="task-autocomplete-"]`; the name is its `input`'s value.
  The picker's parent element gets `data-pj-task-text="<name>"`; CSS hides the picker and
  draws the name with `::before`, so no nodes are added to React's tree.
- The next sibling `svg` of that parent (the *Comment required* icon) is dimmed and
  placed right after the name.
- A picker that has focus is left alone, so choosing a task is not interrupted.
- Rows of submitted entries have no picker: Agileday already shows the name as text.
- Health check: when the table has hour inputs and a task row has a picker, it has an
  `input`.

### agileday-merge-task-rows

Shows the task rows of the same task within a project as one row, and a day's several
entries in a dialog. **Changes data**, always through Agileday's own UI.

- Rows in document order: `tr[data-testid="project-row"]` starts a project,
  `tr[data-testid="task-row"]` rows below it are grouped by the task name: the value of
  `[data-testid^="task-autocomplete-"] input`, or on rows without a picker (submitted
  entries) the text of the first cell (`data-pj-task-orig` from demo-mode wins). Rows
  with at least one non-empty `input[data-testid^="input-"]` are merged; empty rows of
  a task that has hours are hidden too and serve as free slots for new entries. A row
  containing the focused element is never hidden.
- Day columns are matched by `cellIndex` across the group's rows. The date shown in the
  dialog is the `YYYY-MM-DD` suffix of the hours input's `data-testid` (the input's
  `aria-label`, `Hours: <task>, <customer> / <project>, …, Tuesday, 1 December 2026`,
  is not used).
- Opening: a capture-phase `pointerdown` on an hour cell of a named task row opens the
  dialog (`click` is not fired for disabled inputs), and the following `click` is
  stopped. Only trusted events with the primary button and without Alt are taken;
  the script's own clicks while saving pass through.
- New row: the project row's `button` whose text contains `add task` (not one with
  `pj-unplanned-addtask`) is clicked; the new row is the task row that was not there
  before, has a picker `input` and no hours (waited up to 4 s). The task is selected as
  in repeat-task: native `value` setter + `input` event, then a click on the matching
  `[role="option"]` in the listbox named by `aria-controls`. While saving, `body` has
  the class `pj-merge-saving`, which repeat-task respects.
- Hours are parsed as `h:mm` or a decimal (`1,5` / `1.5`).
- Comments are read from `button[aria-label="Edit description"] svg[aria-label]`.
- The merged row's total cell is recognised by its text `h:mm h`; the cell(s) between
  the last day and the total containing a `button` are treated as the delete action.
- Rows other than the first get `data-pj-merge-hidden` (hidden with CSS). The overlay
  over a cell is a `.pj-merge-cell` element appended to the `td`, sized from the cell's
  `.MuiInputBase-root`.
- Writing: hours as in drag-clone (`focus()`, native value setter, `input`/`change`,
  `blur()`); a comment via the cell's comment button and the comment dialog, the same
  way as drag-clone. While saving, the hidden rows are shown so that the comment dialog
  has a visible anchor.
- Health check: some task row has a name (picker or text). At runtime it reports a
  problem if the comment button, the dialog or its save button, the *Add task* button,
  the new row or the task option cannot be found.

### agileday-lock-unplanned

Locks the time card rows of projects that have no allocation.

- Project rows `tr[data-testid="project-row"]`: a project is locked when a leaf element
  in its first cell has the text `unplanned` (case-insensitive; the capitals come from
  CSS). The chip is that element's closest `.MuiChip-root`.
- The following `tr[data-testid="task-row"]` rows up to the next project row are the
  project's tasks. Their `input[data-testid^="input-"]` get `readOnly = true` and
  `data-pj-unplanned-lock`; inputs Agileday itself made read-only are left alone. The
  lock is re-applied on `focusin` in case a re-render resets it.
- The project row's `button` with the text `Add task` gets a class; its clicks are
  stopped in the capture phase.
- When the chip disappears, the script restores the inputs it locked.
- Health check: project rows exist.

### agileday-unlock-request

Adds an unlock request button to the frozen-week notice and fills the request into
Slack's message field in the browser. Changes no Agileday data; sends nothing itself.

- Placement: a leaf `p` / `h6` / `span` with the exact text `Week frozen`; the notice is
  its nearest ancestor (up to four levels) that contains an `svg` (the lock icon). The
  button is appended there and removed when the text disappears.
- Frozen state: a component's props with a boolean `isFrozen` and `freezesAt`, found by
  walking the React fiber tree from the time card table (health check only; results are
  cached for a few seconds).
- Supervisor: the signed-in employee's record in a hook's `memoizedState.data` with
  `supervisorId`, `supervisor` (`id`, `name`) and `firstName`. The Slack address is stored
  per `supervisorId`.
- Week: the `week` URL parameter (`YYYY-MM-DD`), or the earliest date of the hour inputs'
  `data-testid`; the link in the message is `/hours?month=<first day of the month>&week=<Monday>`.
- Slack: accepts `https://app.slack.com/client/T…/<conversation>`. The browser option
  opens it with `#pj-unlock-msg=<message>`; on `app.slack.com` the script reads and
  removes the fragment at `document-start` (and on `hashchange`), waits up to 30 s for
  `[data-qa="message_input"] [contenteditable="true"]` (or `.ql-editor`) while the path
  contains the requested conversation id, and writes the text with a synthetic `paste`
  event, falling back to `document.execCommand('insertText')`. The app option opens
  `slack://channel?team=T…&id=<conversation>`.
- Health checks: the frozen-state props exist on the time card, the *Week frozen* notice
  is found on a frozen week, and the employee record with a supervisor field exists.

### agileday-unsubmitted

Shows what has changed on an UNSUBMITTED week since it was last submitted, and reverts
changes. **Changes data** when reverting, always through Agileday's own UI.

- Entry data: from each hour input, walks up the React fiber (`__reactFiber$…`) to the
  component whose props contain `hour` and `updateHours`, and reads `hour.id`,
  `hour.minutes`, `hour.description` and `timeCardRowId`. Empty cells carry a
  placeholder `hour` with `minutes` 0 and status `NEW`; only entries with minutes are
  used. An entry's own `status` (`SUBMITTED`) only means it is saved, so it is not used.
- The date of a cell is the `YYYY-MM-DD` suffix of the input's `data-testid`; the week is
  identified by its earliest date. The day label is formatted from that date.
- Week status: a `.MuiChip-root` outside the table whose text is `Unsubmitted`,
  `Submitted`, `Approved`, etc. A snapshot is saved when the same week has shown a
  non-unsubmitted status for over 1.5 s, and when a `Submit` button outside the table is
  clicked (capture phase, before Agileday handles it).
- Customer and project names come from the project row (same structure as demo-mode),
  the task name from the task picker's `input`, or the first cell's text on rows
  without a picker.
- Reverting: hours as in drag-clone, comments through the cell's
  `button[aria-label="Edit description"]` and the comment dialog. A deleted entry is
  written to the empty cell of the same `timeCardRowId` (or, for older snapshots, the
  same customer, project and task names) on the same date.
- Health check: entries with hours have `hour.id` and `hour.minutes` in the props.

### agileday-billable-colors

Marks billable and non-billable task rows on the time card.

- Task rows `tr[data-testid="task-row"]`; the task name is the value of the
  `[data-testid^="task-autocomplete-"] input`, or the first cell's text on rows without a
  picker. Rows without a name are skipped.
- Billable setting: from the task picker's `input` (or the first element in the first
  cell), walks up the React fiber (`__reactFiber$…`) through the task row's `tr` and at
  most six components above it. In each props object it first checks
  `row.row.task` / `row.task` (the row component, five levels above the `tr`), then
  takes the first props object (or a plain object up to two levels inside the props,
  arrays skipped) with a boolean `billable` or `isBillable`. It stops there because the
  table's props contain every row.
- Fallback: a task name matching `non-billable`, `nonbillable` or `non billable`
  (case-insensitive) is non-billable; a matching name also wins over a billable flag.
- Sets `data-pj-billable` (`yes` / `no`) and `data-pj-billable-src` (`agileday` /
  `name`) on the `tr`. The edge and tint are inset `box-shadow`s on the cells, so they do
  not conflict with day-colors' column backgrounds; the sign is an inline SVG on the
  first cell's `::after`.
- `pjBillableDebug()` in the console lists the prop keys (no values) of the first task
  row's fiber chain.
- Health check: at least one task row with a selected task has the billable setting in
  its props.

### agileday-repeat-task

Gives a row added with *Add task* the same task as the row above it. **Changes data**,
through Agileday's own task picker.

- A capture-phase `click` listener on `document` reacts to a `button` inside
  `tr[data-testid="project-row"]` whose text contains `add task` (case-insensitive).
  A button with the class `pj-unplanned-addtask` (lock-unplanned) is ignored, and so is
  any click while `body` has the class `pj-merge-saving` (merge-task-rows adds the row
  and selects the task itself).
- The project's rows are the following `tr[data-testid="task-row"]` siblings up to the
  next project row. The new row is the one that was not there before the click, has a
  task picker `[data-testid^="task-autocomplete-"] input` and has no hours in its
  `input[data-testid^="input-"]` fields. It is waited for up to 3 s.
- The task name is the picker `input`'s value on the nearest row above with a task
  (fallback: the project's last named row).
- Selection: native `value` setter + `input` event on the picker, then a click on the
  `[role="option"]` whose text equals the name (or the only one containing it) in the
  listbox named by `aria-controls` (fallback: any `[role="listbox"]`). With no match:
  `Escape` and `blur`, which restores Agileday's own choice.
- Health check: task rows have a task picker `input` (when the table has inputs).

### agileday-my-hours

Quick ranges, expand/collapse all, custom grouping with sorting and filters, persistent
column widths, column hiding and order, on the My hours tab.

- **Placement:** buttons found by exact text `Current month` (quick ranges go before it)
  and `Current year` (the other buttons go after it). The new buttons copy the anchor's
  `className` to look like MUI buttons.
- **Grid:** `.MuiDataGrid-root`, `.MuiDataGrid-virtualScroller`. A group row is a
  `.MuiDataGrid-row[role="row"]` (level in `aria-level`) whose tree cell has the expand
  toggle `[data-field="__tree_data_group__"] button[aria-expanded]` (labelled *Expand
  row* / *Collapse row*); leaf rows have no such button. Older Agileday versions put
  `aria-expanded` on the row itself, which is still accepted. Row id `data-id`. Cells
  `[role="gridcell"][data-field]`.
- **Zero rows:** a row whose hours cell is `0:00` counts as a zero-hour allocation row;
  the texts (*No reported hours* …) are not used because they depend on the language.
- **Headers:** `[role="columnheader"][data-field]`, title
  `.MuiDataGrid-columnHeaderTitle`, resize handle
  `.MuiDataGrid-columnSeparator--resizable`. The hours column is the one whose title
  starts with *Actual*. Field names used: `__tree_data_group__`, `date`, `project`, `task`.
- **Formats:** hours `-?h:mm`; grid dates must be parseable by `Date.parse()`; the range
  field is `DD/MM/YYYY – DD/MM/YYYY` (separators copied from what the field shows).
- **React internals:**
  - DataGrid API: walks `__reactFiber$…` up from `.MuiDataGrid-root` looking for
    `apiRef` / `privateApiRef` / `value` whose `.current` has `setColumnWidth`,
    `setColumnVisibility` and `getColumn` (plus `getAllColumns`, `setColumnIndex` for
    order). Fallback: CSS on `[data-field="…"]` (`display`, width, flex `order`).
  - Date range: from the range input's fiber, up to 80 levels, a props object with a
    two-item `value` array and `onChange` (optional `onAccept`), and the
    LocalizationProvider adapter's `utils.date`. Quick ranges call
    `onChange(value, { validationError: [null, null] })` and `onAccept(value)`.
    Fallback: select the field and dispatch a synthetic `paste`.
- **Interaction:**
  - Expand/collapse all clicks Agileday's own group toggles, scrolling the virtual
    scroller because only visible rows are rendered.
  - Custom grouping moves the grid off-screen (still in the DOM), expands all groups,
    reads every leaf row, and renders its own table in front of it. It re-reads when the
    top-level rows change.
  - Column resizing: the script listens to pointer events on the separators and applies
    widths with `setColumnWidth`. For the tree column it handles resizing itself,
    because Agileday resets that column's width.
- **Storage:** `localStorage['pj-myhours-cols']` (widths, hidden columns, order,
  grouping, sort).
- **Health checks** (My hours only): `Current year` and `Current month` buttons, the
  date range input, column headers, group rows.

### agileday-demo-mode

Replaces names with placeholders for screen recordings (Ctrl+Alt+D or `#pj-demo`).

- My hours grid cells `[role="gridcell"][data-field]` with `data-field` `project`,
  `task`, `description` and `__tree_data_group__`. A tree cell counts only on a group
  row (expand button `button[aria-expanded]` in the cell, or `aria-expanded` on the row
  in older Agileday versions), and the row's `aria-level` decides the kind: `1` person, `2` *Customer · Project* (split on
  `' · '`), `3` task.
- Time card project rows `tr[data-testid="project-row"]`: in the first cell's first
  element, the first child of its first child is the customer name, and the
  `p > button` of its second child is the project name (the following ` · Other` text
  is kept).
- Task names drawn by plain-task-names: reads `data-pj-task-text`, writes the
  replacement to `data-pj-demo-text`, which CSS shows instead in demo mode.
- Task names Agileday shows as text (rows of submitted entries: a `task-row` whose first
  cell has no task picker): the real name is stored in `data-pj-task-orig` on the cell,
  and the text node is replaced. Other scripts read `data-pj-task-orig` so that rows of
  the same task still match in demo mode.
- Comment fields `[role="presentation"] textarea:not([aria-hidden])` (Agileday's
  comment dialog) and `.pj-merge-dialog textarea`: the DOM `value` is replaced without
  firing events, so React keeps the real value. If a re-render restores the real value,
  it is replaced again.
- Hides `.MuiAvatar-root img`.
- Rewrites text node contents in place from a `MutationObserver` callback, which runs
  before paint. Outside the grid, only values already seen in the grid are replaced.
- No health checks.

### agileday-feedback

A *Palaute* tab that opens a pre-filled GitHub issue. Reads no Agileday data.

- Page name from `location.pathname` (the `/xx-XX` locale prefix removed) and the `tab`
  query parameter; the host is never used.
- Health notices: the text of `#pj-health li`; for runtime errors (`virhe kohdassa
  <place>: <message>`) only the place is kept.
- Installed scripts: `window.pjScripts` (`{ name: version }`), filled by
  `lib/pj-health.js` from each script's `GM_info.script.version`, and by demo-mode and
  feedback themselves.
- Opens `https://github.com/alfameCom/agileday-tampermonkey-scripts/issues/new` with
  `title` and `body` query parameters in a new tab (a navigation, not a network request
  from the page).
- Adds `#pj-feedback-tab` and `#pj-feedback`; no storage.

## Storage keys

All keys start with `pj-`.

| Key | Storage | Script |
|---|---|---|
| `pj-myhours-cols` | localStorage | my-hours |
| `pj-demo-map-v2` | localStorage | demo-mode (removes the older `pj-demo-map`) |
| `pj-unsub-snapshots` | localStorage | unsubmitted |
| `pj-unlock-slack` | localStorage | unlock-request (Slack conversation address per supervisor id) |
| `pj-demo` | sessionStorage | demo-mode |
| `pj-health-dismissed` | sessionStorage | `lib/pj-health.js` |

The scripts also add elements, classes and `data-*` attributes to the page, all
prefixed `pj-` (for example `#pj-health`, `.pj-sticky-totals`, `data-pj-acc`), and set
`data-pj-demo` / `data-pj-dates` on `<html>`.

## UX gaps the scripts fill

What users were missing:

- **Copying entries across days** (drag-clone). Repeating the same hours and comment on
  several days means typing them again, and opening the comment dialog each time. A
  copy/fill gesture, or a "copy to…" action on a cell, would cover this.
- **Long time cards** (accordion). With many projects the week view gets long, and
  projects without hours this week take as much space as active ones. The sticky
  Submit and Agent bars and the freeze notice permanently cover part of the screen even
  after the week is submitted.
- **Losing sight of the totals** (sticky-totals). The *Reported hours* row scrolls away
  while you enter hours further up.
- **Seeing today and gaps at a glance** (day-colors). The time card does not mark today,
  and under-reported past days do not stand out.
- **Reading and reusing comments** (copy-comments). There is no quick way to read or
  copy a comment, and in locked previous-month cells the comment cannot be opened at all.
- **My hours** (my-hours):
  - no presets for today, the last work day or the current week;
  - groups can only be opened one at a time;
  - there is one fixed grouping (employee → customer · project → task); a flat or per-day
    view is what you need to check a week against a calendar;
  - no sorting or filtering within groups;
  - column widths and layout are not remembered between visits.
- **Several entries for one task on one day** (merge-task-rows). Each extra entry needs
  another row of the same task, so the time card grows and the day's entries are split
  across rows. One row per task with the day's entries listed in the cell's dialog
  would be easier to read and edit.
- **Hours on unallocated projects** (lock-unplanned). Admin rights allow entering hours
  on a project marked UNPLANNED, which then ends up in billing. An option to block time
  entry on projects without an allocation, for admins too, would make this unnecessary.
- **Knowing what Submit sends** (unsubmitted). An UNSUBMITTED week gives no hint of
  what changed since the last submit, and a deleted entry leaves no trace at all. A
  per-week change log (or marking changed entries) and a way to undo changes before
  resubmitting would cover this.
- **Billable and non-billable tasks look the same** (billable-colors). The time card
  does not show whether a task is billable, so tasks that differ only by a
  "- nonbillable" suffix are easy to mix up. Marking non-billable tasks in the task
  column, or showing the billable status in the task picker, would cover this.
- **A busy task column** (plain-task-names). Every task row keeps an editable task
  dropdown even after hours have been entered, which makes the table hard to read; once
  a row has hours the task rarely changes.
- **Recording the UI safely** (demo-mode). There is no demo or privacy mode for
  screenshots, recordings and support tickets.

## Checking that the scripts still work

Open the time card or My hours with `#pj-health-test` at the end of the URL and reload.
Every installed script that uses the health check adds a test line to the notice. Then
remove the hash: if no notice appears within about 10 seconds, the checks pass.
