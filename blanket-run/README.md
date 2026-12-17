# Blanket Run — boilerplate

Scaffolding for Winter Hacks 2026, built from `Blanket_Run_Plan.docx`. This is
starting skeleton, not finished product — every file has comments flagging
what's stubbed vs. what's real logic.

## What's actually implemented vs. stubbed

**Real logic (the parts with actual risk of being wrong):**
- `backend/src/handlers/claimBundle.mjs` — the race-safe claim transaction
  (section 4.3). Conditional expressions on both the bundle and request
  writes, inside one `TransactWriteItems` call, with 409 handling that
  distinguishes "bundle already claimed" from "request over-committed."
- `backend/src/lib/needsChange.mjs` + `requests.mjs:update` — the
  needs-change flagging (section 4.4): editing a request bumps its version
  and flags every in-flight bundle against it.
- `backend/scripts/race-test.mjs` — fires two concurrent claims at the same
  bundle over HTTP and asserts exactly one wins. Run this against your
  deployed API before trusting the demo.

**Stubbed / needs real work:**
- Auth is the role-picker fallback (`frontend/src/hooks/useRole.js`), not
  Cognito. Section 4.5/4.2 call for Cognito with a role-picker fallback —
  wire Cognito in and this hook is the only thing that should need to change.
- Frontend forms use raw text inputs for IDs (e.g. collection point ID) —
  marked `TODO(Member C)` to replace with real dropdowns from `GET /places`.
- "Redirect to another open request" in the volunteer needs-change banner
  is a TODO, not implemented — section 4.4 names it as one of three options
  but only Continue/Release have real handlers.
- No tests beyond the race-condition script. No CI.

## Verify before relying on

- The DynamoDB transaction error-handling in `claimBundle.mjs`
  (`TransactionCanceledException` + `CancellationReasons`) was written from
  the spec, not run against a live table — confirm the shape against current
  AWS SDK v3 docs and against `sam local` / LocalStack before the demo.
- `template.yaml` has not been through `sam validate` — check IAM policy
  names and HttpApi event syntax against current SAM docs.

## Layout

```
backend/
  src/handlers/     one file per route group (bundles, requests, claims, places)
  src/lib/          shared ddb client, http helpers, needs-change logic
  scripts/          seed.mjs (demo data), race-test.mjs (concurrency test)
  infra/            raw DynamoDB table defs (reference — template.yaml is what deploys)
  template.yaml     SAM template: API Gateway -> Lambda -> DynamoDB

frontend/
  src/api/client.js     one function per endpoint, all HTTP calls go through this
  src/hooks/usePolling.js   10s polling per MVP scope (no websockets)
  src/hooks/useRole.js      role-picker session (swap for Cognito later)
  src/pages/            CoordinatorView, ShelterView, VolunteerView
```

## Who owns what (matches section 5 of the plan)

| Area | Start here |
| --- | --- |
| **Member A** — Backend/Data | `backend/src/handlers/`, `backend/src/lib/needsChange.mjs`, `backend/scripts/seed.mjs` |
| **Member B** — Volunteer UI | `frontend/src/pages/VolunteerView.jsx` — claim flow, 409 handling, needsReview banner all stubbed in |
| **Member C** — Coordinator/Shelter UI + auth | `frontend/src/pages/CoordinatorView.jsx`, `ShelterView.jsx`, `frontend/src/hooks/useRole.js` |
| **Member D** — Cloud/Integration | `backend/template.yaml`, `backend/infra/dynamodb-tables.json`, `backend/scripts/race-test.mjs` |

## Running it

```bash
# Backend
cd backend
npm install
sam build && sam deploy --guided     # first deploy, creates tables + API
npm run seed                          # after tables exist

# Frontend
cd frontend
npm install
cp .env.example .env.local            # fill in the API Gateway URL from sam deploy output
npm run dev
```

## Day 1 checklist (from section 6 of the plan)

- [ ] AWS account + IAM users for all four + billing alert (Member D)
- [ ] `sam deploy --guided` to create tables + API skeleton
- [ ] Agree on any API contract changes vs. `backend/src/handlers/` as written
- [ ] Run `npm run seed`
- [ ] Everyone: verify as a student on AWS Builder Center
