# Spec: the VOGO CRM MVP

This spec turns `docs/intent.md` into requirements and a design that the MVP can be built and tested from. It follows the stack in `docs/TECH_STACK.md` and the brand skill in `.claude/skills/brand/SKILL.md`. Where the two disagree on the look, the brand wins.

## Concerns

Each concern has the answer this spec assumes. Change the answer here if it's wrong, and the rest of the spec follows.

1. **"Organization" or "organisation".** The intent says "Organizations", but the brand asks for plain British English. *Assumed:* everything the user reads says "Organisation" (nav, headings, labels, URLs such as `/organisations`). Code, the database and the JSON API say `organization`, which matches the intent and the libraries.
2. **Fonts and working offline.** The brand's fonts come from Google Fonts, but the app must work with no internet connection. *Assumed:* the fonts are installed as npm packages (`@fontsource/poppins`, `@fontsource/source-serif-4`, `@fontsource/agdasima`) and bundled with the app. Nothing loads from a CDN.
3. **Lime on white.** Lime is the first chart series, but a lime line on a white panel is almost invisible. *Assumed:* the revenue line chart sits on an ink panel, where lime stands out. On white panels, lime bars and shapes get a 2px ink outline.
4. **Stage-change entries.** The intent says stage changes appear in the timeline, but an activity's type is a note, call or email. *Assumed:* a stage change is its own kind of timeline entry. The app writes it, and the user can't edit it or delete it by hand. It goes when its deal is deleted.
5. **The main contact changes.** An activity logged on a deal also belongs to the deal's main contact. *Assumed:* the contact is fixed when the activity is logged. If the deal's main contact changes later, past activities stay on the old contact's timeline, and new ones go to the new contact.
6. **What the funnel shows.** The intent asks for "a sales funnel showing how much value reaches each stage". *Decided with the chosen mockup:* the funnel is six rows of horizontal bars, one per stage, showing the value now at each stage, its number of deals and, for open stages, its expected revenue. It needs no stage history.
7. **Coral means two things.** Coral is used for Lost deals and for late or overdue items. *Assumed:* late and overdue items show the word "Late" or "Overdue" in coral text before their date. Lost deals get a coral stage pill, and their cards are muted. A Lost deal is never late.
8. **Offer colours and logos.** The brand fixes lime for VibeOn and cyan for GrooveOn, but offer types aren't in the MVP. *Assumed:* the MVP uses neither the offer colours nor the offer logos. Lime and cyan are still used, for their other jobs.
9. **What "today" is.** *Assumed:* today is the local date of the computer the app runs on. Dates have no time zone, since there's one user on one computer.
10. **Sample data that stays alive.** If sample dates were fixed, the dashboard would empty out over time. *Assumed:* the seed builds its dates relative to the day it runs, and it uses a fixed random seed, so a reset always gives the same records.

## Part 1: Requirements

Requirement IDs, such as `ORG-3`, let the plan and the tests point at what they cover.

### Records and fields

All IDs are integers that the database assigns. Every record has `created_at` and `updated_at`.

**Organization**

| Field | Type | Rules |
| --- | --- | --- |
| `name` | text | Required, 1 to 200 characters after trimming |
| `website` | text | Optional. When given, must be a valid `http://` or `https://` address. A value with no scheme, such as `acme.io`, is saved with `https://` in front |
| `industry` | text | Optional, up to 100 characters |
| `notes` | text | Optional, up to 5,000 characters |

**Contact**

| Field | Type | Rules |
| --- | --- | --- |
| `name` | text | Required, 1 to 200 characters |
| `email` | text | Optional. When given, must be a valid email address |
| `phone` | text | Optional, up to 50 characters, not checked |
| `job_title` | text | Optional, up to 100 characters |
| `organization_id` | id | Optional. Must be an existing organization |
| `status` | `lead`, `qualified` or `customer` | Required. A new contact starts as `lead` |

**Deal**

| Field | Type | Rules |
| --- | --- | --- |
| `name` | text | Required, 1 to 200 characters |
| `organization_id` | id | Optional |
| `contact_id` | id | Optional, the main contact |
| `stage` | `new`, `qualified`, `proposal`, `negotiation`, `won` or `lost` | Required |
| `value_pence` | integer | Required, 0 or more. The form takes pounds, with up to two decimal places, and stores pence |
| `probability` | integer 0 to 100 | Required. Defaults to the stage's usual probability |
| `close_date` | date | Optional. The expected close date while open, and the actual close date once Won or Lost |
| `position` | integer | The card's place in its pipeline column, 0 at the top |

**Activity**

| Field | Type | Rules |
| --- | --- | --- |
| `kind` | `note`, `call`, `email` or `stage_change` | Required. Users choose from the first three; the app writes `stage_change` |
| `contact_id` | id | Optional |
| `deal_id` | id | Optional. At least one of `contact_id` and `deal_id` is set |
| `description` | text | Required, 1 to 5,000 characters. For a stage change, the app writes "Moved from Proposal to Negotiation" |
| `occurred_on` | date | Required. Defaults to today |
| `follow_up_on` | date | Optional |
| `follow_up_done` | boolean | False by default. Only means something when `follow_up_on` is set |

### Stage rules

- **STG-1** The usual probabilities are New 10, Qualified 25, Proposal 50, Negotiation 75, Won 100 and Lost 0. They live in one place in the backend, and the frontend gets them from the API.
- **STG-2** When a deal's stage changes, by dragging or by editing, its probability becomes the new stage's usual probability. If the same edit also changes the probability by hand, the hand-set value wins.
- **STG-3** Editing only the probability keeps the hand-set value, until the stage next changes.
- **STG-4** When a deal moves to Won or Lost from any other stage, its close date becomes today. If the same edit also changes the close date by hand, the hand-set date wins, as with probability in STG-2. The user can still edit it afterwards. Moving from Won to Lost, or Lost to Won, sets it to today again.
- **STG-5** When a deal moves from Won or Lost back to an open stage, its close date stays as it was.
- **STG-6** Every stage change writes a `stage_change` activity on the deal, with the deal's main contact (if it has one) as its contact. Creating a deal doesn't write one.
- **STG-7** A deal is **late** when its stage is open (New, Qualified, Proposal or Negotiation), it has a close date, and that date is before today.
- **STG-8** A deal's **expected revenue** is its value times its probability.

### Deleting

Before anything is deleted, the app asks for the counts of linked records and shows them in a confirm dialog.

- **DEL-1** Deleting an organization sets `organization_id` to empty on its contacts and deals. The dialog says, for example: "Delete Lumen Labs? Its 3 contacts and 2 deals will be kept, with no organisation."
- **DEL-2** Deleting a contact deletes the activities that belong only to that contact (no deal). Activities that also belong to a deal stay on the deal, with no contact. Deals that had this contact as their main contact are left with no main contact. The dialog gives the number of activities deleted and deals affected.
- **DEL-3** Deleting a deal deletes all its activities, including stage changes, even those also shown on a contact's timeline. The dialog gives the number of activities deleted.
- **DEL-4** Deleting an activity deletes only that activity. Stage-change entries can't be deleted on their own.
- **DEL-5** Each delete happens in one database transaction.

### Activities and follow-ups

- **ACT-1** An activity can be logged from a contact's page or a deal's page. From a contact's page it belongs to that contact. From a deal's page it belongs to the deal and to the deal's main contact, if there is one.
- **ACT-2** A timeline shows every activity that belongs to the record, newest first by `occurred_on`, then by `created_at`.
- **ACT-3** Notes, calls and emails can be edited (type, description, date, follow-up date, done) and deleted. Their links to a contact and deal can't be changed by editing.
- **ACT-4** An activity with a follow-up date that isn't done is an **open follow-up**. It is **overdue** if its date is before today, and **upcoming** if its date is today or in the next 7 days. Later follow-ups show on their timeline but not on the dashboard.
- **ACT-5** A follow-up can be marked done, or not done again, from the dashboard and from the timeline. Marking it done on the dashboard removes it from the list straight away.

### Sections

**Dashboard**

- **DSH-1** The dashboard is the landing page, at `/`.
- **DSH-2** Headline figures: open pipeline value (with the number of open and late deals), open expected revenue, revenue won this month (with revenue won over the last 12 months), and the win rate.
- **DSH-3** One chart of the last 12 months, including this month: a bar for each month's revenue won, and a line for the 3-month average (that month and the two before it, or fewer at the start). A deal counts in the month of its close date. This chart is both the bar chart and the line chart the intent asks for.
- **DSH-4** The win rate is Won deals divided by Won plus Lost deals, counting deals whose close date is in the last 12 months. With none closed, it shows "None yet".
- **DSH-5** Pipeline by stage, as described in concern 6.
- **DSH-6** Recent activity: the newest activities of every kind (at least 4, as many as fit), each linked to its contact or deal, with a "See all" link that lists the 50 newest.
- **DSH-7** Follow-ups: the overdue ones, then the upcoming ones, each with its record, its date and a control to mark it done. The overdue count shows beside its heading.
- **DSH-8** All the figures come from one API call, `GET /api/dashboard`, computed in the backend from the current data. They change when the page loads after any change.

**Organisations**

- **ORG-1** A table with Name, Industry, Website, Contacts (count), Open deals (count) and Open value.
- **ORG-2** An organisation's page shows its details and notes, its contacts and its deals, each linked to its own page. It has buttons to edit and delete.

**Contacts**

- **CON-1** A table with Name, Organisation, Job title, Email, Phone and Status.
- **CON-2** A status filter above the table: All, Lead, Qualified, Customer. The filter shows in the URL (`/contacts?status=lead`), so it survives a refresh.
- **CON-3** A contact's page shows their details, their organisation (linked) if they have one, the deals they are the main contact on, and their timeline, with a form to log an activity.

**Deals**

- **DEA-1** A table with Name, Organisation, Contact, Stage, Value, Probability, Expected revenue and Close date.
- **DEA-2** A late deal shows "Late" in coral beside its close date, in the table, on its page and on its card.
- **DEA-3** A deal's page shows its details, its organisation and main contact (linked), and its timeline, with a form to log an activity.

**Pipeline**

- **PIP-1** Six columns in stage order. Each column's header shows the stage, the number of deals, their total value and their expected revenue.
- **PIP-2** The board's header shows the total value and expected revenue of open deals only. Won and Lost show their own totals in their headers but don't count in the board's.
- **PIP-3** Dragging a card to another column changes its stage (with STG-2 to STG-6). Dragging within a column changes its place. The card stays exactly where it was dropped, after a refresh too.
- **PIP-4** The totals change as soon as a card is dropped, before the server answers. If the server refuses the move, the card goes back and an error message shows.
- **PIP-5** Each column has an "Add deal" button. Its form opens with the stage set to that column, and the new deal goes to the top of the column.
- **PIP-6** Cards can also be moved with the keyboard (pick up with Space, move with the arrow keys, drop with Space).
- **PIP-7** A search box above the board hides cards whose name, organisation or contact don't match. Three filter buttons, All, Late and Closing this month, do the same. The board's and the columns' totals always cover every deal, whatever is hidden. Dragging works with a filter on, and a card dropped among hidden cards goes just below the visible card above it.

**Every table**

- **TBL-1** A search box that matches any text column, ignoring case, as you type.
- **TBL-2** Clicking a column heading sorts by it, ascending then descending. Money, numbers and dates sort as values, not text. Empty values sort last.
- **TBL-3** An "Add" button opens the form for a new record.
- **TBL-4** Each row has edit and delete buttons. Clicking anywhere else on the row opens the record's page.
- **TBL-5** The default sort is by name, except Deals, which sorts by close date, soonest first.
- **TBL-6** When no rows match, the table says so and offers to clear the search.

### Forms

- **FRM-1** Adding and editing happen in a dialog over the current page. The same form adds and edits.
- **FRM-2** Required fields are marked. Errors show under the field when it loses focus and when the form is sent. The backend checks the same rules and returns errors by field, which the form shows in the same place.
- **FRM-3** Organisation and contact fields are searchable dropdowns, with an empty option. On a deal, choosing a contact who has an organisation fills in the organisation if it's empty.
- **FRM-4** Escape or Cancel closes the dialog without saving. A saved change shows a short confirmation message.

### API

The backend serves JSON under `/api`. Errors use HTTP status codes: 404 for a missing record, 422 for a check that failed, with errors by field.

| Method and path | Does |
| --- | --- |
| `GET /api/meta` | Stages with their usual probabilities, contact statuses, activity kinds, today's date |
| `GET`, `POST /api/organizations` | List (with counts and open value), create |
| `GET`, `PATCH`, `DELETE /api/organizations/{id}` | Read with contacts and deals, update, delete |
| `GET /api/organizations/{id}/delete-impact` | Counts for the confirm dialog |
| `GET`, `POST /api/contacts` | List (optional `?status=`), create |
| `GET`, `PATCH`, `DELETE /api/contacts/{id}` | Read with organisation, deals and timeline, update, delete |
| `GET /api/contacts/{id}/delete-impact` | Counts |
| `GET`, `POST /api/deals` | List (with names of the organisation and contact), create |
| `GET`, `PATCH`, `DELETE /api/deals/{id}` | Read with timeline, update, delete |
| `GET /api/deals/{id}/delete-impact` | Counts |
| `POST /api/deals/{id}/move` | Body `{stage, index}`: moves the card and renumbers the columns it left and joined |
| `POST /api/activities` | Log an activity |
| `PATCH`, `DELETE /api/activities/{id}` | Edit (including marking done), delete |
| `GET /api/dashboard` | Every dashboard figure |

Lists return every record. At this size (tens to hundreds of records), searching and sorting happen in the browser.

### Data and commands

- **DAT-1** The database is a SQLite file at `backend/data/vogo.db`, which git ignores. Foreign keys are on.
- **DAT-2** When the backend starts and the database doesn't exist, it creates the tables and fills them with the sample data.
- **DAT-3** `npm run seed` deletes everything and loads the sample data again.
- **DAT-4** The tests use their own database file and never touch `vogo.db`.
- **DAT-5** `npm run dev` starts the backend and the frontend and prints the address to open. `docs/STATUS.md` says how.

### Sample data

- **SMP-1** 15 fictional organisations, mostly software start-ups, across industries such as fintech, health, climate, edtech, logistics and marketplaces. None share a name with a real company that's easy to find.
- **SMP-2** 40 contacts, around 15 leads, 13 qualified and 12 customers. About 8 of them are founders with no organisation.
- **SMP-3** 30 deals with names such as "MVP build", "Fractional CTO retainer", "Prototype sprint" and "Technical due diligence", worth £3,000 to £60,000. At least 3 at each stage. Won and Lost deals close across the last 12 months, with at least one Won deal in this month. Open deals close over the next 4 months, and 3 of them are late.
- **SMP-4** About 120 activities across contacts and deals, including stage-change entries that match each deal's stage. About 5 follow-ups are overdue, 6 are upcoming and a few are later or done.
- **SMP-5** Dates are relative to the day the seed runs, and the same seed always gives the same records.

### Quality

- **QLT-1** It works with no internet connection: no CDN, no remote fonts, no outside calls.
- **QLT-2** It's designed for Google Chrome on a laptop or desktop, at 1280 by 800 and wider. Below that width the page scrolls sideways rather than breaking.
- **QLT-3** No errors or warnings in the browser's console during normal use.
- **QLT-4** Every action can be done with the keyboard, focus is always visible, and text meets WCAG AA contrast.
- **QLT-5** `npm test` runs the Vitest, pytest and Playwright tests and fails if any fails. The Playwright tests cover the success criteria in `docs/intent.md`.

## Part 2: Design

### Chosen mockup

Paul first chose **mockup C, Workbench** (`docs/mockups/mockup-c-workbench.html`), and the MVP was built to it. He then found it a little cartoony, and on 28 Nov 2026 chose a calmer version, **mockup G** (`docs/mockups/mockup-g-combined.html`, with its screenshot beside it). G keeps C's content but takes its sidebar from mockup D, its dashboard from mockup F and its pipeline from mockup E: flat chart bars without outlines, stage bars instead of arrow blocks, coral text instead of solid tags, and pipeline deals as rows in white columns. The design below follows G. Where the mockup and this spec differ, this spec wins.

G's "This week" panel leaves out recent activity, but DSH-6 needs it, so the dashboard keeps a "Recent activity" group under the follow-ups.

### Libraries

These follow the tech stack's preference for popular, well-supported libraries.

| Need | Library |
| --- | --- |
| Routing | React Router |
| Server data and caching | TanStack Query |
| Tables | TanStack Table |
| Charts | Recharts |
| Drag and drop | dnd-kit (`@dnd-kit/core`, `@dnd-kit/sortable`) |
| Forms and checks | React Hook Form with Zod |
| Dialogs, dropdowns, toasts | Radix UI primitives, styled by us |
| Fonts | Fontsource packages |
| Backend | FastAPI, SQLAlchemy Core, Pydantic |

### Layout

```
+---------------+-----------------------------------------------+
| VO/GO         |  Page title                    [ + Add deal ] |
|               |                                               |
| [##] Dashboard|  +-----------------------------------------+  |
| [||] Pipeline |  |                                         |  |
| [$]  Deals    |  |   page content on paper, white panels   |  |
| ...           |  |                                         |  |
|               |  +-----------------------------------------+  |
| Today         |                                               |
| Fri 27 Nov    |                                               |
+---------------+-----------------------------------------------+
 ink, 200px             paper, padding 30px 36px
```

- A fixed ink sidebar, 200px wide, with `vo-go-logo-paper.svg` at the top, 70px wide (copied into `frontend/src/assets/`; its letters are paper-coloured, which is what an ink background needs, although the brand skill says to use the `-ink` version). Below it are the five sections in this order: Dashboard, Pipeline, Deals, Contacts, Organisations. Each is a 38px row with a 17px icon and its name beside it in 13px Poppins. The current section is a lime block with ink text in Poppins 700; the others are `--nav-text`. At the bottom, "Today" and the server's date in Agdasima (`Fri 27 Nov 2026`).
- The content area is paper, with white panels on it. Each page starts with its title (Poppins 800, 26px) and its main action on the right.
- Record pages have a back link to their table above the title.

### Design tokens

Defined once as CSS custom properties in `frontend/src/styles/tokens.css`, and used everywhere.

| Token | Value | Use |
| --- | --- | --- |
| `--ink` | `#11111B` | Text, sidebar, primary button, dark panels, borders of controls, this month's bar |
| `--paper` | `#F5F2E8` | Page background, text on ink |
| `--white` | `#FFFFFF` | Panels, board columns, table rows, inputs |
| `--lime` | `#C9FF3D` | Selected nav, Won, Customer |
| `--pink` | `#EE3FCA` | The logo's slash and rare highlights only |
| `--cyan` | `#54D8FF` | Focus rings, information, Qualified |
| `--coral` | `#FF624F` | Lost, errors |
| `--lime-text` | `#4A7A00` | Lime-family text on light surfaces |
| `--pink-text` | `#B8158F` | Pink-family text on light surfaces |
| `--cyan-text` | `#0B6E8C` | Links and information text |
| `--coral-text` | `#B52519` | Error messages, "Late" and "Overdue" and their dates |
| `--muted` | `#57566A` | Secondary text, column headings, timestamps, Lost deals' names and values |
| `--nav-text` | `#CFCCC2` | Sidebar links on ink |
| `--line` | `#EBE7DC` | Lines between table rows, pipeline rows and timeline entries |
| `--bar` | `#D9D5C8` | Past months' bars in the revenue chart |
| `--radius` | `4px` | Every corner, at most |
| `--closed` | `#FAF8F3` | The Won and Lost columns on the board |
| `--cyan-tint` | `#EEF9FC` | The drop placeholder on the board |
| `--shadow-hard` | `6px 6px 0 #11111B` | A card being dragged only |
| `--border` | `2px solid #11111B` | Buttons and inputs |

Spacing uses a 4px scale: 4, 8, 12, 16, 24, 32 and 48.

Rules from the brand: accents always take ink text; no lime, pink, cyan or coral text on light surfaces (use the `-text` versions); no gradients; no soft shadows; panels have no outline; no border on just one edge of a panel.

### Type

| Use | Font | Size and weight |
| --- | --- | --- |
| Page titles | Poppins | 26px, 800 |
| Panel titles | Poppins | 14px, 700 |
| Body, table cells, form fields | Poppins | 13px, 400 |
| Small labels, table headings | Poppins | 10px, 700, uppercase, 0.1em letter spacing |
| Headline figures | Agdasima | 46px |
| Money, dates and numbers in tables and cards | Agdasima | 16 to 18px (larger than the body, because it's narrow) |
| One emphasised word or a tagline | Source Serif 4 italic | Matches the text around it, 400 |

Agdasima is never used in form fields or in running text. Source Serif 4 is used once on the dashboard, in the line under the title ("The *week* at a glance"), and nowhere else in the MVP.

### Formats

- Money: `£12,500`, with pence only when there are any (`£12,500.50`). Large headline figures over £100,000 can show `£148.2k`.
- Dates: `27 Nov 2026`. In the current year, the year is left out in tables and cards (`27 Nov`). Timelines say "Today" and "Yesterday" for those days. The sidebar shows `Fri 27 Nov 2026`.
- Probabilities: `50%`.
- Expected revenue is labelled "Expected", never "Weighted".

### Components

- **Buttons.** Primary: ink fill, paper text, 2px ink border. Secondary: white fill, ink text, 2px ink border. Destructive (in the delete dialog only): coral fill, ink text, 2px ink border. All 38px high, 4px corners. Hover changes the fill slightly; no shadow.
- **Inputs and dropdowns.** White, 2px ink border, 40px high. Focus adds a 3px cyan ring outside the border. An invalid field keeps the ink border and shows its message below in `--coral-text`, with a small warning icon so colour isn't the only sign.
- **Pills.** Small uppercase labels with a solid fill and ink text:
  - Contact status: Lead is white with an ink border, Qualified is cyan, Customer is lime.
  - Deal stage: open stages are paper with an ink border, Won is lime, Lost is coral.
- **Late and Overdue.** The word in `--coral-text` before the date, which is also in `--coral-text`: "Late · 21 Nov", "Overdue · 20 Nov". No fill.
- **Tables.** White panel, no outline. Headings in the small-label style in `--muted`, with an arrow on the sorted column. Rows are 48px, divided by `--line`. A hovered row turns paper. Row actions (edit, delete) are icon buttons with labels for screen readers. The search box sits top left of the panel, the Add button top right of the page.
- **Dialogs.** White, 4px corners, a 2px ink border, over a 50% ink backdrop. Title in Poppins 700, actions at the bottom right.
- **Delete dialog.** Title "Delete Lumen Labs?", then one plain sentence per kind of linked record, with its count in Agdasima. Buttons: "Cancel" (secondary) and "Delete" (destructive).
- **Toasts.** Ink panel with paper text, bottom right, for 4 seconds. Errors have a small coral "Error" label.
- **Empty states.** A short sentence and the Add button, such as "No deals yet." and "Add deal".
- **Icons.** Lucide icons, 16px, 2px stroke, in ink.

### Dashboard

```
+---------+-----------------------------------------------------------------+
| sidebar | Dashboard                                         [ + Add deal] |
|         | The *week* at a glance                                          |
|         | OPEN PIPELINE   EXPECTED       WON THIS MONTH   WIN RATE        |
|         | £401,500        £166,600       £24,000          72%             |
|         | +--------------------------------------+ +--------------------+ |
|         | | Revenue won by month                 | | This week          | |
|         | |  grey bars, ink this month,          | | OVERDUE          3 | |
|         | |  dashed 3-month average line         | | [ ] Send rev...    | |
|         | +--------------------------------------+ | NEXT 7 DAYS      4 | |
|         | +--------------------------------------+ | [ ] Intro call     | |
|         | | Pipeline by stage                    | | RECENT ACTIVITY    | |
|         | | New        ======        £78,500     | |  -> Moved from     | |
|         | | ...                                  | |                    | |
|         | +--------------------------------------+ +--------------------+ |
+---------+-----------------------------------------------------------------+
```

- **Headline figures.** Straight on the paper, with no panel: four equal columns, each with a small label, the figure in Agdasima 46px, and one line of context in `--muted`. The cells are Open pipeline ("16 open deals, 3 late"), Expected ("Value times probability"), Won this month (with the last 12 months' total in `--lime-text`) and Win rate ("Won out of closed, last 12 months").
- **Below them, a grid.** The chart top left, the stages bottom left, and This week (360px wide) on the right across both.
- **Revenue chart.** A white panel that fills the height left over. Each month's revenue won is a flat bar in `--bar`, with no outline, and this month's bar is ink with its month label in bold. The 3-month average is a dashed 2px ink line with no dots (a dot shows on hover). The y-axis shows pounds (`£15k`), the x-axis months (`Dec`, `Jan`, ...). A legend sits top right. The tooltip gives the month, the revenue, the number of deals won and the average.
- **Pipeline by stage.** A white panel with one row per stage: the stage name, a horizontal bar sized against the largest stage's value, the value in Agdasima 18px, and "5 deals · £7.9k exp." (or "4 deals, 12 months" for Won and Lost). Open stages' bars are ink, Won's lime and Lost's coral, with a line between the open and closed rows. Clicking a row opens the pipeline.
- **This week.** A white panel titled "This week", followed by three groups:
  - "Overdue", with its count in `--coral-text`.
  - "Next 7 days", with its count.
  - "Recent activity", with a "See all" link.

  Each follow-up row has a checkbox to mark it done, the description, its record (linked, in `--cyan-text`) and the date, with "Overdue" in `--coral-text` before the date when it's late. Recent activity rows have an icon for the kind, the description, the record and the date. If there are no follow-ups, the panel says "Nothing due this week." The panel scrolls on its own when it's too long.

### Pipeline

```
+---------+-------------------------------------------------------------------+
| sidebar | Pipeline           [Search deals] [All|Late|Closing this month] [+Add]
|         | £401,500 open · £166,600 expected · 16 deals                      |
|         | +----------+ +----------+ +----------+ +----------+ +-----+ +-----+
|         | |NEW  5 deals · 10%     | ...                     |WON  | |LOST |
|         | |£78,500   £7,850 exp.  |                         |£75k | |£70k |
|         | |---------------------- |                         |     | |     |
|         | |MVP build      £18,000 |                         |     | |     |
|         | |Fernwood Health 12 Jan |                         |     | |     |
|         | |---------------------- |                         |     | |     |
|         | |+ Add deal             |                         |     | |     |
+---------+-------------------------------------------------------------------+
```

- The board fills the content area's width and height. Each column scrolls on its own when its rows don't fit. The four open columns share the width equally, and Won and Lost are a little narrower (0.9 of an open column).
- Open columns are white panels and Won and Lost are `--closed`, separated by 10px gaps.
- An open column's header has the stage name in the small-label style, with "5 deals · 10%" (the count and the stage's usual probability) on the right in Agdasima `--muted`. Below it, the column's total value in Agdasima 21px, with "£7,850 exp." on the right in `--muted`.
- Won's and Lost's headers have a lime or coral pill, "4 deals" and the total value.
- The page's subtitle gives the open totals: "£401,500 open · £166,600 expected · 16 deals". The search box, the All / Late / Closing this month filter buttons (one control, with the selected one in ink) and "Add deal" sit on the right (PIP-7).
- **Deals** are rows in their column, each with a `--line` divider above it and no fill of its own. The top line has the deal name (Poppins 700, wrapping to two lines at most) with the value in Agdasima on the right. The second line has the organisation, or the contact if there's no organisation, in `--muted`, with the close date on the right. A late deal shows "Late ·" before its date, both in `--coral-text`. Lost deals show their name and value in `--muted`. A hovered row turns paper. The probability isn't on the row, since it's normally the stage's usual figure; it shows in the deal's tooltip and on its page.
- **Dragging.** The picked-up row becomes a white card with 4px corners and the hard ink shadow, with no tilt. A pale cyan placeholder with a dashed `--cyan-text` outline shows where it will land. Clicking a row without dragging opens the deal.
- "Add deal" is a plain text row with a plus icon at the foot of each column, with a divider above it like the deals.

### Tables and record pages

- **Organisations, Contacts and Deals** pages are each a title, an Add button and one table panel. The Contacts page puts the status filter as a row of four toggle buttons beside the search box; the selected one is ink with paper text.
- **Record pages** have two columns. On the left, about a third wide, a white panel of details: each field as a small label over its value, with empty fields shown as "None" in `--muted`. Edit and Delete buttons sit under the title.
  - Organisation: the right column has its Contacts and Deals as two small tables.
  - Contact: the right column has the "Log activity" form, then the timeline. The deals they are the main contact on are listed under their details.
  - Deal: the right column has the "Log activity" form, then the timeline. The stage pill, and "Late" in `--coral-text` if late, sit beside the title.
- **Log activity form.** A white panel: three toggle buttons for Note, Call and Email, a description box, the date (today by default) and an optional follow-up date, with a primary "Log" button.
- **Timeline.** Entries are listed down a white panel, newest first, divided by `--line`. Each shows an icon for its kind, the description, the date in Agdasima, and on a contact's timeline, the deal it came from (linked). An entry with a follow-up shows the follow-up date and a checkbox to mark it done; when done, the date is struck through. Notes, calls and emails have edit and delete buttons; stage changes don't.

### Behaviour

- **Loading.** Pages show grey placeholder blocks the shape of the content for the first load. Later changes update in place.
- **Saving.** Forms disable their button while saving. Changes show as soon as the server confirms, except pipeline moves, which show at once (PIP-4).
- **Errors.** If the server can't be reached or refuses a change, a toast says so in plain words, such as "Couldn't save the deal. Try again." Field errors show on the field.
- **Missing records.** A record page for an ID that doesn't exist shows "This deal doesn't exist any more." with a link back to the table.

### Tone

Short labels in plain British English: "Add deal", "Log activity", "Mark done", "Delete", "Expected", "Overdue", "Next 7 days". No exclamation marks, no jargon, no clever one-liners. Money always shows the pound sign.
