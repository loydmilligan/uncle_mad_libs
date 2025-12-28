# Test ID: T01

## Title
Authentication & Registration Flow

## Phase
Phase 1 – Auth, Groups, Story Chat

## Category
Authentication

## Objective
Ensure a new user can register, log in, receive tokens, and reach the authenticated dashboard without manual database changes.

## Prerequisites
1. Backend server running locally (`poetry run uvicorn src.main:app --reload`).
2. Frontend dev server running locally (`npm run dev`).
3. Fresh browser profile via MCP Browser (no cached tokens).

## Automation Hooks
- Backend: `backend/tests/auth/` pytest suite.
- Frontend: `npm run test -- auth`.

## Steps
1. In MCP Browser, open the frontend URL (default `http://localhost:3000`) and click “Register”.
   - Expected: Registration form loads with email/password/role fields.
2. Submit valid email, strong password, and select the `UNCLE_MAT` role.
   - Expected: Backend call succeeds (201), UI shows confirmation or auto-logs in.
3. Log out (if auto-login happened) and log back in with the same credentials.
   - Expected: Successful login, dashboard visible, network tab shows stored access + refresh tokens.
4. Refresh the page.
   - Expected: Session persists via refresh token; user remains authenticated.

## Results
- Status: pending
- Tester:
- RunAt:
- Notes:
