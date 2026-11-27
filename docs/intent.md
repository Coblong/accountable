# Intent: the VOGO CRM MVP

## Problem

A small business, Vibe On Groove On (VOGO), keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Proposed outcome

The VOGO CRM is a business management system: a sales CRM that will grow into a full Business OS, including ERP. This first version, the MVP, is a complete sales CRM for one person, running on their own computer. Think of it as a private Salesforce that does the everyday CRM essentials really well. It should feel sharp, modern and professional, and be a pleasure to use.

### Five sections

- **Dashboard**, the landing page: how sales are going at a glance. Deals won and revenue won month by month over the last 12 months (up to and including this month), the open pipeline and its expected revenue (each deal's value times its probability of close), a sales funnel showing how much value reaches each stage, recent activity, and the follow-ups that are overdue (due before today) or upcoming (due in the next 7 days). A follow-up can be marked done straight from the dashboard. It should be visually stunning, with at least a line chart, a bar chart and a visual of the pipeline. Which figures each one shows, and how, is the designer's call.
- **Organizations**: the companies we do business with. Open one to see its contacts and deals.
- **Contacts**: the people we deal with, including leads and customers, with a filter by status. Open one to see their organization, if they have one, and a timeline of everything that has happened with them.
- **Deals**: the potential sales, with each one's stage, value and close date. Open one to see its details and its timeline. A deal still open after its expected close date stands out, in the table and on its pipeline card.
- **Pipeline**: the deals as cards on a board, one column for each of the six stages, including Won and Lost. Drag a card to another column to change the deal's stage, or within a column to change its place; a card can be dropped anywhere in a column, and it stays where it was dropped. A new deal can be added straight into a column, at that stage. The board shows the total value and expected revenue of the deals still open, each column shows its own, and the figures change as soon as a card moves. The Won and Lost columns show their own totals, but they don't count towards the board's open totals.

Every table has a search box, columns you can sort by clicking their headings, a way to add a new record, and edit and delete on each row. That's how we add a new deal, a new lead or a new customer. Deleting asks first, and says what will happen to the records linked to the one being deleted, with counts:

- Deleting an organization keeps its contacts and deals; they're left with no organization.
- Deleting a contact deletes the activities logged on that contact, and leaves any deals they were the main contact on with no main contact. Activities logged on those deals stay on the deals.
- Deleting a deal deletes its activities, including its stage-change entries.

From any contact or deal you can log an activity (a note, call or email) and give it a follow-up date. An activity logged on a contact belongs to that contact. An activity logged on a deal belongs to the deal and to its main contact, if it has one, so it shows on both timelines. A follow-up shows on the dashboard as a task until it's marked done, which can be done from the dashboard or from the timeline. Activities can be edited and deleted too. When a deal moves to another stage, including Won or Lost, an entry such as "Moved from Proposal to Negotiation" appears in its timeline and in the dashboard's recent activity by itself.

### Four kinds of record

- **Organization**: a company we do business with. Name, website, industry and notes. An organization has many contacts and many deals. Only the name is required.
- **Contact**: a person we deal with. Name, email, phone, job title, the organization they belong to, and a status (lead, qualified or customer). The organization is optional, because VOGO often deals with founders before they have a company. A lead is a contact with the lead status, so there's no separate list of leads. Name and status are required.
- **Deal**: a potential sale. Name, the organization and the main contact it is with (both optional), its stage (New, Qualified, Proposal, Negotiation, Won or Lost), its value in pounds sterling, its probability of close, and its expected or actual close date. Name, stage and value are required.
  - Each stage has a usual probability of close: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%. A deal takes its new stage's probability when it moves; a probability set by hand is kept until the stage changes.
  - When a deal moves to Won or Lost, its close date becomes today, the actual close date. It can still be edited by hand. A deal moved back to an open stage keeps its date for the user to change.
  - A deal with no close date is never late.
- **Activity**: something that happened, or needs to happen, with a contact or deal. Type (note, call or email), the contact and/or deal it relates to, a description and when it happened, and optionally a follow-up date and whether it's done. Type, description and date are required.

Emails and websites are checked for a sensible format when they're given.

### Sample data

The VOGO CRM comes with realistic, fictional sample data in VOGO's world, so every screen looks alive the first time it starts: around 15 organizations (mostly software start-ups, across several industries), around 40 contacts at every status (some of them founders with no company yet), around 30 deals at every stage with names like "MVP build" or "Fractional CTO retainer" (including deals won and lost over the past 12 months, deals expected to close in the months ahead and a few running late), and activities with some follow-ups due in the next week and some overdue.

### Look and feel

The look follows VOGO's brand guidelines, which take priority over any general design guidance. The MVP is light mode, designed for a laptop or desktop screen.

## Affected users and systems

- One salesperson, using the VOGO CRM on their own computer every day. The rest of the sales team joins later.
- No other systems are involved yet.

## Constraints

- The technology in `docs/TECH_STACK.md`.
- It runs locally with one documented command that works on Mac, Linux and Windows, and needs no internet connection to use.
- Every change is kept: it's still there after a browser refresh, and every time the app starts it shows every change made before.
- One documented command resets the data to the sample data, to start again from scratch.
- Not in the MVP: sign-in, user accounts or several users; a dark mode or a layout for phones; AI features; email, calendar or phone integrations; currencies other than pounds sterling; reports beyond the dashboard; tags or custom fields; changing the pipeline stages or their usual probabilities; importing or exporting data; VibeOn and GrooveOn offer types on deals.

## Success criteria

1. Someone non-technical can start the VOGO CRM with the one documented command, open it in a browser and land on the dashboard, with sample data on every screen.
2. Organizations, contacts (leads, qualified contacts and customers) and deals can each be added, found by searching, sorted, edited and deleted from their tables, and every change is still there after a refresh and after a restart. A contact or deal can be saved without an organization. Deleting asks first, says what will happen to linked records, and then does exactly that. The reset command brings back the sample data.
3. Contacts can be filtered by status, and each record's page shows the records it's linked to.
4. Dragging a deal to another column on the pipeline changes its stage and its probability of close, and the deals list shows both. Dragging it to Won or Lost sets its close date to today. A card dropped anywhere in a column, including higher or lower in its own column, stays there after a refresh. The board's and the columns' totals and expected revenue change as soon as the card moves, and Won and Lost deals aren't counted in the open totals. A deal added in a column starts at that stage, and late deals stand out.
5. An activity or follow-up logged on a contact or deal appears in its timeline, newest first, and so does an entry for each change of stage. One logged on a deal also appears on its main contact's timeline. Follow-ups show on the dashboard as upcoming (next 7 days) or overdue until they're marked done, from the dashboard or the timeline.
6. The dashboard's figures match the data, and they reflect a deal marked won or a new follow-up.
7. Every screen is sharp, modern and professional, and follows the brand. The dashboard is visually stunning, with a line chart, a bar chart and a visual of the pipeline.
8. Before it's called done, someone has used it end to end in a real browser, the way a salesperson would: every section and every action above, each screen checked by eye, with no errors in the browser's console. Passing tests is necessary, but it isn't enough.

## Open questions

- Sign-in, several people sharing the same data, and a record of who did what are for a later intent.
- Making the VOGO CRM available to people beyond the computer it runs on is for later too.
- VOGO-specific changes to consider later: each deal is either a VibeOn fixed-price build or a GrooveOn ongoing retainer, which may need an offer type, recurring revenue for retainers, and dashboard figures split by offer. (Founders without a company are already handled in the MVP, since the organization is optional.)
