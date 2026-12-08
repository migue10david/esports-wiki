export const USER_ROLES = ['ADMIN', 'EDITOR', 'USER'] as const;

export type UserRole = (typeof USER_ROLES)[number];
