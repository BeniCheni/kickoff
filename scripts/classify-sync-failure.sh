#!/usr/bin/env bash
# Names which half of a red sync run failed, for the run's summary and its error line.
# sync.yml calls it from each of its jobs, on failure only. DELIVERY and DETAIL are the two
# values finish-sync.sh and gate-post.ts record; PR_NUMBER is the snapshot PR, if one exists.
set -euo pipefail

DELIVERY=${DELIVERY:-}
DETAIL=${DETAIL:-}
PR_NUMBER=${PR_NUMBER:-}

if [ -z "${GITHUB_STEP_SUMMARY:-}" ]; then
  echo "GITHUB_STEP_SUMMARY is not available; cannot record classification details."
  exit 0
fi
case "$DELIVERY" in
  delivery_failed)
    OUTCOME='DELIVERY FAILED'
    DETAIL_TEXT="${DETAIL:-The snapshot is on main, but the Pages request failed; the live site may lag behind main.}"
    ;;
  *)
    if [ "$DELIVERY" = 'merge_unconfirmed' ] || [ -n "$PR_NUMBER" ]; then
      OUTCOME='MERGE UNCONFIRMED'
      DETAIL_TEXT="${DETAIL:-Snapshot PR #${PR_NUMBER} exists but was not seen merged (closed, head moved, or still open after ten minutes); auto-merge may be off.}"
    else
      OUTCOME='DATA FAILED'
      DETAIL_TEXT='Nothing was published: fetch, validation, verify, digest, commit or PR creation failed.'
    fi
    ;;
esac
MESSAGE="${OUTCOME} — ${DETAIL_TEXT}"
{
  echo "## ${OUTCOME}"
  echo
  echo "$MESSAGE"
} >> "$GITHUB_STEP_SUMMARY"
echo "::error title=${OUTCOME}::${MESSAGE}"
