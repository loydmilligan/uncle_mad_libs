# Phase 1 Testing Plan

This folder contains manual test cases for the Phase 1 deliverable (Auth, Groups, Story Chat) plus their JSON counterparts for reporting.

## Structure

- `tests/` – Markdown + JSON pairs (T01–T04).
- `../tools/md_to_json.py` – helper script to convert a completed Markdown test result into JSON.

## Workflow

1. Execute the automated suites referenced inside each test (`pytest`, `npm run test`, etc.) to ensure the build is green.
2. Open each Markdown file under `tests/`, follow the MCP Browser instructions, and update the **Results** section (Status/Tester/RunAt/Notes) as you go.
3. Once a test file is filled out, run:

   ```bash
   python uncle_mad_libbers_new_version/testing/tools/md_to_json.py \
     uncle_mad_libbers_new_version/testing/phase1/tests/T01-authentication.md
   ```

   This overwrites/creates the matching `.json` file with your latest results.

4. Commit both files or share them with collaborators/AI agents that need machine-readable outcomes.

## Status Codes

- `pending` – not yet executed.
- `pass` – manual verification succeeded.
- `fail` – manual verification found an issue (detail in Notes).
- `blocked` – cannot run due to environment/external dependency.

Adjust as needed when filling out the **Results** section.
