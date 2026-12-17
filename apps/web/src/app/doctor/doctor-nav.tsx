"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { theme } from "@/lib/doctor-theme";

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
      className={`${theme} border-b border-[#DCEBE8] bg-white`}
    >
      <ul className="mx-auto flex max-w-6xl flex-wrap gap-1 px-2 py-2 sm:px-4">
        {links.map(({ href, label }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className="inline-flex min-h-11 items-center rounded-xl px-3 font-semibold text-[#2F524C] hover:bg-[#F4FAF8] hover:underline aria-[current=page]:bg-[#D8EFEA] aria-[current=page]:text-[#0B5750] sm:px-4"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
