# Test ID: T03

## Title
OpenRouter Settings & Model Selection

## Phase
Phase 1 – Auth, Groups, Story Chat

## Category
Settings / Integrations

## Objective
Confirm that an Uncle Mat can store an encrypted OpenRouter API key, choose models per interaction type, and that the backend uses those settings for chat calls.

## Prerequisites
1. Uncle Mat account with an existing group (from T02).
2. Valid OpenRouter API key (real or sandbox).
3. Backend logs visible (terminal window) to confirm model usage.

## Automation Hooks
- Backend: config/service unit tests under `backend/tests/settings/`.
- Frontend: `npm run test -- settings`.

## Steps
1. Navigate to the “Settings” page as the Uncle Mat and locate the OpenRouter configuration form.
   - Expected: Inputs for API key and dropdowns for each interaction type (`story_chat`, `metadata_parser`, etc.).
2. Enter the API key, select models for each dropdown, and save.
   - Expected: Save succeeds; confirmation toast appears; backend logs encrypted storage event (without revealing key).
3. Trigger a quick test call (e.g., click “Test Connection” or send a short chat message).
   - Expected: Backend request to OpenRouter uses the selected model (confirm via logs or request inspector).
4. Refresh the page.
   - Expected: Dropdowns show previously selected models; API key field indicates it is stored (without re-displaying raw key).

## Results
- Status: pending
- Tester:
- RunAt:
- Notes:
