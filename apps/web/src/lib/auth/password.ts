/** Mirrors the length rule of the server (PasswordRules.cs); the server also refuses very common passwords. */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

export function isLongEnough(password: string): boolean {
  return password.length >= PASSWORD_MIN_LENGTH && password.trim().length > 0;
}
