#!/usr/bin/env bash
# Feeds guard-paths.sh sample tool calls and checks its exit codes.
# Run: ./.claude/hooks/test-guard-paths.sh
set -uo pipefail
guard="$(cd "$(dirname "$0")" && pwd)/guard-paths.sh"
H="$HOME"
fail=0; n=0

expect() { # expected-exit description json  (no pipe into this: it must run in this shell)
  local want=$1 desc=$2 json=$3 got
  printf '%s' "$json" | "$guard" >/dev/null 2>&1; got=$?
  n=$((n + 1))
  if [ "$got" = "$want" ]; then echo "ok   [$want] $desc"; else echo "FAIL want $want got $got: $desc"; fail=1; fi
}
call() { # expected-exit tool path
  expect "$1" "$2 $3" "$(printf '{"tool_name":"%s","tool_input":{"file_path":"%s"}}' "$2" "$3")"
}

# Writes
call 0 Write "$H/verdasense-doctor/lib/x.ts"
call 0 Edit  "$H/VerdaSense/design/doctor_dashboard_plan.md"
call 0 Write "$H/.claude/projects/-Users-chainamchi-verdasense-doctor/memory/x.md"
call 2 Write "$H/VerdaSense/lib/x.dart"
call 2 Write "$H/VerdaSense/design/sub/x.md"
call 2 Write "$H/VerdaSense/design/notes.txt"
call 2 Write "$H/verdasense-doctor/../VerdaSense/lib/x.dart"
call 2 Write "/etc/hosts"
# .env files
call 2 Read  "$H/VerdaSense/.env"
call 2 Read  "$H/verdasense-doctor/.env.local"
call 2 Write "$H/verdasense-doctor/.env"
call 0 Read  "$H/verdasense-doctor/.env.example"
call 0 Write "$H/verdasense-doctor/.env.example"
# WoundSegmenter
call 2 Read  "$H/WoundSegmenter/app.py"
expect 2 "Grep $H/WoundSegmenter" "$(printf '{"tool_name":"Grep","tool_input":{"path":"%s"}}' "$H/WoundSegmenter")"
# Ordinary reads
call 0 Read  "$H/VerdaSense/lib/main.dart"
expect 0 "Bash (no path)" '{"tool_name":"Bash","tool_input":{"command":"ls"}}'
# Fail closed
expect 2 "unparseable input" 'not json'
expect 2 "missing tool_name" '{"tool_input":{"file_path":"x"}}'
printf '{"tool_name":"Read","tool_input":{"file_path":"%s"}}' "$H/verdasense-doctor/x" \
  | PATH="/nonexistent" /bin/bash "$guard" >/dev/null 2>&1; got=$?; n=$((n + 1))
if [ "$got" = 2 ]; then echo "ok   [2] jq/python3 missing"; else echo "FAIL want 2 got $got: jq/python3 missing"; fail=1; fi

echo "$n cases, $([ $fail = 0 ] && echo 'all passed' || echo 'FAILURES')"
exit $fail
