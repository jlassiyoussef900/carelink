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
  "inline-flex min-h-11 items-center gap-1 rounded-full px-4 font-medium text-[#C9E3D3] transition-colors hover:bg-white/10 hover:text-white aria-[current=page]:bg-white aria-[current=page]:text-[#0A3B2C]";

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
      className={`${theme} relative bg-[#0A3B2C] text-white`}
    >
      <div className="mx-auto hidden max-w-6xl items-center gap-1 px-4 py-2.5 sm:px-6 lg:flex">
        <p className="mr-3 flex items-center gap-2 pr-4 text-sm text-[#8FD3B0] border-r border-white/15">
          <span
            aria-hidden="true"
            className="size-2 rounded-full bg-[#8FD3B0]"
          />
          Espace médecin
        </p>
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
          buttonClass={`${barItem} ${inSettings ? "bg-white/15 text-white" : ""}`}
          panelClass={dropdown}
          label={(open) => <>Réglages {arrow(open)}</>}
        >
          {panelLinks(settings)}
        </Disclosure>
      </div>

      <Disclosure
        className="lg:hidden"
        buttonClass="flex min-h-12 w-full items-center justify-between gap-2 px-4 font-medium text-white hover:bg-white/10 sm:px-5"
        panelClass="absolute inset-x-0 top-full z-10 border-b border-[#E3E1D9] bg-white px-2 pb-4 text-[#0F1E1B] shadow-[0_12px_32px_rgb(15_30_27/0.14)]"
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
        <p className="px-3 pt-4 pb-1 text-sm text-[#4A5753]">Réglages</p>
        {panelLinks(settings)}
      </Disclosure>
    </nav>
  );
}
