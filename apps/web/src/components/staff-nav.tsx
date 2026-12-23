"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { theme } from "@/lib/doctor-theme";
import { Disclosure, dropdown, panelItem } from "./disclosure";
import { Icon } from "./icons";

type StaffLink = { href: string; label: string };

const daily: StaffLink[] = [
  { href: "/doctor/dashboard", label: "Rendez-vous" },
  { href: "/doctor/calendar", label: "Calendrier" },
  { href: "/doctor/follow-ups", label: "Suivis et patients" },
  { href: "/doctor/patients", label: "Dossiers partagés" },
  { href: "/doctor/documents", label: "Documents partagés" },
];
const settings: StaffLink[] = [
  { href: "/doctor/availability", label: "Mes horaires" },
  { href: "/doctor/secretaries", label: "Mes secrétaires" },
  { href: "/doctor/clinic", label: "Ma clinique" },
  { href: "/doctor/profile", label: "Mon profil" },
];

const barItem =
  "inline-flex min-h-11 items-center gap-1 rounded-xl px-3 font-semibold text-[#2F524C] hover:bg-[#E6F5F1] aria-[current=page]:bg-[#D8EFEA] aria-[current=page]:text-[#0B5750]";

/**
 * The menu of the doctor pages: one row on computers, one button on phones.
 * A secretary's two pages are in the header.
 */
export function StaffNav() {
  const pathname = usePathname();
  const { user } = useAuth();
  if (!user?.roles.includes("doctor")) return null;

  const current = (href: string) => (pathname === href ? "page" : undefined);
  const here = [...daily, ...settings].find(({ href }) => href === pathname);
  const inSettings = settings.some(({ href }) => href === pathname);
  const panelLinks = (links: StaffLink[]) => (
    <ul>
      {links.map(({ href, label }) => (
        <li key={href}>
          <Link href={href} aria-current={current(href)} className={panelItem}>
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
  const arrow = (open: boolean) => (
    <Icon
      name="chevron"
      className={`size-4 motion-safe:transition-transform ${open ? "rotate-180" : ""}`}
    />
  );

  return (
    <nav
      lang="fr"
      aria-label="Espace médecin"
      className={`${theme} relative border-b border-[#DCEBE8] bg-white`}
    >
      <div className="mx-auto hidden max-w-6xl items-center gap-1 px-2 py-2 lg:flex">
        <ul className="flex gap-1">
          {daily.map(({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={current(href)}
                className={barItem}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <Disclosure
          className="relative ml-auto"
          buttonClass={`${barItem} ${inSettings ? "bg-[#D8EFEA] text-[#0B5750]" : ""}`}
          panelClass={dropdown}
          label={(open) => <>Réglages {arrow(open)}</>}
        >
          {panelLinks(settings)}
        </Disclosure>
      </div>

      <Disclosure
        className="lg:hidden"
        buttonClass="flex min-h-12 w-full items-center justify-between gap-2 px-4 font-semibold text-[#0B5750] hover:bg-[#E6F5F1] sm:px-5"
        panelClass="absolute inset-x-0 top-full z-10 border-b border-[#DCEBE8] bg-white px-2 pb-4 shadow-[0_12px_32px_rgb(18_48_45/0.14)]"
        label={(open) => (
          <>
            <span>
              <span className="sr-only">Espace médecin : </span>
              {here?.label ?? "Pages du médecin"}
            </span>
            {arrow(open)}
          </>
        )}
      >
        {panelLinks(daily)}
        <p className="px-3 pt-4 pb-1 text-sm text-[#2F524C]">Réglages</p>
        {panelLinks(settings)}
      </Disclosure>
    </nav>
  );
}
