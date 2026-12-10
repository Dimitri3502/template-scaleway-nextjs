/** Codes renvoyés quand la personne ferme la fenêtre du système : rien à signaler. */
const CANCELLATION_CODES: readonly string[] = ["AUTH_CANCELLED", "REGISTRATION_CANCELLED"];

export function isCancellation(failure: object): boolean {
  return "code" in failure && CANCELLATION_CODES.includes(String(failure.code));
}

export function supportsPasskeys(): boolean {
  return typeof window !== "undefined" && "PublicKeyCredential" in window;
}
