# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Direction: this becomes VOGO OS

Paul is working through the course to build VOGO OS, a CRM that grows into a business operating system, for his own agency, Vibe On Groove On (VOGO). Accountable is the course's starting point. The docs will be adapted to VOGO step by step as the course goes on, so don't make large changes ahead of that.

When working on this project, keep VOGO in mind:

- VOGO sells to software founders, often before they have a company. There are two offers: VibeOn, a fixed-price build, and GrooveOn, an ongoing fractional leadership retainer.
- Prices are in pounds sterling.
- The business documents, prospects and brand assets are in `/Users/paulcobley/dev/vogo`. Read them for context, but don't change them from here.
- `vogo-saas`, in that folder, is a separate portal for VOGO's clients. VOGO OS is Paul's own internal tool.
- `docs/intent.md` and the brand skill in `.claude/skills/brand/SKILL.md` now describe VOGO OS. Other course material still talks about Accountable. Where it differs from VOGO, point that out.

## Where to find things

- `docs/intent.md`: what we're building
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far

## Testing

Run `npm test` from the repo root. It runs every suite in turn and exits non-zero if any of them fail:

- `npm run test:unit`: frontend unit tests (Vitest)
- `npm run test:api`: backend tests (pytest)
- `npm run test:e2e`: end-to-end tests (Playwright). These start their own servers on ports 8001 and 5174. If a run fails with "already used", a server from an earlier run is still on one of those ports. Stop it and run the tests again.

Run `npm test` before you call a piece of work finished, and make sure it passes.

Update `docs/STATUS.md` when you finish a piece of work
