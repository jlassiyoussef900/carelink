"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { theme } from "@/lib/doctor-theme";

const doctorLinks = [
  { href: "/doctor/dashboard", label: "Rendez-vous" },
  { href: "/doctor/calendar", label: "Calendrier" },
  { href: "/doctor/follow-ups", label: "Suivis et patients" },
  { href: "/doctor/patients", label: "Dossiers partagés" },
  { href: "/doctor/availability", label: "Mes horaires" },
  { href: "/doctor/documents", label: "Documents partagés" },
  { href: "/doctor/secretaries", label: "Mes secrétaires" },
  { href: "/doctor/profile", label: "Mon profil" },
] as const;
const secretaryLinks = [
  { href: "/secretary", label: "Accueil du cabinet" },
] as const;
const sharedLinks = [
  { href: "/notifications", label: "Notifications" },
] as const;

/** The menu of doctors and secretaries. Patients don't see it. */
export function StaffNav() {
  const pathname = usePathname();
  const { user } = useAuth();
  const isDoctor = user?.roles.includes("doctor");
  const isSecretary = user?.roles.includes("secretary");
  if (!isDoctor && !isSecretary) return null;
  const links = [
    ...(isDoctor ? doctorLinks : []),
    ...(isSecretary ? secretaryLinks : []),
    ...sharedLinks,
  ];

  return (
    <nav
      lang="fr"
      aria-label="Espace professionnel"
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
