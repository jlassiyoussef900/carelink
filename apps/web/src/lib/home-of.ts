import { safeNext } from "./safe-next";
import type { AuthUser, Role } from "./types";

/** Where someone starts after logging in. */
export const homeOf = (user: AuthUser) =>
  user.roles.every((role) => role === "patient") ? "/patient" : "/account";

/** The first part of the address of the pages that only one role opens. */
const roleOf: Partial<Record<string, Role>> = {
  patient: "patient",
  doctor: "doctor",
  secretary: "secretary",
  pharmacy: "pharmacist",
  lab: "lab",
  admin: "admin",
};

/**
 * The page asked for before the login, or the user's first page. After a
 * logout, `next` can be a page of the person before, with another role.
 */
export function afterLogin(user: AuthUser, next: string | null): string {
  const path = safeNext(next, homeOf(user));
  const role = roleOf[path.split(/[/?#]/)[1]];
  return role && !user.roles.includes(role) ? homeOf(user) : path;
}
