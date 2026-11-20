# Advisor log

One entry per advisor round (CLAUDE.md "Advisor loop"): date, step, verdict,
findings, lint / type / test counts, and what changed.

## 2026-11-21 · Safeguards (before stage 1)

Not an advisor round: owner-specified setup, verified by hand.

- Added `.claude/settings.json` (permissions, Bash sandbox, PreToolUse hook),
  `.claude/hooks/guard-paths.sh` + `test-guard-paths.sh` (20 cases, all pass,
  including fail-closed and `.env.example` cases), the `build-advisor`
  subagent, and the CLAUDE.md "Scope" and "Advisor loop" sections.
- Proofs (all refused as expected): Write to `~/VerdaSense/lib/guard_probe.dart`
  (hook), Read of a `.env` file (permission rule), `git push --force --dry-run`
  (deny rule), `sudo -n true` with sandbox auto-allow on (deny rule).
  `.env.example` stays writable and readable.
- Counts: lint / typecheck / tests not set up yet (stage 1).

### Design-doc changes to make later (no `~/VerdaSense/.git` writes tonight)
- Architecture §2.5 or §1: record "fonts are self-hosted (`next/font/local`),
  no network font fetch" (owner decision, 21 Nov; already in CLAUDE.md).
- Architecture §7: the banned-text list should include "Booked" (decision
  28.1; already in the build-advisor list).
