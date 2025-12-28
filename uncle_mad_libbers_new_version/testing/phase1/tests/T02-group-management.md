# Test ID: T02

## Title
Group Creation & Invitation Flow

## Phase
Phase 1 – Auth, Groups, Story Chat

## Category
Groups

## Objective
Verify that an authenticated Uncle Mat can create a group, generate an invite link/token, and a Libber can join via that invitation.

## Prerequisites
1. Complete test T01 successfully (have at least one authenticated Uncle Mat).
2. Backend & frontend servers running.
3. Second browser profile (or MCP Browser tab) with no existing session for Libber signup.

## Automation Hooks
- Backend: `pytest backend/tests/groups/`.
- Frontend: `npm run test -- groups`.

## Steps
1. As the Uncle Mat (profile A), navigate to the “Groups” dashboard and click “Create Group”.
   - Expected: Modal or page prompts for group name; submission returns 201 and displays the new group in list.
2. Generate an invitation (link or code) for the new group.
   - Expected: UI shows shareable token; backend stores pending invitation.
3. In the Libber profile (profile B), register/login selecting `LIBBER`, then open the invitation link or enter the token.
   - Expected: Invitation is accepted, Libber appears in group member list with correct role.
4. Back in profile A, refresh the group page.
   - Expected: Member list shows both Uncle Mat and Libber with statuses “active/accepted”.

## Results
- Status: pending
- Tester:
- RunAt:
- Notes:
