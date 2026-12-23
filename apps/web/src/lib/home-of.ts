import { safeNext } from "./safe-next";
import type { AuthUser, Role } from "./types";

/** The first page of each role. With several roles, work comes first. */
const homes: [Role, string][] = [
  ["doctor", "/doctor/dashboard"],
  ["secretary", "/secretary"],
  ["pharmacist", "/pharmacy"],
  ["lab", "/lab"],
  ["clinic", "/clinic"],
  ["admin", "/admin"],
  ["patient", "/patient"],
];

/** Where someone starts after logging in. */
export function homeOf(user: AuthUser): string {
  // "Mon compte" tells a new doctor to fill in their profile first.
  if (user.roles.includes("doctor") && !user.hasDoctorProfile) {
    return "/account";
  }
  return homes.find(([role]) => user.roles.includes(role))?.[1] ?? "/account";
}

/** The first part of the address of the pages that only one role opens. */
const roleOf: Partial<Record<string, Role>> = {
  patient: "patient",
  doctor: "doctor",
  secretary: "secretary",
  pharmacy: "pharmacist",
  lab: "lab",
  clinic: "clinic",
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
