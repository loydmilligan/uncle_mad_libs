# Test ID: T04

## Title
Story Chat & Finalization Flow

## Phase
Phase 1 – Auth, Groups, Story Chat

## Category
Story Creation

## Objective
Validate that an Uncle Mat can start a chat session, converse with the AI, auto-save drafts, and finalize the story so it is ready for metadata parsing.

## Prerequisites
1. Uncle Mat + Libber in same group (tests T01–T03 complete).
2. OpenRouter settings configured.
3. Sample prompt ideas for testing (e.g., “Create a tale about two siblings who befriend a river dragon”).

## Automation Hooks
- Backend: `pytest backend/tests/stories/`.
- Frontend: `npm run test -- story`.

## Steps
1. As Uncle Mat, open the Story workspace and click “Start New Story”.
   - Expected: AI chat tab appears with empty history and story metadata sidebar.
2. Send an initial story concept message.
   - Expected: Request hits backend, OpenRouter responds, assistant message renders, and auto-save logs entry (check backend logs).
3. Continue conversation until satisfied; verify draft auto-saves by refreshing mid-chat.
   - Expected: After refresh, chat history and story text restore from saved draft.
4. Click “Finalize Story”.
   - Expected: Story moves to finalized state, metadata generation button becomes enabled for next phase, entry appears in drafts/final list.

## Results
- Status: pending
- Tester:
- RunAt:
- Notes:
