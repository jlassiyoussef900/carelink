"use client";

import { useAuth } from "@/lib/auth-context";
import { pageTitle } from "@/lib/doctor-theme";

/** "Bonjour Dr Trabelsi" with a title, "Bonjour Amira" without. */
export function Greeting({ title }: { title?: string }) {
  const { user } = useAuth();
  return (
    <h1 className={pageTitle}>
      Bonjour {title ? `${title} ${user?.lastName}` : user?.firstName}
    </h1>
  );
}
