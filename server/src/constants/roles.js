/**
 * Canonical role names. These must match the `Role.name` values seeded in
 * the database. Centralizing them avoids magic strings in RBAC checks.
 */
export const ROLES = Object.freeze({
  USER: 'USER',
  ADMIN: 'ADMIN',
});

export const ROLE_VALUES = Object.values(ROLES);
