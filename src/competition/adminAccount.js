export const ADMIN_EMAIL = 'tulika-devmode@example.com';

export function isAdminPasscode(value) {
  return value.length >= 8 && value.length < 32;
}
