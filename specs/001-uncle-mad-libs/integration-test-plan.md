# Integration Test Plan and Execution Guide

This plan turns the integration framework into concrete tasks and a repeatable test runbook. It is intentionally explicit so a human tester or an AI agent can execute the same steps.

## Goals

- Validate each handoff artifact between workflow stages.
- Ensure UI and API can pass outputs to the next step without manual fixes.
- Produce a repeatable test sequence for regression checks.

## Task Plan (What to Build)

### Phase 0: Align Contracts and Routes
- [x] Fix `stories-api.md` madlib routes to match backend `/madlibs`.
- [x] Add missing contract files for auth, groups, sessions, submissions, storybooks, notifications.
- [ ] Normalize any remaining endpoint naming in docs (`madlibs` vs `mad-libs`).

### Phase 1: Test Harness Scaffolding
- [ ] Create backend integration test folder: `backend/tests/integration/`.
- [ ] Add API test client utilities (pytest + httpx).
- [ ] Create test fixtures for user/group/story/madlib data.
- [ ] Add a test database config for isolated runs.
- [ ] Create a script to seed demo data for UI flows.

### Phase 2: API Handoff Tests (Contract-Driven)
- [ ] Implement tests from `integration-tests.md` suites A-E.
- [ ] Add negative tests (insufficient blanks, unauthorized access, invalid status).
- [ ] Add async polling helpers for video generation and storybook publish.

### Phase 3: UI Flow Tests (Playwright)
- [ ] Add Playwright E2E test scaffolding in `frontend/tests/e2e/`.
- [ ] Build end-to-end UI checks for:
  - Create Story -> Finalize -> Madlibize -> Submit
  - Libber session -> Submit word -> Complete session
  - Review submissions -> Select final
  - Assemble storybook -> Publish -> Libber view

### Phase 4: CI Execution
- [ ] Add CI job steps to run API integration tests and UI E2E tests.
- [ ] Configure environment variables for test environment.
- [ ] Add artifacts for Playwright videos/screenshots.

---

## Test Execution Guide (How to Run)

### 1) Start Services

From repo root:

```bash
./start-backend.sh
./start-frontend.sh
```

Optional (if using Docker):

```bash
docker-compose up -d
```

### 2) Seed Data (Recommended)

```bash
python backend/scripts/setup_test_users.py
```

If you add a custom seeding script, document it here.

### 3) Manual API Run (Smoke)

Use curl or HTTP client of choice. Example flow:

```bash
# Login
curl -X POST http://localhost:8000/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"uncle@example.com","password":"password"}'

# Analyze story for blanks
curl -X POST http://localhost:8000/v1/madlibs/stories/{story_id}/analyze \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"min_blanks":10,"max_blanks":20,"include_relational":true}'
```

### 4) Backend Integration Tests (pytest)

Once test scaffolding exists:

```bash
cd backend
pytest -q
```

Target a specific suite:

```bash
pytest -q tests/integration/test_madlib_flow.py
```

### 5) Frontend E2E Tests (Playwright)

Once scaffolding exists:

```bash
cd frontend
npm install
npx playwright install
npm run test:e2e
```

### 6) Regression Checklist

- All test suites A-F from `integration-tests.md` pass.
- No broken links between UI steps (next CTA always visible).
- All backend endpoints used by UI are in contracts and implemented.

---

## Required Environment Variables (Test)

Backend:
- `DATABASE_URL` (test database)
- `REDIS_URL`
- `JWT_SECRET`

Frontend:
- `VITE_API_URL=http://localhost:8000/v1`

---

## Deliverables for Completion

- `backend/tests/integration/` with at least one test per handoff.
- `frontend/tests/e2e/` with at least one flow per user story.
- CI config runs tests in isolated environment.

