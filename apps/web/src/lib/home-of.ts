import type { AuthUser } from "./types";

/** Where someone starts after logging in. */
export const homeOf = (user: AuthUser) =>
  user.roles.every((role) => role === "patient") ? "/patient" : "/account";
