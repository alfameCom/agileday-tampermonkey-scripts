# Agileday userscripts

[Tampermonkey](https://www.tampermonkey.net/) userscripts that improve time reporting in
[Agileday](https://agileday.io) (`https://<organisation>.agileday.io`).

- The scripts only change the page in your own browser. They work through Agileday's
  own user interface: they read what is on the page and, where a feature needs it,
  type into fields, click buttons and set the date range the same way you would.
- They make **no network requests** and send no data anywhere. Settings are kept in
  your browser's `localStorage` / `sessionStorage`.
- Each script is independent. Install only the ones you want.

These are unofficial scripts maintained by Alfame.
They are not part of Agileday, and Agileday support does not cover them. If a script
misbehaves, disable it in Tampermonkey and Agileday is back to normal.

> **Language note.** The few texts the scripts add to the page (button labels,
> tooltips, notices) and the code comments are in Finnish. This README gives the
> English meaning of every label you will see.

## Contents

- [Installation](#installation)
- [Scripts](#scripts)
- [Features](#features)
  - Time card: [sticky-totals](#agileday-sticky-totals) ·
    [copy-comments](#agileday-copy-comments) · [day-colors](#agileday-day-colors) ·
    [drag-clone](#agileday-drag-clone) · [accordion](#agileday-accordion) ·
    [plain-task-names](#agileday-plain-task-names) ·
    [merge-task-rows](#agileday-merge-task-rows) ·
    [lock-unplanned](#agileday-lock-unplanned) ·
    [unlock-request](#agileday-unlock-request) ·
    [unsubmitted](#agileday-unsubmitted) ·
    [billable-colors](#agileday-billable-colors) ·
    [repeat-task](#agileday-repeat-task)
  - My hours: [my-hours](#agileday-my-hours)
  - Anywhere: [demo-mode](#agileday-demo-mode) · [feedback](#agileday-feedback)
- [When something stops working](#when-something-stops-working)
- [Updates](#updates)
- [License](#license)
- [Documentation](#documentation)

## Installation

1. Install the [Tampermonkey](https://www.tampermonkey.net/) browser extension.
   - In Chrome and other Chromium browsers, also turn on **Allow User Scripts** in the
     extension's details (`chrome://extensions` → Tampermonkey → Details). On older
     Chrome versions, turn on **Developer mode** on `chrome://extensions` instead.
     Without this the scripts never start.
2. Click the **install** link of a script in the table below. Tampermonkey opens an
   installation page; confirm with **Install**.
3. Reload Agileday.

## Scripts

| Script | What it does | Install |
|---|---|---|
| `agileday-sticky-totals` | Keeps the *Reported hours* summary row visible above the Submit bar while you scroll. | [install](https://raw.githubusercontent.com/alfameCom/agileday-tampermonkey-scripts/main/agileday-sticky-totals.user.js) |
| `agileday-copy-comments` | Right-click a comment bubble to copy the comment to the clipboard. | [install](https://raw.githubusercontent.com/alfameCom/agileday-tampermonkey-scripts/main/agileday-copy-comments.user.js) |
| `agileday-day-colors` | Highlights today, colours hours and flex by how full the day is, dims future days. | [install](https://raw.githubusercontent.com/alfameCom/agileday-tampermonkey-scripts/main/agileday-day-colors.user.js) |
| `agileday-drag-clone` | Alt-drag a time entry (with its comment) to another day of the same task; Alt shows a × that clears a cell. | [install](https://raw.githubusercontent.com/alfameCom/agileday-tampermonkey-scripts/main/agileday-drag-clone.user.js) |
| `agileday-accordion` | Collapsible project groups (projects without hours start closed), collapsible Submit/Agent bars, dismissible freeze notice. | [install](https://raw.githubusercontent.com/alfameCom/agileday-tampermonkey-scripts/main/agileday-accordion.user.js) |
| `agileday-plain-task-names` | Task rows with hours this week show the task name as plain text instead of a dropdown. | [install](https://raw.githubusercontent.com/alfameCom/agileday-tampermonkey-scripts/main/agileday-plain-task-names.user.js) |
| `agileday-merge-task-rows` | Shows the rows of the same task as one row; clicking a day opens its entries in a dialog, where a new entry gets its own row with the same task automatically. | [install](https://raw.githubusercontent.com/alfameCom/agileday-tampermonkey-scripts/main/agileday-merge-task-rows.user.js) |
| `agileday-lock-unplanned` | Locks projects without an allocation (*UNPLANNED*): no hours can be entered and no tasks added. | [install](https://raw.githubusercontent.com/alfameCom/agileday-tampermonkey-scripts/main/agileday-lock-unplanned.user.js) |
| `agileday-unlock-request` | On a frozen week, a button that opens a Slack direct message to your supervisor (from Agileday) with a ready unlock request; you review and send it. | [install](https://raw.githubusercontent.com/alfameCom/agileday-tampermonkey-scripts/main/agileday-unlock-request.user.js) |
| `agileday-unsubmitted` | On an *UNSUBMITTED* week, shows what has changed since the last submit (new, changed, deleted entries) and reverts changes; otherwise shows what Submit will send. | [install](https://raw.githubusercontent.com/alfameCom/agileday-tampermonkey-scripts/main/agileday-unsubmitted.user.js) |
| `agileday-billable-colors` | Marks non-billable tasks (orange edge and tint, a "no €" sign) and billable tasks (teal edge) so they are not mixed up. | [install](https://raw.githubusercontent.com/alfameCom/agileday-tampermonkey-scripts/main/agileday-billable-colors.user.js) |
| `agileday-repeat-task` | A row added with *Add task* gets the same task as the row above it, instead of whatever task Agileday picks. | [install](https://raw.githubusercontent.com/alfameCom/agileday-tampermonkey-scripts/main/agileday-repeat-task.user.js) |
| `agileday-my-hours` | *My hours* tab: quick date ranges, expand/collapse all, custom grouping with sorting and filters, hidden zero-hour allocation rows, persistent column widths, column hiding and ordering. | [install](https://raw.githubusercontent.com/alfameCom/agileday-tampermonkey-scripts/main/agileday-my-hours.user.js) |
| `agileday-demo-mode` | Replaces names, customers, projects, tasks and descriptions with generic ones for screen recordings (Ctrl+Alt+D). | [install](https://raw.githubusercontent.com/alfameCom/agileday-tampermonkey-scripts/main/agileday-demo-mode.user.js) |
| `agileday-feedback` | A *Palaute* ("Feedback") tab on the right edge that opens a new GitHub issue in this repository, filled in with the installed scripts and versions, health notices and browser. | [install](https://raw.githubusercontent.com/alfameCom/agileday-tampermonkey-scripts/main/agileday-feedback.user.js) |

All scripts except `agileday-demo-mode` load the shared helper
[`lib/pj-health.js`](lib/pj-health.js), which warns you when Agileday's page has changed
so that a script no longer works. See [When something stops working](#when-something-stops-working).

## Features

### agileday-sticky-totals

![Reported hours row, colour-coded](img/time-card-sticky-totals.png)

- On the time card (`/hours`), the bottom row of the table (**Reported hours**,
  **Flex time**, **Total flex time**) stays visible while you scroll, just like the
  Submit bar below it.
- The row sits right above the Submit bar. The bar's height is measured from the page
  and followed if the bar changes size.
- Works across week and month changes without reloading the page.

### agileday-copy-comments

![Right-clicking a comment bubble](img/time-card-copy-comments.png)

- Right-click the filled comment bubble of a time cell to copy the comment to the
  clipboard. A toast at the top of the screen shows the copied text
  (*Kopioitu leikepöydälle* = "Copied to clipboard").
- Also works in the previous month's cells, which cannot otherwise be clicked.
- Empty bubbles and the rest of the cell behave normally, so the browser's context
  menu and pasting into the hours field still work.

### agileday-day-colors

![Past days coloured by how full they are, today in blue](img/time-card-day-colors.png)

On the time card (`/hours`):

- **Today:** the whole column gets a light blue tint, and the day header is blue and bold.
- **Today's Reported hours** is coloured on a red-to-green scale by how much of the
  day's target is reported: `-` is red, a full day (7:30) is green.
  **Flex time:** negative is red (balance goes down), positive green, 0:00 default.
- **Past weekdays:** the whole column gets the same scale as a faint background. A full
  day is light green, a short one yellowish or reddish. Text is not coloured.
- The day's target is calculated as *Reported − Flex*, so shortened days are handled
  correctly. Weekends and other days whose Flex time is `-` are not coloured.
- **Future days** are dimmed and striped, and their values are not coloured. You can
  still type in them: a cell returns to normal under the mouse and while you type.
- Day columns are found from the summary row's `data-testid="total-YYYY-MM-DD"` cells,
  so this also works after changing the week. The highlight moves to the next day even
  if the page stays open overnight.

### agileday-drag-clone

![Dragging a time entry to another cell](img/time-card-drag-clone.png)

- Hold **Alt** and drag a filled time cell to another cell of the **same task**. The
  hours are copied, and so is the comment, if the source has one.
- While Alt is held, the cells that can be copied (filled cells) get a dashed blue
  outline and tint, and the cursor over them is a grab hand. While dragging, the cursor
  is a copy cursor.
- While dragging, the source cell has a dashed blue outline, the target a green frame,
  and the value being copied follows the pointer. **Esc** cancels.
- The target's old hours are replaced. If the source has no comment, the target keeps
  its own comment.
- The comment is written through Agileday's own comment dialog: the script first enters
  the hours (a comment can only be added after them), then opens the bubble, fills in
  the text and presses the save button.
- While Alt is held, filled cells show a red **×** in the top-right corner
  (*Tyhjennä solu* = "Clear cell"). One click clears the cell's hours. A toast shows the
  removed value and comment (*Tyhjennetty …* = "Cleared …") so that an accidental clear
  can be typed back.
- Locked cells (e.g. the previous month) cannot be drag targets, but they can be sources.

### agileday-accordion

![Project group arrow](img/time-card-accordion-project.png)

**Project groups.** Clicking a project's header row opens or closes its task rows. An
arrow in the header row's top-left corner shows the state.

- Projects without hours in the week start closed.
- A project or task you add (*Add project*, *Add task*) opens automatically.
- Your choice is kept until the page is reloaded. Each week has its own state.
- Buttons in the header row, such as *Add task*, work normally.

![Footer bar arrow](img/time-card-accordion-footer.png)

**Footer bars.** The Submit bar (week comment and Submit) and the Agent bar below it
form one accordion. When the week has no **UNSUBMITTED** status, both shrink to a thin
strip with the same arrow and the label *Viikon kommentti, Submit ja Agent*
("Week comment, Submit and Agent"). Clicking the strip opens the bars; the label hides
while they are open.

- The arrow opens and closes the bars.
- When UNSUBMITTED appears, the bars open by themselves.
- On other Agileday pages the Agent bar is shown normally.

![Freeze notice close button](img/time-card-accordion-freeze-notice.png)

**Freeze notice.** The "This week will freeze…" notice gets a **×** on its right edge
that hides it. Hiding is temporary: reloading the page brings the notice back.

### agileday-plain-task-names

![Task names as plain text, with the comment-required bubble right after the name](img/time-card-plain-task-names.png)

- On the time card, a task row that has hours this week shows the task name as plain
  text instead of the task dropdown. Long names wrap instead of being cut off.
- The task's *comment required* bubble sits right after the name, dimmed. It returns to
  full colour under the mouse.
- Rows without hours (for example one you just added with **Add task**) keep the
  dropdown, so you can still pick or change the task. To change the task of a row that
  has hours, clear its hours first.
- Only the view changes; no data is modified.

### agileday-merge-task-rows

![Two rows of the same task shown as one; the day with two entries shows their sum and a count](img/time-card-merge-task-rows.png)

- In Agileday, a second entry for the same task on the same day needs a row of its own.
  This script shows the rows of the same task within a project as **one row**, once all
  of them have hours this week.
- A day with several entries shows their **sum** and a purple **count**. Hovering shows
  the entries one by one.

![The day's entries as separate items, each with hours and a comment](img/time-card-merge-task-rows-dialog.png)

- **Clicking an hour cell of a task row opens a dialog** with that day's entries, also
  for a day with one entry or none (an empty day opens with a new entry ready). The
  entries are separate items: edit the hours and comment, **×** removes an entry
  (*Poista kirjaus* = "Remove entry"), and **+ Lisää kirjaus** ("Add entry") adds one.
  **Tallenna** ("Save", Enter in an hours field, or Cmd/Ctrl+Enter) writes the changes
  into Agileday's own fields and comment dialog one at a time; **Peruuta** ("Cancel") or
  **Esc** discards them. *Yhteensä* = "Total".
- **Alt+click** goes straight to Agileday's own field, and moving between cells with the
  keyboard (Tab) works as before. Cells of submitted entries open the dialog too, with
  the entries read-only.
- A new entry goes into a free cell of one of the task's rows. If every row already has
  an entry on that day, saving adds a new row with the project's **Add task**, selects
  the same task on it and writes the entry there; you never need to pick the task
  yourself. In a project locked by `agileday-lock-unplanned`, no row can be added.
- When a task has hours, its rows without hours are hidden (for example the row left
  over after removing an entry). The dialog uses them first for new entries.
- The row's weekly total is the sum of all merged rows. The merged row's trash icon is
  hidden, because it would only delete one of the rows.
- Locked entries (e.g. the previous month) are shown in the dialog but cannot be
  changed.
- `agileday-drag-clone` copies only the main row's entry of a merged cell.

### agileday-lock-unplanned

![Two UNPLANNED projects locked: striped read-only cells, dimmed Add task, red chip](img/time-card-lock-unplanned.png)

- With Agileday admin rights you can enter hours on a project that has no allocation
  (the **UNPLANNED** chip), which messes up billing. This script locks such projects
  on the time card.
- The project's hour cells are read-only and striped, and the UNPLANNED chip turns
  red. Existing hours stay visible.
- The project's **Add task** button is dimmed and does nothing. Clicking it or a locked
  cell shows the reason in a toast (*Projektilla ei ole allokaatiota …* = "The project
  has no allocation; hours cannot be entered because they would mess up billing. Ask
  the project manager for an allocation.").
- Hours entered by mistake can still be removed with the row's trash icon, and comments
  can still be edited.
- When the project gets an allocation and the chip disappears, the lock is removed.
- `agileday-drag-clone` and `agileday-merge-task-rows` respect the lock. Agileday's own
  **Copy previous** and **Fill allocation** do not go through the script.

### agileday-unlock-request

![A frozen week with the unlock button in the notice and the request dialog open (demo mode)](img/time-card-unlock-request.png)

- On a frozen week, Agileday shows *Week frozen – Contact your team lead if you need to
  make changes*. This script adds a **Pyydä avausta Slackissä** ("Request unlock in
  Slack") button to that notice.
- The dialog shows your supervisor as set in Agileday, the week and a ready message
  (week number, dates, an optional reason and a link to the week). *Syy (valinnainen)* =
  "Reason (optional)", *Viesti* = "Message".
- **Avaa selaimessa** ("Open in browser") opens the direct message with your supervisor
  in Slack in the browser (`app.slack.com`), and the same script writes the message into
  Slack's message field. **Nothing is sent automatically:** review it and press Enter.
- **Avaa sovelluksessa** ("Open in app") opens the same conversation in the Slack desktop
  app and copies the message to the clipboard; paste it with Cmd/Ctrl+V. **📋 Kopioi**
  ("Copy") in the message box copies it at any time.
- **The first time**, the dialog asks for the address of your direct message with your
  supervisor: open Slack in the browser, open the conversation and copy
  `https://app.slack.com/client/T…/D…` from the address bar. It is saved in your browser
  per supervisor, so you are asked again if your supervisor changes in Agileday.
  **Vaihda osoite** ("Change address") changes it.
- No network requests and no Slack token: the supervisor and the week's frozen state come
  from data the page has already loaded. On Slack's page, the script only takes the
  message from the end of the address (`#pj-unlock-msg=…`, removed at once) and writes it
  into the message field, and only if the requested conversation is open and the field is
  empty.
- In demo mode (`agileday-demo-mode`) the supervisor is "John Smith" and the link uses
  `<organisation>.agileday.io`, also in the copied and written message; the dialog warns
  not to send it.
- The button relies on the English notice text *Week frozen*; with Agileday in another
  language it does not appear.

### agileday-unsubmitted

![Changes since the last submit: a new and a deleted entry, marked in the cells and listed with Revert buttons](img/time-card-unsubmitted.png)

- Agileday's **UNSUBMITTED** is the status of the whole week: Submit always sends all
  of the week's entries. The page does not tell you what has changed since the week was
  last submitted.
- The script saves a snapshot of the week's entries in your browser when the week is
  submitted (its chip shows e.g. *SUBMITTED* or *APPROVED*) and when you press
  **Submit**.
- When the week is UNSUBMITTED again, a button next to the chip shows the number of
  changes (*Muutokset: 1 uutta · 1 poistettu* = "Changes: 1 new · 1 deleted").
  Changed cells get a dot: green for new, orange for changed, red for deleted (the cell
  left empty).
- Clicking the button lists the changes (*Uusi* = new, *Muutettu* = changed,
  *Poistettu* = deleted) with the day, customer · project · task, hours and comment;
  old values are shown struck through. Clicking a row scrolls to its cell.
- **Palauta** ("Revert") next to a change undoes it: a new entry is removed, a changed
  entry gets its old hours and comment back, and a deleted entry is written back to the
  same row and day (the row must still exist and the cell be empty). **Palauta kaikki**
  ("Revert all") reverts the whole week to the last submit after a confirmation.
  Reverting types into Agileday's own fields and comment dialog, like
  `agileday-drag-clone`.
- A cell that was cleared and typed again counts as one change, not as a deletion and a
  new entry.
- Without a snapshot (the week was never submitted, or it was submitted before the
  script was installed or from another browser), the button shows how many entries and
  hours Submit will send (*Submit lähettää N kirjausta* = "Submit sends N entries"),
  and the list shows them all.
- Snapshots are kept in `localStorage` (`pj-unsub-snapshots`, the 30 most recent
  weeks).

### agileday-billable-colors

![A non-billable task row with an orange edge, tint and a no-euro sign, and a billable task row with a teal edge](img/time-card-billable-colors.png)

- Billable and non-billable tasks are easy to mix up on the time card, especially when
  their names are long and differ only at the end (*Task - nonbillable*).
- A **non-billable** task row gets an orange left edge, a light orange tint and, at the
  right end of the name cell, a prohibition sign with a € in the middle.
- A **billable** task row gets a thin teal left edge only.
- The information comes from the task's own billable setting in Agileday, read from the
  page (no network requests). If it cannot be found, a task whose name contains
  *nonbillable* or *non-billable* is marked non-billable, and the sign gets a dashed
  outline.
- Rows of submitted entries, where Agileday shows the task as plain text instead of a
  dropdown, are marked too. Rows without a task are left unmarked.

### agileday-repeat-task

*Add task* adds a new row to the project, and Agileday picks some task for it. This
script switches the new row to the same task as the row above it (or the project's last
row, if the new row is at the top).

- The task is chosen from Agileday's own task menu. If the menu has no unambiguous match,
  the selection is cancelled and the health check reports it.
- Only an empty new row is filled: a row that has hours never gets its task changed.
- Does nothing in a project locked by `agileday-lock-unplanned`.

### agileday-my-hours

The **My hours** tab of Time reporting (`/hours?tab=hoursActuals`).

Screenshots in this section are taken in demo mode, so all names are placeholders.

**Quick date ranges.** Three buttons are added before the *Current month* button:

![Current week pressed: the range is set to Monday–today](img/my-hours-quick-ranges.png)

| Button | Range |
|---|---|
| Today | Today |
| Last work day | The previous weekday (on Monday: Friday). Public holidays are not taken into account. |
| Current week | From this week's Monday to today |

**Expand all / Collapse all** (*Laajenna kaikki* / *Sulje kaikki*). Opens every nested
group down to the day rows, or closes them all. The label follows whether any closed
groups are still visible.

![All groups expanded down to the day rows](img/my-hours-expand-all.png)

**Grouping** (*Ryhmittely*). Replaces Agileday's own grouping (person → project → task)
with one of:

| Option | Groups |
|---|---|
| *Päivä* (Day) | One group per day; the header shows the weekday ("to 1.10.2026") |
| *Projekti* (Project) | One group per project, entries in date order |
| *Projekti → Task* (Project → Task) | Tasks under each project |
| *Ei ryhmittelyä* (No grouping) | All entries in date order |
| *Agiledayn oletus* (Agileday default) | Agileday's original table |

![Grouping menu open; grouped by day, with entry counts and hour sums in the group headers](img/my-hours-grouping.png)

- Each group header shows the number of entries and the sum of hours under the
  *Actual hrs* column.
- Clicking a group header opens or closes it.
- The script reads the entries from Agileday's table and shows them in a table of its
  own. When the date range changes, the entries are read again.
- Clicking a column header sorts the rows within each group: ascending → descending →
  default (date). The sort order is saved.

  ![No grouping, sorted by Date, descending](img/my-hours-sort.png)
- Below the headers there is a filter field for every column. All fields must match,
  matching is case-insensitive, and group sums are calculated from the filtered rows.
  Filters are not saved.

  ![Grouping by day, Description filtered with "we"](img/my-hours-filters.png)

**Show / Hide zero rows** (*Näytä / Piilota nollarivit*). Agileday adds a 0:00 row
("No reported hours", "Allocated time without recorded hours") for every allocation that
has no hours on that day. In the custom grouping these rows are hidden by default. The
button shows how many there are, and the choice is saved. The button is not shown with
Agileday's default table.

**Columns** (*Sarakkeet*). A menu with a checkbox for every column. Unchecking hides the
column, also in the custom grouping table. The *Employee* column cannot be hidden, as it
holds the group arrows. Each row's **↑/↓** moves the column left or right, in both
Agileday's table and the custom table. *Palauta oletusjärjestys* ("Restore default
order") restores Agileday's order.

![Columns menu with Project, Task, Date and Actual hrs hidden](img/my-hours-columns.png)

**Column widths are kept.** When you resize a column by dragging its header edge, the
width is saved and kept even when Agileday redraws the table. *Palauta oletusleveydet*
("Restore default widths") in the Columns menu forgets the saved widths and reloads the
page.

Grouping, sort order, widths, hidden columns and column order are saved in
`localStorage` and apply to all tabs.

### agileday-demo-mode

Demo mode for screen recordings and screenshots, for example when reporting an issue to
Agileday support. **Ctrl+Alt+D** toggles it, or add `#pj-demo` to the end of the URL.

![Time card in demo mode](img/time-card-demo-mode.png)

- Your name → "Jane Doe" (also in the sidebar), customers → "Customer A Ltd",
  projects → "Project A – Customer portal renewal", tasks → "Task 1 – API integration",
  descriptions → generic texts
  ("Development", "Weekly meeting", …). The profile picture is hidden.
- Hours and dates are not changed.
- The same real value always gets the same replacement, also in the custom grouping of
  `agileday-my-hours` and after reloading the page.
- Values are replaced before the browser paints, so real values do not flash in a
  recording.
- Demo mode is per browser tab. Turning it off reloads the page, which brings back the
  real values.
- Values are recognised from the *My hours* table and from the time card's project
  rows (customer and project). On other pages, only values already seen there are
  replaced.
- Time card task names are replaced when they are shown as text: by
  `agileday-plain-task-names`, or by Agileday itself on rows of submitted entries. A task
  name inside the dropdown (a row without hours) stays real.
- Comments are replaced in Agileday's comment dialog and in the
  `agileday-merge-task-rows` dialog. Only the displayed text changes: an entry you do
  not edit is saved with its real comment. If you edit a comment in demo mode, what you
  see in the field is saved.

> Demo mode only masks what is **visible on the page**. Real data is still present in
> network responses (browser developer tools), in some tooltips and in input field
> values. Do not rely on it for anything beyond screen recordings.

### agileday-feedback

A vertical **Palaute** ("Feedback") tab on the right edge of every Agileday page opens a
small form for reporting a problem or an idea.

![The feedback form: type, title, description, technical details and the public-issue reminder](img/feedback.png)

- Choose the type: **Vika** ("Bug"), **Toive** ("Idea") or **Muu** ("Other"), and write a
  title and a description.
- **Liitä tekniset tiedot** ("Attach technical details", on by default) adds the page
  (for example *Time card* or *My hours*), your browser, the userscript manager and its
  version, whether demo mode is on, the installed Agileday scripts with their versions,
  and the health notices. **Näytä liitettävät tiedot** ("Show the details") shows exactly
  what will be attached.
- **Avaa GitHubissa** ("Open in GitHub") opens a new issue in this repository, already
  filled in. You review and submit it on GitHub, so you need a GitHub account.
- **The issue is public.** The form reminds you not to write customer, project or
  person names. It never attaches your organisation's address, page content or the text
  of runtime errors (which could contain names); for health notices it attaches only
  the missing element or the place of the error.
- The script versions come from `lib/pj-health.js`, which every script loads;
  `agileday-demo-mode` registers itself.
- **Esc** or **Peruuta** ("Cancel") closes the form; what you typed is kept until you send
  it or reload the page.

## When something stops working

The scripts rely on the structure of Agileday's page, which can change with any Agileday
release. To make breakage visible instead of silent, the scripts use the shared helper
[`lib/pj-health.js`](lib/pj-health.js):

- **Structure check.** On the time card, each script checks every second that the page
  elements it needs exist. If something is still missing 10 seconds after the page has
  loaded, a yellow notice appears in the top-right corner
  (*⚠ Agileday-skripti ei toimi odotetusti* = "An Agileday script is not working as
  expected"). It names the script and the missing part, for example
  `agileday-day-colors: ei löydä: päiväsarakkeet (…)` ("cannot find: day columns").
- **Runtime errors.** Exceptions in the scripts' update functions and event handlers are
  shown in the same notice (*virhe kohdassa …* = "error in …").
- The notice disappears by itself when the check passes again. **×** hides the current
  problems for this tab; new problems still appear.
- No checks run on the day view, the *My hours* tab (except `agileday-my-hours`'s own
  checks) or an empty week, to avoid false alarms.
- **Test mode:** add `#pj-health-test` to the URL and reload. Every installed script
  that uses the helper shows a test line in the notice, which confirms it is running.

The rest of Agileday keeps working normally. Please
[open an issue](https://github.com/alfameCom/agileday-tampermonkey-scripts/issues) with the
notice text, or disable the affected script in Tampermonkey until it is fixed.

## Updates

Tampermonkey checks for updates automatically, by default once a day. To update right
away, use **Dashboard → Check for userscript updates** in Tampermonkey.

## License

[MIT](LICENSE)

## Documentation

- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md): how the scripts are built, conventions,
  testing and releasing. For contributors.
- [AGENTS.md](AGENTS.md): instructions for AI coding agents working on the scripts.
- [docs/AGILEDAY-DOM.md](docs/AGILEDAY-DOM.md): every part of Agileday's page each script
  depends on. For Agileday's developers: what to keep in mind when changing these parts,
  and which UX gaps the scripts fill.
