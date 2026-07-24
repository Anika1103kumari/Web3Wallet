/** One-shot: skip locking when leaving the app for system Settings. */
let skipNext = false;

export function skipNextAppLock(): void {
  skipNext = true;
}

export function consumeSkipNextAppLock(): boolean {
  if (!skipNext) {
    return false;
  }
  skipNext = false;
  return true;
}
