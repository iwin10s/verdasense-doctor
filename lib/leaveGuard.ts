/**
 * One app-wide "may I leave?" hook (owner rule: never drop unsaved note text
 * silently). A screen with unsaved work registers a guard; actions that leave
 * the screen outside its own links (the shell's Sign out) call guardedLeave.
 */
type LeaveGuard = (proceed: () => void) => void;

let current: LeaveGuard | null = null;

export function setLeaveGuard(guard: LeaveGuard | null): void {
  current = guard;
}

/** Runs `proceed` now, or asks the registered guard first. */
export function guardedLeave(proceed: () => void): void {
  if (current) current(proceed);
  else proceed();
}
