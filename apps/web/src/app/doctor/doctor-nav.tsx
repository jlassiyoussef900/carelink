"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

const links = [
  { href: "/doctor/dashboard", label: "Rendez-vous" },
  { href: "/doctor/availability", label: "Mes horaires" },
  { href: "/doctor/profile", label: "Mon profil" },
] as const;

export function DoctorNav() {
  const pathname = usePathname();
  const { user } = useAuth();
  if (!user?.roles.includes("doctor")) return null;

  return (
    <nav
      lang="fr"
      aria-label="Espace médecin"
      className="border-b border-slate-200 bg-white text-slate-900"
    >
      <ul className="mx-auto flex max-w-5xl gap-5 px-4 text-sm">
        {links.map(({ href, label }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className="block border-b-2 border-transparent py-3 hover:text-teal-800 aria-[current=page]:border-teal-700 aria-[current=page]:font-medium"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
