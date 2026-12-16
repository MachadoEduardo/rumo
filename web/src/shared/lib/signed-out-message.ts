const STORAGE_KEY = "rumo:signed-out-message";

/** Signing out ends in a full page load, so the message has to survive it. */
export function leaveSignedOutMessage(message: string): void {
  sessionStorage.setItem(STORAGE_KEY, message);
}

export function takeSignedOutMessage(): string | null {
  const message = sessionStorage.getItem(STORAGE_KEY);
  sessionStorage.removeItem(STORAGE_KEY);
  return message;
}
