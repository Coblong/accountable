# Plan: restyling the VOGO CRM to mockup G

The MVP follows mockup C (Workbench). Paul found C a little cartoony and chose a calmer combination, **mockup G** (`docs/mockups/mockup-g-combined.html`, with its screenshot beside it). G takes its sidebar from mockup D, its dashboard from mockup F and its pipeline from mockup E.

This plan changes how the app looks. It doesn't change what the app does or what the API returns. No backend code changes. G only shows the dashboard and the pipeline; the tables, record pages, dialogs and toasts keep their current layout and pick up the new tokens and buttons.

## What changes, at a glance

| Area | Now (mockup C) | After (mockup G) |
| --- | --- | --- |
| Sidebar | 88px icon rail, labels under icons | 200px, icon and label side by side, lime block on the current page, today's date at the bottom |
| Primary button | Lime fill | Ink fill, paper text. Lime is kept for the current page in the sidebar. |
| Page padding and title | 24px 28px, title 28px | 30px 36px, title 26px |
| Headline figures | One white panel, four cells, Agdasima 40px | No panel: figures straight on the paper, Agdasima 46px |
| Revenue chart | Pale lime bars with ink outlines, lime this month, 3px ink line with dots | Flat warm grey bars (`#D9D5C8`), this month in ink, dashed 2px ink average line, no dots |
| Pipeline by stage | Six arrow blocks, Won lime and Lost coral fills | Six rows of horizontal bars, sized against the largest stage. Open stages ink, Won lime, Lost coral, with a line between open and closed. |
| This week | Full-height white column on the right of the page | A white panel in the dashboard grid, beside the chart and stage panels |
| Late and Overdue | Solid coral tags | Coral text: "Late · 21 Nov", "Overdue · 20 Nov" |
| Pipeline header | Open and expected totals beside the title | Under the title: "£401,500 open · £166,600 expected · 16 deals" |
| Column header | Name and count chip, value, cyan share bar | Name, then "5 deals · 10%", then value on the left and expected on the right. No share bar. |
| Cards | Paper cards with gaps between them | Rows in a white column, split by thin lines. Won and Lost columns are `#FAF8F3`. |
| Lost cards | 60% opacity | Full opacity, with the name and value in `--muted` |
| Card being dragged | White, tilted 1.5 degrees, hard shadow | White, hard shadow, no tilt |

## Questions for Paul

Each has the answer this plan assumes. If Paul answers differently, change the spec first, then the affected phase.

1. **Recent activity on the dashboard.** G's "This week" panel only shows follow-ups and a link to Activity, but DSH-6 asks for the newest activities on the dashboard. *Assumed:* keep a "Recent activity" group (at least 4 entries, with "See all") under the follow-ups, as in D. The panel scrolls on its own if it's too long.
2. **Late and Overdue as text, not tags.** DEA-2 says "a coral Late tag". *Assumed:* use the G style everywhere a tag is used now: pipeline rows, the deals table, deal pages, timelines and This week. The word is still shown, so colour isn't the only sign. DEA-2 is reworded to "shows Late in coral beside its close date".
3. **The primary button turns ink.** The brand skill allows lime ("main call to action") or ink ("primary button"). *Assumed:* ink everywhere, as in G, so lime only marks the current page and this month's figures. The delete dialog's coral button stays.

## Files that change

| File | Change |
| --- | --- |
| `docs/spec.md` | Part 2 rewritten for G: chosen mockup, layout, tokens, type, buttons, tags, dashboard and pipeline sections. DEA-2 reworded. |
| `frontend/src/styles/tokens.css` | `--line` becomes `#EBE7DC`. New `--bar` (`#D9D5C8`), `--closed` becomes `#FAF8F3`, new `--nav-text` (`#CFCCC2`, sidebar links on ink), `--cyan-tint` becomes `#EEF9FC`. `--lime-tint` is removed. |
| `frontend/src/styles/global.css` | Sidebar, page, button, dashboard and pipeline sections rewritten. `.tag` replaced by `.flag`. `.kstrip`, `.flow` and the share-bar rules are removed. |
| `frontend/src/components/Rail.tsx` | Wider layout with labels beside icons, plus a footer with today's date from `useMeta()` |
| `frontend/src/components/Button.tsx` | `primary` becomes ink with paper text |
| `frontend/src/components/Pill.tsx` | `Tag` becomes `Flag`, rendering `<span class="flag">Late · </span>` before the date |
| `frontend/src/lib/dates.ts` (+ test) | `sidebarDate("2026-11-27")` returns `"Fri 27 Nov 2026"` |
| `frontend/src/pages/dashboard/DashboardPage.tsx` | Grid layout: chart and stages on the left, This week on the right. The subtitle becomes "The *week* at a glance", since the date is in the sidebar. |
| `frontend/src/pages/dashboard/HeadlineFigures.tsx` | Class `kpis`, no panel |
| `frontend/src/pages/dashboard/RevenueChart.tsx` | New fills, no outline, dashed line with `dot={false}` (keep `activeDot` for hover), three-item legend |
| `frontend/src/pages/dashboard/StageBlocks.tsx` | Renamed `StageBars.tsx`. Each row is still a `Link` to `/pipeline` with `data-testid="stage-block-{stage}"` and the same accessible label. |
| `frontend/src/pages/dashboard/ThisWeek.tsx` | Becomes a panel inside the grid, with flagged dates |
| `frontend/src/pages/pipeline/PipelinePage.tsx` | Totals line under the title |
| `frontend/src/pages/pipeline/Column.tsx` | New header layout. The count keeps its own span with `data-testid="column-count"`, so it can be read on its own. The stage's usual probability comes from `useMeta()`. |
| `frontend/src/pages/pipeline/DealCard.tsx` | Row styling, Lost muted rather than faded, no tilt. Keep the `overlay-frame` wrapper; dnd-kit still measures it. |
| `frontend/src/pages/deals/DealsPage.tsx`, `deals/DealPage.tsx`, `RecordParts.tsx`, `components/Timeline.tsx` | `Tag` to `Flag` |
| `e2e/*.spec.ts` | Selectors and expectations listed under "Proof" |
| `docs/STATUS.md` | History line, contrast results, and the Lost-card item removed from "For Paul to decide" |

## Order of work

Run `npm run test:unit` after each phase and `npm test` at the end of phases 4, 5 and 7. Keep `npm run dev` open and look at each page as it changes.

### Phase 1: Spec

Answer the three questions, then update Part 2 of `docs/spec.md` and DEA-2 to describe G. From then on, the spec wins over the mockup, as before.

### Phase 2: Tokens, buttons and flags

1. Update `tokens.css`.
2. Make the primary button ink. Hover lightens it slightly (`#2A2A38`), with no shadow. Secondary stays white.
3. Replace `Tag` with `Flag` in the six places it's used, and add `.flag` (coral text, weight 400, inherits the date's font).
4. Page padding 30px 36px, title 26px. Buttons, search box and segmented controls 38px high.
5. Check every page in the browser. Nothing should have moved apart from the colours, buttons and flags.

### Phase 3: Sidebar

1. `Rail.tsx`: 200px wide, logo 70px, each link a 38px row with an 17px icon and the label in 13px. The current link is a lime block with ink text in Poppins 700; the others use `--nav-text`.
2. The footer at the bottom shows "Today" and the date in Agdasima 18px, from `useMeta().data.today` through `sidebarDate()`. It shows nothing while meta loads.
3. Links keep their accessible names, so the start test still finds them.

### Phase 4: Dashboard

1. `DashboardPage.tsx`: header, then the headline figures, then a grid of `1fr 360px` columns and `1fr auto` rows. The chart goes top left, the stages bottom left, and This week takes the right column across both rows. Give each panel an explicit `grid-column` and `grid-row`; when the mockup relied on auto-placement, This week landed in the wide column.
2. `HeadlineFigures.tsx`: four columns with a 32px gap, label, 46px figure and context line. Keep the testids.
3. `RevenueChart.tsx`: bars `--bar`, this month `--ink`, no stroke, `maxBarSize` 26, 2px corners on top. The average line is 2px ink with `strokeDasharray="5 4"`, no dots, and a dot on hover. Update the legend. The tooltip is unchanged.
4. `StageBars.tsx`: one row per stage with columns of 96px, 1fr, 90px and 130px: name, bar, value in Agdasima 18px, and "5 deals · £7.9k exp." or "4 deals, 12 months". Bar widths are relative to the largest stage value. A 1px line sits above Won. Rows highlight on hover and show the focus ring.
5. `ThisWeek.tsx`: a white panel, "This week" title with an "Activity" link, then Overdue, Next 7 days and Recent activity (question 1). Follow-up rows: checkbox, description in Poppins 400, record in `--cyan-text`, then the date with its flag.
6. Check at 1440 by 900 against `mockup-g-combined.png`, and at 1280 by 800.

### Phase 5: Pipeline

1. `PipelinePage.tsx`: title, with the totals line under it in `--muted`, amounts in Agdasima 18px ink. The toolbar is unchanged apart from the button colour.
2. `Column.tsx`: white column (Won and Lost `--closed`). Header line one: stage name in the small-label style (Won and Lost keep their lime and coral pills) and "5 deals · 10%" in Agdasima `--muted`. Line two: value in Agdasima 21px, expected in Agdasima 14px `--muted` on the right.
3. `DealCard.tsx`: a row with a 1px `--line` divider above it, padding 9px 12px, no fill of its own. Name in Poppins 700 (two lines at most), value Agdasima 16px, organisation and date below. Lost rows: name and value in `--muted`. Hover: paper background.
4. Dragging: the overlay is white with the hard shadow and 4px corners, and no rotation. The placeholder is the dashed `--cyan-text` slot on `--cyan-tint`. The "Add deal" row gets a divider above it, like the rows.
5. Check keyboard moves (PIP-6) by hand as well as in the tests. That was where the last styling change broke things.

### Phase 6: The rest of the app

Go through Deals, Contacts, Organisations, each record page, the Activity page, every dialog, the toasts and the empty and loading states. Fix anything that looks out of place with the new tokens; G doesn't cover these, so the aim is consistency rather than new layouts. Loading skeletons on the dashboard and the pipeline need the new shapes.

### Phase 7: Checks and sign-off

1. Contrast for every new pair (see "Proof").
2. Screenshots at 1440 by 900 of the dashboard, the pipeline and a card mid-drag, compared with mockup G. Also at 1280 by 800.
3. Full `npm test`.
4. Update `docs/STATUS.md`.

## Risks

- **Narrow columns at 1280 wide.** The wider sidebar leaves each open column about 150px wide at 1280. "£111,500" and "£27,875 exp." may not fit on one header line, and the QLT-2 test fails if anything spills. If it does, put the expected figure on its own line below the value at that width.
- **Keyboard and pointer dragging.** Moving from gapped cards to touching rows changes the boxes dnd-kit measures, and dropping the tilt changes the overlay. The pipeline tests cover drags within and between columns, with filters, and from the keyboard. Run them early in phase 5.
- **This week getting long.** Three groups in one panel can overflow the grid. The panel must scroll on its own rather than stretch the page.
- **Recharts details.** `dot={false}` removes the dots the chart test counts. Check the dashed line still renders as one `.recharts-line-curve`, and that hover still shows a dot and the tooltip.
- **Ink buttons next to ink segmented controls.** On the pipeline toolbar, the selected filter and the Add button are both ink. In G that reads fine because the button has a plus and sits apart. Keep the 10px gap.

## Proof

### Tests that change

| Test | Change |
| --- | --- |
| `e2e/dashboard.spec.ts`, chart (DSH-3) | This month's fill is `#11111b`, the others `#d9d5c8`. Replace the 12-dot count with a check that the line has a `stroke-dasharray`. |
| `e2e/pipeline.spec.ts`, Late (DEA-2) | Look for `.flag` with text "Late" instead of `.tag`. Still three on the board. |
| `e2e/deals.spec.ts`, Late in the table (DEA-2) | Unchanged if it matches on text. Check it passes. |
| `e2e/quality.spec.ts`, 1280 by 800 (QLT-2) | Use `.kpis > div` and `.stage-row` in place of `.kstrip > div` and `.flow .st`. Check the chart panel's right edge is left of the This week panel. Keep the `.ch` overflow check. |
| `e2e/activities.spec.ts` | Unchanged; check the overdue follow-up still passes with the flag. |

### Tests to add

- **Vitest:** `sidebarDate()` formats `2026-11-27` as `Fri 27 Nov 2026`.
- **Playwright, sidebar:** with `VOGO_TODAY` pinned, the sidebar shows the server's date. The current page's link has the lime background, and the others don't.
- **Playwright, dashboard (DSH-6):** the dashboard still lists at least 4 recent activities, with "See all".
- **Playwright, Lost rows:** a Lost row's computed `opacity` is 1. Its name's colour is `--muted`.
- **Playwright, buttons:** "Add deal" on the dashboard has an ink background.

### Checks by hand

- **Contrast (QLT-4).** `--nav-text` on ink, ink on lime (the current link), muted on `--closed`, coral text on white and on `--closed`, muted on paper (the pipeline totals line and figure context). All must pass AA. With Lost rows at full opacity, the old Lost exception goes away.
- **Screenshots.** Dashboard and pipeline at 1440 by 900 against `mockup-g-combined.png`, and at 1280 by 800.
- **Walk-through.** Dragging with the mouse and the keyboard, the filters, marking a follow-up done from This week, and clicking a stage row.
