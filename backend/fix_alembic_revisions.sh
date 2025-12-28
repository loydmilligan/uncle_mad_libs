#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"  # ensure we're in backend/
VERS_DIR="alembic/versions"

if [[ ! -d "$VERS_DIR" ]]; then
  echo "ERROR: $VERS_DIR not found. Run this from backend/." >&2
  exit 1
fi

ts="$(date +%Y%m%d_%H%M%S)"
backup_dir="alembic/versions_backup_${ts}"
echo "==> Backing up $VERS_DIR -> $backup_dir"
cp -a "$VERS_DIR" "$backup_dir"

echo
echo "==> BEFORE (revision / down_revision):"
grep -R "^[[:space:]]*revision" -n "$VERS_DIR" || true
grep -R "down_revision" -n "$VERS_DIR" || true

echo
echo "==> Applying rewrites (making IDs consistent with filename prefixes)"
# 001: already fixed in your case, but ensure it's correct
sed -i "s/revision: str = '001'/revision: str = '20251222_001'/" "$VERS_DIR/20251222_001_initial_users_groups.py" 2>/dev/null || true
sed -i "s/revision = '001'/revision = '20251222_001'/" "$VERS_DIR/20251222_001_initial_users_groups.py" 2>/dev/null || true

# 003
sed -i "s/revision: str = '003_madlibs_blanks'/revision: str = '20251223_003'/" "$VERS_DIR/20251223_003_madlibs_blanks.py"
sed -i "s/'002_stories'/'20251223_002'/" "$VERS_DIR/20251223_003_madlibs_blanks.py"

# 004
sed -i "s/revision: str = '004_learning_sessions'/revision: str = '20251223_004'/" "$VERS_DIR/20251223_004_learning_sessions.py"
sed -i "s/'003_madlibs_blanks'/'20251223_003'/" "$VERS_DIR/20251223_004_learning_sessions.py"

# 005
sed -i "s/revision: str = '005_videos'/revision: str = '20251224_005'/" "$VERS_DIR/20251224_005_videos.py"
sed -i "s/'004_learning_sessions'/'20251223_004'/" "$VERS_DIR/20251224_005_videos.py"

# 006
sed -i "s/revision: str = '006_feedback'/revision: str = '20251225_006'/" "$VERS_DIR/20251225_006_feedback.py"
sed -i "s/'005_videos'/'20251224_005'/" "$VERS_DIR/20251225_006_feedback.py"

echo
echo "==> Clearing __pycache__"
find "$VERS_DIR" -type d -name "__pycache__" -prune -exec rm -rf {} + || true
find . -type d -name "__pycache__" -prune -exec rm -rf {} + || true

echo
echo "==> AFTER (revision / down_revision):"
grep -R "^[[:space:]]*revision" -n "$VERS_DIR" || true
grep -R "down_revision" -n "$VERS_DIR" || true

echo
echo "==> Consistency check (expected chain):"
cat <<'EOF'
20251222_001 -> 20251223_002 -> 20251223_003 -> 20251223_004 -> 20251224_005 -> 20251225_006
EOF

echo
echo "==> Optional Alembic graph check (does NOT touch DB): poetry run alembic heads"
if command -v poetry >/dev/null 2>&1; then
  set +e
  poetry run alembic heads
  rc=$?
  set -e
  if [[ $rc -ne 0 ]]; then
    echo "NOTE: alembic heads failed (exit $rc). Paste output above."
    exit $rc
  fi
else
  echo "NOTE: poetry not found; skipping alembic heads check."
fi

echo
echo "DONE. If you want to run migrations next:"
echo "  poetry run alembic upgrade head"
echo
echo "Backup saved at: $backup_dir"
