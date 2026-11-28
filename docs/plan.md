# Plan: building the VOGO CRM MVP

This plan builds the MVP described in `docs/intent.md` and `docs/spec.md`, on the stack in `docs/TECH_STACK.md`. Requirement IDs such as `STG-2` and `PIP-7` point at the spec. Where the spec leaves something open, this plan makes the call and says so under "Decisions this plan makes", so the builder doesn't have to guess.

**The look has changed since this plan.** The MVP was first built to mockup C (Workbench), as this plan describes, and then restyled to mockup G. Where this plan talks about the look, `docs/plan-restyle.md` and Part 2 of `docs/spec.md` replace it. That covers arrow-shaped stage blocks (now `StageBars.tsx`), cyan share bars, the tilted drag card, the lime bar for this month and comparing screenshots with mockup C. What the app does is unchanged.

The build follows the answers the spec assumes for its ten concerns. If Paul changes one, update the spec first, then the affected phase here.

## Files that change

Everything is new except `.gitignore` and `docs/STATUS.md`. `README.md` stays as it is (it's the course's guide).

### Repo root

| File | What it holds |
| --- | --- |
| `package.json` | npm workspace with `frontend/`. Scripts: `predev` (`npm install` and `uv sync`, so a fresh clone needs one command), `dev` (backend and frontend together, using `concurrently`), `seed`, `test` (`test:unit`, `test:api`, `test:e2e` in turn, failing if any of them fails). Dev dependencies: `concurrently`, `@playwright/test`. |
| `package-lock.json` | Lock file |
| `pyproject.toml`, `uv.lock` | Python 3.12 project, not a package. Dependencies: `fastapi`, `uvicorn[standard]`, `sqlalchemy`, `pydantic`, `email-validator`. Dev: `pytest`, `httpx`. pytest settings: `pythonpath = ["backend"]`, `testpaths = ["backend/tests"]`. |
| `playwright.config.ts` | Chrome channel, viewport 1440 by 900, one worker, two `webServer` entries (test backend on port 8001 and test frontend on port 5174, with their own environment), `reuseExistingServer: false`. |
| `.gitignore` | Add `node_modules/`, `.venv/`, `backend/data/*.db`, `frontend/dist/`, `test-results/`, `playwright-report/`. |

### Backend, `backend/`

| File | What it holds |
| --- | --- |
| `data/.gitkeep` | Keeps the folder; the database files are ignored |
| `app/__init__.py` | Empty |
| `app/config.py` | `database_url()` from `DATABASE_URL`, the name Supabase uses on Day 5. It defaults to a SQLite URL for `backend/data/vogo.db`, resolved from this file so the working directory doesn't matter. `today()`: the local date, or `VOGO_TODAY` when set, for tests. `test_mode()` from `VOGO_TEST_MODE`. |
| `app/db.py` | The SQLAlchemy Core engine, built from `database_url()`, and `metadata` with the four tables. Columns use SQLAlchemy's generic types: `Date` for dates, `Integer` for pence, `Boolean`, and `Enum` for stage, status and kind. Foreign keys are declared with their `ON DELETE` rules. When the engine is SQLite, a connect hook switches foreign keys on (`PRAGMA foreign_keys=ON`); this is the only SQLite-specific line in the backend. `init_db()` creates the tables. |
| `app/stages.py` | The six stages in order, their labels and usual probabilities, `OPEN_STAGES`, contact statuses and activity kinds. The only place these live (STG-1). |
| `app/rules.py` | Pure functions, no database: `apply_deal_changes(current, changes, today)` for STG-2 to STG-5, returning the new values and the stage change if any; `is_late(deal, today)` (STG-7); `expected_pence(value_pence, probability)` (STG-8); `stage_change_text(old, new)`; follow-up grouping for ACT-4. |
| `app/schemas.py` | Pydantic models for each record's create, update and read shapes, with the field rules from the spec's tables (trimming, lengths, website scheme, email format, pounds to pence is done in the frontend; the API takes `value_pence`). |
| `app/errors.py` | Exception handlers: 422 becomes `{"errors": {"field": "message"}}`, 404 becomes `{"detail": "Not found"}`. |
| `app/positions.py` | `insert_at_top(conn, stage)` and `move_deal(conn, deal_id, stage, index)`: removes the card from its column, renumbers that column from 0, inserts it at `index` in the target column and renumbers that one. |
| `app/deletes.py` | `delete_impact_*` and `delete_*` for organisations, contacts and deals (DEL-1 to DEL-3), each delete in one transaction (DEL-5). |
| `app/dashboard.py` | `build_dashboard(conn, today)`: every figure for DSH-2 to DSH-7 (shape below). |
| `app/routers/meta.py` | `GET /api/meta` |
| `app/routers/organizations.py` | List with counts and open value, create, read with contacts and deals, update, delete, delete impact |
| `app/routers/contacts.py` | List with `?status=`, create, read with organisation, deals and timeline, update, delete, delete impact |
| `app/routers/deals.py` | List with organisation and contact names, create, read with timeline, update (calls `rules.apply_deal_changes` and writes the stage-change activity), delete, delete impact, move |
| `app/routers/activities.py` | Create (ACT-1 linking), update (ACT-3: links can't change; stage changes can't be edited), delete (DEL-4) |
| `app/routers/dashboard.py` | `GET /api/dashboard` |
| `app/routers/testing.py` | `POST /api/test/reset`, which reseeds. Only mounted when `VOGO_TEST_MODE=1`. |
| `app/seed_data.py` | The fixed lists: organisation names and industries, people, job titles, deal names, activity descriptions |
| `app/seed.py` | `seed(conn, today)` builds every record from `seed_data.py` with `random.Random(2026)` and dates relative to `today` (SMP-1 to SMP-5). `python -m app.seed` deletes everything and reseeds (DAT-3). |
| `app/main.py` | The FastAPI app. On start-up, if the database file doesn't exist, it creates the tables and seeds (DAT-2). Mounts the routers under `/api`. |
| `tests/conftest.py` | A temporary database per test, a fixed `today` of 2026-11-27, a `TestClient`, and small factories for each record |
| `tests/test_*.py` | See Proof |

### Frontend, `frontend/`

| File | What it holds |
| --- | --- |
| `package.json` | React, React DOM, React Router, TanStack Query, TanStack Table, Recharts, `@dnd-kit/core`, `@dnd-kit/sortable`, React Hook Form, Zod, `@hookform/resolvers`, Radix (`dialog`, `popover`, `toast`, `toggle-group`, `checkbox`, `tooltip`), `cmdk` for the searchable dropdowns, `lucide-react`, `date-fns`, the three Fontsource packages. Dev: Vite, TypeScript, Vitest, jsdom, Testing Library. Scripts: `dev`, `build`, `test`. |
| `index.html`, `vite.config.ts`, `tsconfig.json` | Vite with a `/api` proxy to `http://localhost:${VOGO_API_PORT ?? 8000}`, and the Vitest settings (jsdom, setup file) |
| `src/main.tsx` | Fonts, global styles, `QueryClientProvider`, router, toast provider |
| `src/App.tsx` | Routes: `/`, `/activity`, `/pipeline`, `/deals`, `/deals/:id`, `/contacts`, `/contacts/:id`, `/organisations`, `/organisations/:id` |
| `src/assets/vo-go-logo-paper.svg` | Copied from `docs/mockups/` |
| `src/styles/tokens.css` | The tokens table from the spec, as custom properties |
| `src/styles/global.css` | Reset, base type, focus ring, the `.figure` (Agdasima) and `.label` (small uppercase) helpers |
| `src/api/types.ts` | TypeScript types matching the API |
| `src/api/client.ts` | `fetch` wrapper. Throws `ApiError` carrying the status and field errors. |
| `src/api/queries.ts` | TanStack Query hooks for every read, and mutations that invalidate the right keys (any deal or activity change also invalidates `dashboard`) |
| `src/lib/money.ts` | `formatMoney(pence)`, `formatMoneyShort(pence)` (`£148.2k`), `parsePoundsToPence(text)` (string parsing, no floating point) |
| `src/lib/dates.ts` | `formatDate(iso, today)` (year dropped in the current year), `timelineDate` ("Today", "Yesterday"), `isLate(deal, today)`, `followUpState(activity, today)` |
| `src/lib/pipeline.ts` | Pure board logic: `groupByStage`, `columnTotals`, `boardTotals` (open stages only), `moveCard(deals, id, stage, index)` for the optimistic update, `matchesFilter(deal, search, filter, today)` and `fullIndexForDrop(fullColumnIds, visibleIds, visibleIndex)` for PIP-7 |
| `src/lib/sorting.ts` | Sort functions for TanStack Table: text ignoring case, numbers and dates as values, empty values last (TBL-2) |
| `src/lib/schemas.ts` | Zod schemas for the four forms, with the same rules as the backend |
| `src/components/` | `Rail.tsx` and `AppLayout.tsx`, `PageHeader.tsx`, `Button.tsx`, `Pill.tsx` (status, stage, Late, Overdue), `Dialog.tsx`, `ConfirmDeleteDialog.tsx`, `Toasts.tsx`, `DataTable.tsx` (search, sort, empty state, row actions), `SearchSelect.tsx` (Radix popover with `cmdk`), `Field.tsx` (label, error with icon), `Skeleton.tsx`, `EmptyState.tsx`, `Timeline.tsx`, `LogActivityForm.tsx`, `NotFound.tsx` |
| `src/forms/` | `OrganizationForm.tsx`, `ContactForm.tsx`, `DealForm.tsx` (FRM-3 organisation fill-in), `ActivityEditForm.tsx`, each used for both add and edit (FRM-1) |
| `src/pages/dashboard/` | `DashboardPage.tsx`, `HeadlineFigures.tsx`, `RevenueChart.tsx`, `StageBlocks.tsx`, `ThisWeek.tsx`, `ActivityPage.tsx` (the "See all" list) |
| `src/pages/pipeline/` | `PipelinePage.tsx`, `Board.tsx`, `Column.tsx`, `DealCard.tsx`, `BoardToolbar.tsx` |
| `src/pages/organizations/`, `contacts/`, `deals/` | A list page and a record page for each |
| `src/**/*.test.ts(x)` | Unit tests beside the code they test. See Proof. |
| `src/test/setup.ts` | Testing Library matchers |

### End-to-end, `e2e/`

| File | What it holds |
| --- | --- |
| `fixtures.ts` | A `test` that calls `POST /api/test/reset` before each test and fails the test if the browser console logs any error or warning, or the page requests anything outside `localhost` (QLT-1, QLT-3) |
| `helpers.ts` | `dragCard(page, card, target)` using mouse moves in small steps (dnd-kit needs real pointer movement), table helpers |
| `*.spec.ts` | See Proof |

### Docs

| File | Change |
| --- | --- |
| `docs/STATUS.md` | How to run the app (needs Node 24 or later and uv), how to reset the data, how to run the tests, and a line for the build |

## Order of work

Each phase ends with every test written so far passing. That's a natural commit point, but Paul makes the commits.

### Phase 1: Skeleton that runs and tests

1. Root `package.json`, `pyproject.toml`, `.gitignore`, `uv sync`, `npm install`.
2. Backend: `config.py`, `db.py` with the four tables, `stages.py`, `main.py` creating the database on start-up, `GET /api/meta`.
3. Frontend: Vite app, tokens, Fontsource fonts, the rail with the logo and five links, an empty page per route with its title.
4. `playwright.config.ts`, `e2e/fixtures.ts`, and one smoke test: the app opens on the dashboard and every nav link shows its page.
5. One pytest test for `/api/meta` and one Vitest test, so `npm test` runs all three kinds.

Done when `npm run dev` from a fresh clone opens the app shell, and `npm test` passes.

### Phase 2: Backend records and rules

1. `rules.py`, test-first (`test_rules.py`), since everything else depends on it.
2. `schemas.py` and `errors.py`, with the field-error format.
3. Routers for organisations, contacts, deals and activities: create, list, read, update. Deal update applies the rules and writes the `stage_change` activity in the same transaction (STG-6). New deals go to the top of their column.
4. `positions.py` and `POST /api/deals/{id}/move`.
5. `deletes.py`, the delete-impact routes and the deletes.

Done when the API tests in Proof for these parts pass.

### Phase 3: Dashboard figures and sample data

1. `dashboard.py` and `GET /api/dashboard`, test-first against a small hand-built data set with a fixed today.
2. `seed_data.py` and `seed.py`, then `npm run seed`, start-up seeding and the test-only reset route.
3. `test_seed.py` checks the counts and spreads in SMP-1 to SMP-5 against the seeded database, and that two runs give the same records.

Done when a fresh start shows sample data in `GET` responses and the seed tests pass.

### Phase 4: Frontend foundations

1. `api/client.ts`, `api/types.ts`, `api/queries.ts`.
2. `lib/money.ts`, `lib/dates.ts`, `lib/sorting.ts`, `lib/schemas.ts`, test-first.
3. Components: buttons, pills, dialog, toasts, field, searchable dropdown, skeleton, empty state, confirm-delete dialog, `DataTable`.

Done when the unit tests for `lib/` and `DataTable` pass.

### Phase 5: Tables, record pages and timelines

1. Organisations list and page, with the form and delete.
2. Contacts list with the status filter in the URL, and the contact page.
3. Deals list with the Late tag, and the deal page with its stage pill.
4. `Timeline` and `LogActivityForm` on contact and deal pages, editing and deleting activities, marking follow-ups done.
5. The end-to-end tests for these sections.

Done when the organisation, contact, deal and activity end-to-end tests pass.

### Phase 6: Pipeline

This is the riskiest phase (see Risks), so `lib/pipeline.ts` and its tests come first.

1. `lib/pipeline.ts`, test-first.
2. Board, columns and cards in the Workbench style, with the header totals and cyan share bars.
3. dnd-kit: `DndContext` with pointer and keyboard sensors (PIP-6), one `SortableContext` per column, a drag overlay with the hard shadow and tilt, and the cyan placeholder.
4. The move mutation: optimistic update with `moveCard`, rollback and an error toast on failure (PIP-4), then refetch deals and dashboard.
5. Search box and All / Late / Closing this month (PIP-7), with drops mapped through `fullIndexForDrop`.
6. "Add deal" at the foot of each column (PIP-5).
7. The pipeline end-to-end tests.

### Phase 7: Dashboard

1. Headline figures panel.
2. Revenue chart with Recharts (`ComposedChart`: bars plus a line), with this month's bar in full lime and a custom tooltip.
3. Stage blocks as arrow shapes (CSS `clip-path` on flat fills), each linking to the pipeline.
4. The "This week" column: overdue, next 7 days, recent activity, and the `/activity` page for "See all".
5. Skeletons for the first load.
6. The dashboard end-to-end tests.

### Phase 8: Quality and sign-off

1. The keyboard, contrast and offline checks in Proof.
2. Screenshot the dashboard and pipeline with Playwright at 1440 by 900 and compare them with `docs/mockups/mockup-c-workbench.png`. Fix differences that aren't decided changes.
3. Update `docs/STATUS.md`.
4. The manual walk-through (success criterion 8). The build isn't done until Paul has done it.

### Decisions this plan makes

- **Shapes the spec leaves open.**
  - A deal moved by editing its stage goes to the top of its new column, like a new deal.
  - Expected revenue is rounded to whole pence for each deal, then added up, in the backend and the frontend alike. This keeps the board and the dashboard in step.
  - The win rate is shown as a whole percentage.
  - The dashboard's recent activity returns the 50 newest. The dashboard shows as many as fit, and `/activity` lists all 50. No extra API route is needed.
- **The dashboard response:**
  - `today`
  - `headline`: `open_value_pence`, `open_count`, `late_count`, `expected_pence`, `won_this_month_pence`, `won_12m_pence`, `win_rate` (a percentage, or `null` when nothing has closed)
  - `revenue_by_month`: 12 entries of `{month: "2025-12", revenue_pence, deals_won, average_pence}`
  - `stages`: 6 entries of `{stage, count, value_pence, expected_pence, share}`, where `share` is null for Won and Lost
  - `follow_ups`: `{overdue: [...], upcoming: [...]}`
  - `recent_activity`: up to 50 entries
  - Each activity entry carries its contact and deal as `{id, name}` or `null`.
- **The move request.** `index` in `POST /api/deals/{id}/move` counts places in the target column as it is without the moved card, so the backend never needs to know what the board was showing.
- **How "today" works.** The backend owns it. The frontend takes it from `GET /api/meta`, so the server and the page never disagree about what's late. `VOGO_TODAY` pins it in tests.
- **Test isolation.** The end-to-end tests reset the test database through `POST /api/test/reset` before each test. That route only exists when `VOGO_TEST_MODE=1`, which only the Playwright config sets.
- **Things I decided against:**
  - Alembic migrations: there's one schema version, and a reset recreates the data. They arrive with Supabase.
  - Supabase from the start: the intent needs the app to work offline, and the course brings Supabase in on Week 1 Day 5, with sign-in and Render. Paul chose SQLite for the MVP, built to move. See "Ready for Supabase" below.
  - An ORM: the stack says SQLAlchemy Core.
  - Server-side search and paging: the lists are small (TBL-1, the spec's API note).
  - A state library beyond TanStack Query.
  - Tailwind or a component kit: plain CSS with the tokens is closer to the brand and has less to undo.
  - Hand-rolled drag and drop or charts: the stack says to use libraries.

### Ready for Supabase

The MVP uses SQLite. Supabase, which is hosted Postgres, replaces it on Week 1 Day 5. The MVP is built so that move changes configuration and adds migrations, without rewriting queries:

- **One setting chooses the database.** `DATABASE_URL`, the setting Day 5 uses. Without it, the app uses the local SQLite file.
- **No SQLite-only SQL.** Every query goes through SQLAlchemy Core with generic types, with no raw SQL and no `sqlite` dialect imports. The one exception is the foreign-keys hook, which only runs on SQLite.
- **Dates and money.** Dates use `Date` columns and money uses whole pence in `Integer` columns, so nothing depends on how SQLite stores text or floats.
- **Calculations in Python.** Expected revenue, late deals, follow-up states and the dashboard's months are all worked out in Python, so they don't depend on either database's date functions.
- **Resetting.** The seed and the test reset delete rows inside a transaction. They never delete the database file, so they work the same on a server database.
- **What Day 5 adds:**
  - Alembic migrations in place of `init_db()`.
  - Row-level security on every table.
  - A `.env` with `DATABASE_URL`.
  - A command that runs against Supabase, while `npm run dev` and the tests stay on SQLite.

## Risks

Ordered from the most likely to bite.

1. **Pipeline drag and drop.** This phase has the most moving parts: two kinds of reorder, optimistic totals, rollback, filtered drops, keyboard moves and positions that must survive a refresh.
   - The logic lives in pure functions in `lib/pipeline.ts` and `positions.py`, and each is unit tested.
   - The backend renumbers both columns in one transaction, so positions never have gaps or duplicates.
   - The end-to-end tests drag with real mouse steps and check the order after a reload.
2. **The rules for a deal edit (STG-2 to STG-5).** "A hand-set probability in the same edit wins" needs the backend to know which fields the request included.
   - `PATCH` uses Pydantic's `model_fields_set`, never default values.
   - `test_rules.py` covers every combination in the spec.
3. **Dates and "today".** Late deals, overdue follow-ups and the dashboard's months all depend on today.
   - One source of truth, as decided above.
   - Dates are stored in `Date` columns, with no time and no time zone (concern 9).
   - The seed is relative to today, so the end-to-end tests see the same shape of data whatever day they run.
   - Month edges (the 31st, January and December) are unit tested.
4. **Deletes doing exactly what they say.** DEL-2 is the subtle one: activities that belong only to the contact go, while activities that also belong to a deal stay, with no contact.
   - The delete runs explicit statements in a fixed order inside one transaction, rather than relying on foreign key cascades for that part.
   - The impact counts and the delete use the same queries, so the dialog can't promise something different from what happens.
5. **Console warnings failing the end-to-end tests (QLT-3).**
   - Recharts warns when its container has no size, React warns about keys and controlled inputs, and Radix warns about dialogs without titles.
   - Because the fixture fails on any warning, these show up in the phase that causes them, not at the end.
6. **Test data leaking into real data.** If a test ever pointed at `vogo.db`, it would wipe Paul's records.
   - The tests use their own database files.
   - `test_reset_route_absent_without_test_mode` proves the reset route doesn't exist in normal use.
7. **Working the same on Mac, Linux and Windows.**
   - No shell syntax in npm scripts beyond `&&`.
   - Environment variables are set in `playwright.config.ts`, not on the command line.
   - Paths in Python use `pathlib`.
   - Uvicorn uses `--app-dir backend`.
   - Node 24 or later and uv are the only prerequisites, and `docs/STATUS.md` says how to install them.
8. **Money.** Pounds typed with commas or pence must become exact pence. `parsePoundsToPence` parses the string and is unit tested with `12,500`, `12500.5`, `0.01`, and values that aren't money.
9. **Matching the brand and the mockup.**
   - Easy slips are lime text on white, a blurred shadow from a library default, a gradient in a Recharts default, and the wrong logo file.
   - The tokens are the only colours used.
   - Phase 8 compares screenshots with the mockup.
10. **Working offline.** Any CDN link breaks QLT-1. The fonts come from Fontsource, and the end-to-end fixture fails any request outside `localhost`.
11. **A SQLite habit making the move to Supabase harder.** It's easy to slip into SQLite-only behaviour without noticing. For example, SQLite accepts text in an integer column and has loose date handling, so a bug can pass on SQLite and fail on Postgres.
    - The rules in "Ready for Supabase" are part of the code review for every phase.
    - Pydantic checks types at the API, before anything reaches the database.

## Proof

`npm test` runs all of the following and fails if any fails (QLT-5). Each test names the requirement or success criterion it proves. Every requirement ID in `docs/spec.md` appears at least once in this plan.

### Success criteria and what proves them

Each part of each success criterion in `docs/intent.md`, and the tests that prove it.

| Criterion | Part | Proved by |
| --- | --- | --- |
| 1 | One documented command starts it | Manual fresh-start check; `docs/STATUS.md` |
| 1 | Lands on the dashboard with sample data everywhere | `start.spec.ts`; `test_app.py` (seeding on first start) |
| 2 | Add, search, sort, edit and delete organisations, contacts and deals | `organizations.spec.ts`, `contacts.spec.ts`, `deals.spec.ts`; `DataTable.test.tsx`; `sorting.test.ts` |
| 2 | Changes survive a refresh | The reload steps in those three specs and `pipeline.spec.ts` |
| 2 | Changes survive a restart | `test_app.py` (restart against an existing file) |
| 2 | Contact and deal save with no organisation | `contacts.spec.ts`, `deals.spec.ts`; API tests |
| 2 | Delete asks, gives counts, then does exactly that | The delete steps in the three specs; `test_deletes.py` |
| 2 | The reset command brings back the sample data | `reset.spec.ts`; `test_seed.py` |
| 3 | Contacts filter by status | `contacts.spec.ts`; `test_contacts.py` |
| 3 | Each record's page shows its linked records | `organizations.spec.ts`, `contacts.spec.ts`, `deals.spec.ts` (ORG-2, CON-3, DEA-3) |
| 4 | Dragging changes the stage and probability, and the deals list shows both | `pipeline.spec.ts`; `test_move.py`; `test_rules.py` |
| 4 | Won or Lost sets the close date to today | `pipeline.spec.ts`; `test_rules.py` |
| 4 | A drop anywhere stays after a refresh, in its own column too | `pipeline.spec.ts`; `test_move.py`; `pipeline.test.ts` |
| 4 | Totals change as soon as the card moves; Won and Lost left out of the open totals | `pipeline.spec.ts` (held request); `pipeline.test.ts` |
| 4 | A deal added in a column starts at that stage | `pipeline.spec.ts`; `test_deals.py` |
| 4 | Late deals stand out | `deals.spec.ts` (table), `pipeline.spec.ts` (card); `test_rules.py`; `dates.test.ts` |
| 5 | Activities and follow-ups on a contact or deal appear in its timeline, newest first | `activities.spec.ts`; `test_activities.py` |
| 5 | A stage change adds a timeline entry | `activities.spec.ts`; `test_deals.py`, `test_move.py` |
| 5 | An activity on a deal shows on its main contact's timeline | `activities.spec.ts`; `test_activities.py` |
| 5 | Follow-ups show as upcoming or overdue until done, from the dashboard or the timeline | `activities.spec.ts`, `dashboard.spec.ts`; `test_rules.py`, `test_dashboard.py` |
| 6 | The dashboard's figures match the data | `test_dashboard.py` (hand-built data); `dashboard.spec.ts` (against the API and the pipeline board) |
| 6 | They reflect a deal marked Won and a new follow-up | `dashboard.spec.ts` |
| 7 | Line chart, bar chart and a visual of the pipeline | `dashboard.spec.ts` |
| 7 | Sharp, professional, on brand, stunning dashboard | Screenshot comparison with mockup C; contrast check; manual walk-through. No test can prove this. |
| 8 | Used end to end in a real browser, with no console errors | Manual walk-through. The console fixture in every end-to-end test helps, but it isn't enough on its own. |

### Backend unit and API tests (pytest, `backend/tests/`)

**`test_rules.py`**

- Usual probabilities match the spec (STG-1).
- A stage change sets the new stage's probability (STG-2).
- A stage change together with a hand-set probability keeps the hand-set value (STG-2).
- A probability-only edit keeps the hand-set value (STG-3).
- Moving to Won or Lost from an open stage sets the close date to today (STG-4).
- Moving from Won to Lost or Lost to Won sets it to today again (STG-4).
- Moving from Won or Lost back to an open stage keeps the close date (STG-5).
- An open deal with a past close date is late. These are never late: one due today, one with no close date, a Won or Lost deal (STG-7).
- Expected revenue rounds to whole pence (STG-8).
- The stage-change text reads "Moved from Proposal to Negotiation".
- Follow-up grouping: overdue before today; upcoming from today to 7 days ahead; later and done ones left out (ACT-4).

**`test_validation.py`**

- A name that's empty or only spaces is refused with a field error.
- Names over 200 characters are refused.
- `acme.io` is saved as `https://acme.io`, and `ftp://x` is refused.
- An invalid email is refused.
- A negative value is refused, and so is a probability over 100.
- An activity with neither a contact nor a deal is refused.
- An unknown organisation ID is refused.
- Errors come back as `{"errors": {field: message}}` with status 422 (FRM-2).

**`test_organizations.py`, `test_contacts.py`, `test_deals.py`**

- Create, read, update and list each record.
- A missing ID gives 404.
- The organisation list has contact counts, open deal counts and open value (ORG-1).
- The contact list filters by status (CON-2).
- A contact and a deal save with no organisation.
- A new contact starts as a lead.
- The deal list has the organisation and contact names (DEA-1).
- A new deal goes to the top of its column (PIP-5).
- A deal edit that changes the stage writes one `stage_change` activity on the deal and its main contact (STG-6). Creating a deal writes none.

**`test_move.py`**

- Moving within a column puts the card at the index and renumbers it 0 to n.
- Moving to another column renumbers both columns.
- Moving to another column applies STG-2, STG-4 and STG-6.
- Moving within the same column writes no stage change.
- An index past the end puts the card last.
- Unknown stage or deal is refused.

**`test_activities.py`**

- An activity logged on a deal takes the deal's main contact (ACT-1).
- Timelines are newest first by date, then by when created (ACT-2).
- Editing can't change the links (ACT-3).
- A stage change can't be edited or deleted (DEL-4).
- Marking done and undone works (ACT-5).
- After the deal's main contact changes, old activities stay on the old contact (concern 5).

**`test_deletes.py`**

- Each delete-impact route gives the counts that its delete then carries out (DEL-1 to DEL-3).
- Deleting an organisation keeps its contacts and deals, with no organisation.
- Deleting a contact:
  - removes their contact-only activities;
  - keeps their deal activities, with no contact;
  - leaves their deals with no main contact.
- Deleting a deal removes all its activities, including stage changes.
- A delete that fails part way leaves nothing changed (DEL-5).

**`test_dashboard.py`** (hand-built data, today 2026-11-27)

- Open value and counts, including late (DSH-2).
- Expected revenue (DSH-2).
- Won this month and won over the last 12 months.
- 12 months ending with this month, each with its revenue won and deals won.
- The 3-month average, including the first two months, which have fewer months behind them (DSH-3).
- The win rate, and `null` when nothing has closed (DSH-4).
- The stage blocks' count, value, expected revenue and share (DSH-5).
- Follow-ups are split into overdue and upcoming, and done ones are left out (DSH-7).
- Recent activity: newest first, at most 50, each with its record (DSH-6).
- A deal closed 13 months ago is left out of every figure.

**`test_seed.py`**

- 15 organisations and 40 contacts in the stated status split, with about 8 who have no organisation (SMP-1, SMP-2).
- 30 deals:
  - at least 3 at each stage, worth £3,000 to £60,000;
  - a Won deal this month;
  - exactly 3 late;
  - open deals closing within 4 months (SMP-3).
- About 120 activities, with each deal's stage changes ending at its stage, and about 5 overdue and 6 upcoming follow-ups (SMP-4).
- Two runs on the same day give the same records (SMP-5).
- `python -m app.seed` replaces changed data with the sample data (DAT-3).

**`test_app.py`**

- Starting with no database file creates and seeds it (DAT-2).
- Starting again with an existing file keeps its changes. This stands in for "still there after a restart".
- Foreign keys are on (DAT-1).
- `/api/meta` gives stages, statuses, kinds and today.
- `/api/test/reset` gives 404 unless `VOGO_TEST_MODE=1`.
- `DATABASE_URL` decides which database is used. Both `conftest.py` and `playwright.config.ts` set it to a SQLite file other than `vogo.db`, and a test fails if either ever resolves to `vogo.db` (DAT-4).
- Foreign keys are on, and `DELETE` rules work, through the generic types and constraints, so the same tests can later run against Postgres.

### Frontend unit tests (Vitest)

**`lib/money.test.ts`**

- `£12,500`; `£12,500.50`; `£148.2k` for large headline figures.
- Parsing `12,500`, `12500.5`, `0.01`, `""` and `abc`.

**`lib/dates.test.ts`**

- `27 Nov` in the current year and `27 Nov 2025` otherwise.
- "Today" and "Yesterday".
- Late and follow-up states on the edges: today, 7 days ahead, 8 days ahead.

**`lib/pipeline.test.ts`**

- Grouping keeps the position order.
- Column totals and expected revenue.
- Board totals leave out Won and Lost (PIP-2).
- `moveCard` within a column and across columns updates stage, probability and order, as the backend would.
- Search matches the name, organisation or contact, ignoring case.
- The Late and Closing this month filters.
- `fullIndexForDrop`:
  - a drop at the top;
  - a drop below a visible card with hidden cards after it;
  - a drop at the bottom (PIP-7).

**`lib/sorting.test.ts`**

- Money and dates sort as values.
- Text sorts ignoring case.
- Empty values sort last in both directions (TBL-2).

**`lib/schemas.test.ts`**

- The same cases as the backend's `test_validation.py`, so a form shows the error before it's sent.

**`components/DataTable.test.tsx`**

- Typing in the search box filters the rows.
- Clicking a heading sorts ascending, then descending.
- No matches shows the message and a button that clears the search (TBL-6).
- Row edit and delete buttons don't open the record.

**`forms/DealForm.test.tsx`**

- Choosing a contact fills in an empty organisation, and doesn't replace one already chosen (FRM-3).
- Field errors from the server show under their fields (FRM-2).

### End-to-end tests (Playwright Test, `e2e/`)

Each test starts from fresh sample data and fails on any console error or warning, or any request outside `localhost`.

**`start.spec.ts`** (criterion 1)

- Opening `/` shows the dashboard (DSH-1).
- Every section shows sample data.
- The rail's links go to each section.

**`organizations.spec.ts`** (criteria 2 and 3)

- The table opens sorted by Name (TBL-5) and has the columns in ORG-1.
- "Add" opens the form, and the new organisation appears in the table (TBL-3).
- Search for it by part of its name, ignoring case (TBL-1).
- Sort by Name both ways.
- Edit it from the row's edit button (TBL-4).
- Reload, and the changes are there.
- Click the row to open its page (TBL-4). The page shows its details, notes, contacts and deals, and the contacts and deals link to their pages. Edit and Delete work from the page (ORG-2).
- Delete one: the dialog gives the counts, and its contacts and deals remain with no organisation (DEL-1).

**`contacts.spec.ts`** (criteria 2 and 3)

- The table has the columns in CON-1 and opens sorted by Name (TBL-5).
- Add a lead with no organisation.
- Search for them, and sort by Status.
- Filter by each status, and the filter survives a reload (CON-2).
- Edit the lead to Customer, reload, and the change is there.
- Open a contact and see their details, their organisation (linked), the deals they are the main contact on, and their timeline (CON-3).
- Delete a contact: the counts in the dialog match what's removed (DEL-2).

**`deals.spec.ts`** (criteria 2, 3 and 4)

- The table has the columns in DEA-1 and opens sorted by close date, soonest first (TBL-5).
- Add a deal with no organisation.
- Search for it.
- Sort by Value and by Close date, with deals that have no close date last.
- Late deals have the Late tag (DEA-2).
- Edit the probability by hand, reload, and it's kept (STG-3).
- Open a deal: it shows its details, its stage pill, its organisation and main contact (linked) and its timeline (DEA-3).
- Delete a deal: the dialog gives the number of activities, and they're gone from the contact's timeline too (DEL-3).

**`pipeline.spec.ts`** (criterion 4)

- Six columns in stage order. Each header's count, total value and expected revenue match the deals in it (PIP-1).
- A late deal's card has the Late tag (DEA-2).
- Clicking a card without dragging opens the deal.
- Drag a card from Proposal to Negotiation, with the move request held back by a Playwright route. The column and board totals have already changed while it's held (PIP-4). After it's released, the deals list shows Negotiation and 75% (PIP-3).
- Drag a card to Won: its close date is today, and the open totals drop (PIP-2, STG-4).
- Drag a card to a new place in its own column, reload, and it's still there (PIP-3).
- Drop a card between two cards in another column, reload, and it's still there (PIP-3).
- Move a card with the keyboard: Space, arrow keys, Space (PIP-6).
- Make the server refuse a move (Playwright route intercept): the card goes back and an error toast shows (PIP-4).
- Add a deal from the Qualified column: it's at the top of Qualified (PIP-5).
- Search and the Late filter hide cards, but the totals don't change (PIP-7).
- With a filter on, drag a card into a column with hidden cards, then clear the filter: it sits just below the visible card it was dropped under (PIP-7).

**`activities.spec.ts`** (criterion 5)

- Log a note with a follow-up due tomorrow on a contact with no deals: it appears at the top of their timeline, and under "Next 7 days" on the dashboard (ACT-1, ACT-2).
- Log a call with a follow-up on a deal: it appears at the top of the deal's timeline and of the main contact's timeline (ACT-1).
- Mark it done from the timeline, and it leaves the dashboard (ACT-5).
- Edit and delete a note (ACT-3). A stage-change entry has no edit or delete buttons (DEL-4).
- A drag on the pipeline adds "Moved from ... to ..." to the deal's timeline, to its main contact's timeline and to recent activity (STG-6).

**`dashboard.spec.ts`** (criteria 6 and 7)

- The headline figures match `GET /api/dashboard`, which the page calls once (DSH-2, DSH-8).
- The dashboard's open pipeline and expected revenue equal the pipeline board's open totals. This checks the backend and the frontend against each other.
- Marking a deal Won raises "Won this month" and the win rate (DSH-4).
- A new follow-up due tomorrow appears under "Next 7 days" (DSH-7).
- Mark an overdue follow-up done on the dashboard, and it disappears straight away (ACT-5).
- The chart shows 12 bars and a line (DSH-3).
- The six stage blocks show (DSH-5).
- Clicking a stage block opens the pipeline.
- "See all" lists the recent activity (DSH-6).

**`quality.spec.ts`** (QLT-2, QLT-4)

- At 1280 by 800, nothing overlaps on the dashboard or the pipeline.
- Tabbing through each page shows a visible focus ring.
- A form can be filled in and saved with the keyboard alone.
- Saving shows a confirmation toast, and Escape closes a dialog without saving (FRM-4).
- A missing record ID shows the "doesn't exist any more" message.

**`reset.spec.ts`** (criterion 2)

- Change a record, then run the real seed command (`uv run --directory backend python -m app.seed`, the command behind `npm run seed`) against the test database. Reload, and the sample data is back (DAT-3).

### Checks that aren't automated

- **A fresh start (criterion 1, DAT-5).** In a fresh clone, `npm run dev` installs what it needs, starts both servers and prints the address. Opening that address shows the dashboard with sample data. The end-to-end tests start the servers their own way, so they can't prove this.
- **Screenshots against the mockup.** Phase 8 screenshots the dashboard and the pipeline and compares them with `docs/mockups/mockup-c-workbench.png`, checked by eye (criterion 7).
- **Contrast.** The token pairs used for text are checked once against WCAG AA, and the results are noted in `docs/STATUS.md` (QLT-4).
- **The manual walk-through (criterion 8).** Paul starts the app with `npm run dev` and uses every section and action in Chrome the way a salesperson would, with DevTools open to watch the console. The MVP is done only after this, whatever the tests say.
