# Status

The MVP in `docs/plan.md` is built and its automated tests pass. It isn't done until Paul has done the manual walk-through below (success criterion 8).

## Running VOGO OS

You need two things installed:

- **Node.js 24 or later**, from [nodejs.org](https://nodejs.org)
- **uv**, from [docs.astral.sh/uv](https://docs.astral.sh/uv/getting-started/installation/)

Then, from the repo folder:

```
npm run dev
```

The first run installs what it needs. When it's ready, open **http://localhost:5173** in Chrome. Stop it with Ctrl+C.

The data lives in `backend/data/vogo.db`. The first start creates it with the sample data, and every change you make is kept there.

## Resetting to the sample data

```
npm run seed
```

This deletes everything and loads the sample data again, with dates relative to today. Stop `npm run dev` first, or reload the page afterwards.

## Running the tests

```
npm test
```

This runs the Vitest, pytest and Playwright tests in turn. It runs all three even when one fails, and fails if any of them fails. The Playwright tests start their own servers on ports 8001 and 5174, with their own database (`backend/data/vogo-e2e.db`), so they never touch your data and can run while `npm run dev` is open. They use the installed Google Chrome.

To run one kind: `npm run test:unit`, `npm run test:api` or `npm run test:e2e`.

## Checks

- **Contrast (QLT-4).** Every text and background pair passes WCAG AA: ink on paper 16.7, ink on white 18.8, ink on lime 15.9, ink on cyan 11.3, ink on coral 6.4, muted on white 7.1, muted on paper 6.4, muted on the closed columns 5.8, cyan text on white 5.8, coral text on white 6.5, lime text on white 5.2. Lost rows on the board are full strength with their name and value in `--muted`, so they pass too.
- **Screenshots.** The dashboard and pipeline at 1440 by 900 match mockup G. What still differs is the sample data or a choice the spec makes.

## Review of the `mvp` branch (2026-11-28)

The branch was reviewed against `main` with `docs/REVIEW.md`, in three passes: bugs, security, and spec.md/plan.md. No finding was Important. The bugs and security passes found nothing. Another site open in the browser can't change data through the API, because the API refuses requests that aren't JSON. The spec pass found five nits, all now fixed:

1. **Docs out of date after the restyle.** This file still said the screenshots matched mockup C and asked about 60% opacity on Lost cards, which the restyle had removed. This file and `plan.md` also said `npm test` stops at the first failure, but it runs every suite. Fixed in both files.
2. **The Log activity form only checked fields when sent.** FRM-2 asks for errors when a field loses focus too, as the other forms do. It now does (`LogActivityForm.tsx`).
3. **Recent activity showed a fixed 6 entries.** DSH-6 asks for as many as fit, and at least 4. The dashboard now measures the panel and shows as many as fit without scrolling, never fewer than 4 (`ThisWeek.tsx`). With the sample data, the 11 open follow-ups fill the panel first, so at 1440 by 900 it shows 4. A new end-to-end test checks that a taller window shows more.
4. **The page's "today" never refreshed.** Left open past midnight, the page's Late flags disagreed with the server's. `/api/meta` is now fetched again every minute and when the window gets focus (`queries.ts`).
5. **The API took an activity on a deal with any contact.** ACT-1 says it goes to the deal's main contact. The API now refuses another contact with a field error on `contact_id`. Two new pytest tests cover this (`routers/activities.py`).

## Second review of the `mvp` branch (2026-11-28)

The branch was reviewed against `main` again with `docs/REVIEW.md`, leaving out style. Before the fixes, `npm test` passed (60 Vitest, 93 pytest, 55 Playwright tests). No finding was Important, although the first one is borderline. All four are now fixed:

1. **Security: the API answered any Host header.** A request to `/api/contacts` with `Host: attacker.example` returned every contact. A web page could use DNS rebinding (pointing its own domain at 127.0.0.1) to read or change the data while `npm run dev` was running. Vite already checks the host, but uvicorn on port 8000 didn't. The API now only answers `localhost` and `127.0.0.1` (`TrustedHostMiddleware` in `main.py`). New pytest tests check both cases, and the test clients now use `http://localhost`. The earlier check still holds: another site's plain-text POST is refused with 422.
2. **Bug: two quick pipeline drags could undo each other on screen.** If the server refused the first move while the second was still on its way, the rollback restored the board from before the first move, so the second card jumped back too. A reload from the server after the first move had the same effect. Now only the refused card goes back (`undoMove` in `lib/pipeline.ts`), and the board reloads only when no moves are waiting (`Board.tsx`). It has a new Vitest test and a new Playwright test.
3. **Spec: STG-4 didn't say what happens to a close date set in the same edit.** The code keeps the hand-set date, which was only recorded below under decisions. `spec.md` now says so.
4. **Plan: `plan.md` still described mockup C**, with no pointer to the restyle. It now says at the top that `plan-restyle.md` and the spec replace its design parts.

## Decisions made while building

These fill gaps the spec and plan left open:

- A field counts as set by hand in an edit when the request includes it with a different value. So a form that sends back the probability it was given doesn't stop the stage's usual probability being applied (STG-2).
- In the same way, a close date set by hand in the same edit as a move to Won or Lost wins over today (STG-4).
- A deal created straight into Won or Lost with no close date gets today.
- "Closing this month" on the pipeline shows open deals only.
- The Won and Lost blocks on the dashboard count deals closed in the last 12 months, like every other dashboard figure.
- Editing an activity can't include its contact or deal (the API refuses with a field error). Editing or deleting a stage change gives a 409.
- The pipeline's screen reader messages use deal and stage names.

## Notes for later

- The pytest run shows one warning: Starlette suggests `httpx2` in place of `httpx` for its test client.
- `vite build` warns that the bundle is over 500 kB. That doesn't matter for a local app; it may when it's deployed to Render.

## History

- 2026-11-27: `docs/intent.md` refined after an interview. It now covers organizations being optional, what deleting does to linked records, how activities link to records, the usual probability for each stage, close dates on Won and Lost, the dashboard's time windows, Won and Lost columns on the board, required fields and VOGO-flavoured sample data.
- 2026-11-27: `docs/spec.md` written, with the requirements and the design for the MVP. It lists ten concerns at the top, each with an assumed answer for Paul to confirm.
- 2026-11-27: Three mockups of the dashboard and pipeline in `docs/mockups/` (A Ledger, B Signal, C Workbench), each with a screenshot beside it. Paul chose C, Workbench, and `docs/spec.md` now follows it.
- 2026-11-27: `docs/plan.md` written: the files that change, eight phases of work, the risks and the tests that prove each requirement.
- 2026-11-27: The MVP built, phases 1 to 8 of `docs/plan.md`. 91 pytest, 60 Vitest and 49 Playwright tests pass. Waiting on Paul's manual walk-through.
- 2026-11-28: Three more mockups in `docs/mockups/` that keep mockup C's layout but look more professional (D Studio, E Ledger Pro, F Paper), each with a screenshot beside it. The app hasn't been changed to match any of them yet.
- 2026-11-28: Mockup G (`docs/mockups/mockup-g-combined.html`) combines D's sidebar, F's dashboard and E's pipeline, at Paul's request.
- 2026-11-28: `docs/plan-restyle.md` written: how to restyle the app to mockup G, with three questions for Paul, the order of work, risks and the tests that change.
- 2026-11-28: Compared the app with mockup G at 1440 by 900 in Playwright. Two fixes: page headers now line up their buttons with the bottom of the title block, as in G, and pipeline rows are 55px tall, as in G, not 62px (the value and date had picked up the body's 1.45 line height). Everything else that differs is the sample data or a choice the spec makes. `npm test` passes: 60 Vitest, 91 pytest and 54 Playwright tests.
- 2026-11-28: Reviewed the `mvp` branch against `main` with `docs/REVIEW.md` (see "Review of the `mvp` branch" above). Nothing Important. Fixed the five nits. `npm test` passes: 60 Vitest, 93 pytest and 55 Playwright tests.
- 2026-11-28: Second review of the `mvp` branch (see "Second review" above). Nothing Important. Fixed the four findings: the API only answers `localhost` and `127.0.0.1`, a refused pipeline move no longer undoes a later one, and STG-4 and `plan.md` were brought up to date. `npm test` passes: 62 Vitest, 97 pytest and 56 Playwright tests.
- 2026-11-28: Renamed the product from "VOGO CRM" to "VOGO OS" in the app (page title, sidebar logo label, API title) and in the docs. The mockups, the course material and the package names (`vogo-crm`) keep the old name.

## Manual walk-through (criterion 8)

Start the app with `npm run dev` in a fresh state (`npm run seed` first if you've used it), open Chrome with DevTools on the Console tab, and use it as a salesperson would:

1. Dashboard: check the figures look right, hover the chart, mark a follow-up done, open "See all", click a stage block.
2. Pipeline: drag cards between columns and within a column, filter, search, add a deal from a column, move a card with the keyboard (Tab to it, Space, arrows, Space). Reload and check everything stayed put.
3. Deals, Contacts, Organisations: add, search, sort, edit and delete in each table. Open records and follow their links.
4. Log a note, call and email with follow-ups on a contact and on a deal. Edit, delete and mark them done.
5. Stop and restart `npm run dev`, and check your changes are still there. Then run `npm run seed` and check the sample data is back.

The console should stay empty throughout.
