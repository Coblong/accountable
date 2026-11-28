# Status

The MVP in `docs/plan.md` is built and its automated tests pass. It isn't done until Paul has done the manual walk-through below (success criterion 8).

## Running the VOGO CRM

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

This runs the Vitest, pytest and Playwright tests in turn and stops at the first failure. The Playwright tests start their own servers on ports 8001 and 5174, with their own database (`backend/data/vogo-e2e.db`), so they never touch your data and can run while `npm run dev` is open. They use the installed Google Chrome.

To run one kind: `npm run test:unit`, `npm run test:api` or `npm run test:e2e`.

## Checks

- **Contrast (QLT-4).** Every text and background pair passes WCAG AA: ink on paper 16.7, ink on white 18.8, ink on lime 15.9, ink on cyan 11.3, ink on coral 6.4, muted on white 7.1, muted on paper 6.4, muted on the closed columns 5.8, cyan text on white 5.8, coral text on white 6.5, lime text on white 5.2. The exception is below.
- **Screenshots.** The dashboard and pipeline at 1440 by 900 match mockup C, apart from the dashboard's search box and "Log activity" button, which the spec leaves out.

## For Paul to decide

- **Lost cards at 60% opacity.** The spec asks for this, but it brings their grey text to about 3:1, below AA. They show at full strength on hover. Raising it to 80% would pass.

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

## Manual walk-through (criterion 8)

Start the app with `npm run dev` in a fresh state (`npm run seed` first if you've used it), open Chrome with DevTools on the Console tab, and use it as a salesperson would:

1. Dashboard: check the figures look right, hover the chart, mark a follow-up done, open "See all", click a stage block.
2. Pipeline: drag cards between columns and within a column, filter, search, add a deal from a column, move a card with the keyboard (Tab to it, Space, arrows, Space). Reload and check everything stayed put.
3. Deals, Contacts, Organisations: add, search, sort, edit and delete in each table. Open records and follow their links.
4. Log a note, call and email with follow-ups on a contact and on a deal. Edit, delete and mark them done.
5. Stop and restart `npm run dev`, and check your changes are still there. Then run `npm run seed` and check the sample data is back.

The console should stay empty throughout.
