#!/usr/bin/env bash
#
# Says whether the factory may start an agent now: exit 0 means yes, anything
# else means no. Prints one line saying why.
#
# The factory's agents run on the maintainer's Claude subscription, so every
# run spends the same weekly limit they work with during the day. The factory
# may only use the first half of it (USAGE_LIMIT). Every agent workflow asks
# here before its agent starts, whoever put the label on.
#
# Nothing in GitHub Actions can read that limit. The status line on the
# maintainer's Mac can (`rate_limits.seven_day` in its input), and it copies
# the value into the repository secret CLAUDE_WEEKLY_USAGE (a secret, so that
# GitHub masks it in the logs):
#
#     {"used": 41.2, "resets_at": 1767225600, "seen_at": 1767139200}
#
# `used` is a percentage; `resets_at` and `seen_at` are Unix seconds. The
# value is only as fresh as the last Claude Code session on that Mac: at night
# it stands still while the factory spends. So two rules keep the gate shut:
#
#   - The usage. No value, a value it cannot read, one older than
#     USAGE_MAX_AGE_HOURS, or one at or above USAGE_LIMIT. A value whose
#     window has reset since it was seen counts as zero.
#   - The run budget. USAGE_MAX_RUNS agent runs have started since the value
#     was seen; the next reading from the Mac starts the count again. This is
#     what bounds a night. A run counts unless GitHub skipped or cancelled it,
#     so a refused run counts too: the gate is shut by then anyway.
#
# The percentage never reaches the output: the logs of a public repository are
# public. Counting the runs needs GH_REPO and a GH_TOKEN that may read
# Actions. GATE_RUN_ID, when set, leaves that run and every later one out of
# the count, so runs labelled together are counted in the order they started.
#
#     CLAUDE_WEEKLY_USAGE='{"used":12,"resets_at":…,"seen_at":…}' \
#       GH_REPO=owner/name ./scripts/usage-gate.sh
#
set -euo pipefail

limit="${USAGE_LIMIT:-50}"
max_age_hours="${USAGE_MAX_AGE_HOURS:-48}"
max_runs="${USAGE_MAX_RUNS:-6}"
now="${NOW:-$(date +%s)}"
value="${CLAUDE_WEEKLY_USAGE:-}"

# The workflows that start an agent. The nightly round only puts labels on.
agent_workflows="agent-implement.yml agent-review.yml agent-rework.yml agent-explore.yml agent-implement-spec.yml"

if [ -z "$value" ]; then
  echo "closed: CLAUDE_WEEKLY_USAGE is not set. The status line on the maintainer's Mac sets it."
  exit 1
fi

# One line, three numbers, or nothing at all when the value is not that shape.
# Slurped, so a value holding a second JSON document is not judged by its
# first one alone.
if ! read -r used resets_at seen_at < <(jq -rs '
    select(length == 1) | .[0]
    | select((.used | type) == "number"
       and (.resets_at | type) == "number"
       and (.seen_at | type) == "number")
    | "\(.used) \(.resets_at | floor) \(.seen_at | floor)"' <<< "$value" 2>/dev/null); then
  echo "closed: CLAUDE_WEEKLY_USAGE is not {used, resets_at, seen_at} numbers."
  exit 1
fi

# A seen_at from the future would keep a frozen value fresh for ever.
if [ "$seen_at" -gt "$now" ]; then
  echo "closed: the weekly usage was seen in the future. Check the clock that set it."
  exit 1
fi

if [ $((now - seen_at)) -gt $((max_age_hours * 3600)) ]; then
  echo "closed: the weekly usage was last seen more than ${max_age_hours}h ago."
  exit 1
fi

if [ "$now" -lt "$resets_at" ] \
  && ! jq -en --argjson used "$used" --argjson limit "$limit" '$used < $limit' > /dev/null; then
  echo "closed: the weekly usage is at or above ${limit}%."
  exit 1
fi

# The agent runs GitHub has started since the reading, or queued: anything it
# did not skip or cancel.
count_runs() {
  local since before ids wf total=0
  since="$(jq -rn --argjson t "$seen_at" '$t | todate')"
  before="${GATE_RUN_ID:-9007199254740991}"
  case "$before" in '' | *[!0-9]*) return 1 ;; esac
  for wf in $agent_workflows; do
    ids="$(gh api -X GET --paginate "repos/$GH_REPO/actions/workflows/$wf/runs" \
      -f created=">=$since" -f per_page=100 \
      --jq ".workflow_runs[] | select(.id < $before)
             | select(.conclusion != \"skipped\" and .conclusion != \"cancelled\") | .id")" || return 1
    if [ -n "$ids" ]; then
      total=$((total + $(wc -l <<< "$ids")))
    fi
  done
  echo "$total"
}

if [ -n "${USAGE_RUN_COUNT:-}" ]; then
  runs="$USAGE_RUN_COUNT" # a seam for testing the script without GitHub
elif ! runs="$(count_runs)"; then
  echo "closed: the agent runs since the last reading could not be counted."
  exit 1
fi

if [ "$runs" -ge "$max_runs" ]; then
  echo "closed: ${runs} agent runs have started since the weekly usage was last read, and ${max_runs} may until the next reading."
  exit 1
fi

if [ "$now" -ge "$resets_at" ]; then
  echo "open: the weekly window has reset since the usage was last read; ${runs} of ${max_runs} agent runs used since."
else
  echo "open: the weekly usage is below ${limit}%; ${runs} of ${max_runs} agent runs used since the last reading."
fi
exit 0
