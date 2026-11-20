#!/usr/bin/env bash
# PreToolUse guard for CLAUDE.md "Scope". Exit 2 blocks the tool call; the
# stderr line is shown to Claude as the reason. Fails closed: if a needed
# tool is missing or the input can't be parsed, the call is blocked.
set -uo pipefail

block() { echo "Blocked by guard-paths [$1]: ${2:-}" >&2; exit 2; }

command -v jq >/dev/null 2>&1 || block "fail closed: jq not found"
command -v python3 >/dev/null 2>&1 || block "fail closed: python3 not found"

input=$(cat) || block "fail closed: could not read hook input"
tool=$(jq -er '.tool_name' <<<"$input" 2>/dev/null) || block "fail closed: hook input is not valid JSON or has no tool_name"
path=$(jq -r '.tool_input.file_path // .tool_input.notebook_path // .tool_input.path // ""' <<<"$input" 2>/dev/null) \
  || block "fail closed: could not read tool_input"
[ -z "$path" ] && exit 0

real=$(python3 -I -c 'import os,sys; print(os.path.realpath(os.path.expanduser(sys.argv[1])))' "$path" 2>/dev/null) \
  || block "fail closed: could not resolve path" "$path"

repo="$HOME/verdasense-doctor"
design="$HOME/VerdaSense/design"
memory="$HOME/.claude/projects/-Users-chainamchi-verdasense-doctor/memory"
scratch="/private/tmp/claude-501"

case "$real" in
  "$HOME/WoundSegmenter"|"$HOME/WoundSegmenter/"*) block "no access to ~/WoundSegmenter" "$real" ;;
esac

name=$(basename "$real")
case "$name" in
  .env.example) ;;
  .env*) block "no reading or writing .env files (only .env.example)" "$real" ;;
esac

case "$tool" in
  Edit|Write|MultiEdit|NotebookEdit)
    case "$real" in
      "$repo"/*|"$memory"/*|"$scratch"/*) exit 0 ;;
      "$design"/*.md) [ "$(dirname "$real")" = "$design" ] && exit 0 ;;
    esac
    block "write only in ~/verdasense-doctor and ~/VerdaSense/design/*.md" "$real" ;;
esac
exit 0
