import { user } from "@/database/schema";

export type UserSelect = typeof user.$inferSelect;
export type UserInsert = typeof user.$inferInsert;

export const USER_ROLE = {
  OWNER: "owner",
  ADMIN: "admin",
  TECH: "tech",
  SALES: "sales",
  USER: "user",
  QA: "qa",
  PO: "po",
  PM: "pm",
  FINANCE: "finance",
} as const;

export type UserRole = (typeof USER_ROLE)[keyof typeof USER_ROLE];

const USER_ROLE_VALUES = new Set<string>(Object.values(USER_ROLE));

export function isUserRole(value: string): value is UserRole {
  return USER_ROLE_VALUES.has(value);
}

export const USER_PERMISSION = {
  USERS_READ: "users:read",
  USERS_DELETE: "users:delete",
  CHAT_READ: "chat:read",
  CHAT_WRITE: "chat:write",
} as const;

export type UserPermission = (typeof USER_PERMISSION)[keyof typeof USER_PERMISSION];

const CHAT_PERMISSIONS: UserPermission[] = [USER_PERMISSION.CHAT_READ, USER_PERMISSION.CHAT_WRITE];

export const ROLE_PERMISSIONS: Record<UserRole, UserPermission[]> = {
  [USER_ROLE.OWNER]: [USER_PERMISSION.USERS_READ, USER_PERMISSION.USERS_DELETE, ...CHAT_PERMISSIONS],
  [USER_ROLE.ADMIN]: [USER_PERMISSION.USERS_READ, USER_PERMISSION.USERS_DELETE, ...CHAT_PERMISSIONS],
  [USER_ROLE.TECH]: [USER_PERMISSION.USERS_READ, ...CHAT_PERMISSIONS],
  [USER_ROLE.SALES]: [USER_PERMISSION.USERS_READ, ...CHAT_PERMISSIONS],
  [USER_ROLE.USER]: [USER_PERMISSION.USERS_READ, ...CHAT_PERMISSIONS],
  [USER_ROLE.QA]: [USER_PERMISSION.USERS_READ, ...CHAT_PERMISSIONS],
  [USER_ROLE.PO]: [USER_PERMISSION.USERS_READ, ...CHAT_PERMISSIONS],
  [USER_ROLE.PM]: [USER_PERMISSION.USERS_READ, ...CHAT_PERMISSIONS],
  [USER_ROLE.FINANCE]: [USER_PERMISSION.USERS_READ, ...CHAT_PERMISSIONS],
};

export function hasPermission(role: UserRole, permission: UserPermission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export type UserResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export type DeleteUserInput = {
  id: string;
};


/** A person's profile page, as one viewer sees it. */
export type UserProfile = {
  id: string;
  name: string;
  /** ISO date the account was created. */
  joinedAt: string;
  /** Your own profile only: other people's emails stay private. */
  email: string | null;
  isSelf: boolean;
  /** Groups both of you are in; on your own profile, all your groups. */
  sharedGroups: { id: string; name: string }[];
};
