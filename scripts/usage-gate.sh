#!/usr/bin/env bash
#
# Says whether the factory may start agent work that nobody asked for tonight:
# exit 0 means yes, anything else means no. Prints one line saying why.
#
# The factory's agents run on the maintainer's Claude subscription, so every
# run spends the same weekly limit they work with during the day. The night
# shift and the implement-spec chain may only use the first half of it
# (USAGE_LIMIT).
#
# Nothing in GitHub Actions can read that limit. The status line on the
# maintainer's Mac can (`rate_limits.seven_day` in its input), and it copies
# the value into the repository secret CLAUDE_WEEKLY_USAGE (a secret, so that
# GitHub masks it in the logs):
#
#     {"used": 41.2, "resets_at": 1767225600, "seen_at": 1767139200}
#
# `used` is a percentage; `resets_at` and `seen_at` are Unix seconds. The
# value is only as fresh as the last Claude Code session on that Mac, and the
# factory's own runs show up in it only from the next session on. So the gate
# fails closed: no value, a value it cannot read, or one older than
# USAGE_MAX_AGE_HOURS keeps it shut. A value whose window has reset since it
# was seen opens it, because the new window starts from zero.
#
# The percentage never reaches the output: the logs of a public repository are
# public.
#
#     CLAUDE_WEEKLY_USAGE='{"used":12,"resets_at":…,"seen_at":…}' ./scripts/usage-gate.sh
#
set -euo pipefail

limit="${USAGE_LIMIT:-50}"
max_age_hours="${USAGE_MAX_AGE_HOURS:-48}"
now="${NOW:-$(date +%s)}"
value="${CLAUDE_WEEKLY_USAGE:-}"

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

if [ "$now" -ge "$resets_at" ]; then
  echo "open: the weekly window has reset since the usage was last seen."
  exit 0
fi

if jq -en --argjson used "$used" --argjson limit "$limit" '$used < $limit' > /dev/null; then
  echo "open: the weekly usage is below ${limit}%."
  exit 0
fi

echo "closed: the weekly usage is at or above ${limit}%."
exit 1
