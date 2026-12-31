"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import type { Role } from "@/lib/types";
import { Disclosure, dropdown, panelItem } from "./disclosure";
import { Icon, type IconName } from "./icons";
import { Logo } from "./logo";
import { NotificationsLink } from "./notifications-link";
import { Photo } from "./photo";

/** Public pages: for visitors, and for the roles that use them at work. */
const publicLinks: { href: string; text: string; roles: Role[] }[] = [
  { href: "/doctors", text: "Trouver un médecin", roles: ["patient"] },
  {
    href: "/medicines",
    text: "Médicaments",
    roles: ["patient", "doctor", "pharmacist"],
  },
  {
    href: "/pharmacies",
    text: "Pharmacies",
    roles: ["patient", "doctor", "pharmacist"],
  },
  { href: "/labs", text: "Laboratoires", roles: ["patient", "doctor"] },
  { href: "/clinics", text: "Cliniques", roles: ["patient", "doctor"] },
];
const links: { href: string; text: string; role: Role }[] = [
  { href: "/patient", text: "Vue d’ensemble", role: "patient" },
  { href: "/patient/appointments", text: "Mes rendez-vous", role: "patient" },
  { href: "/patient/record", text: "Mon dossier", role: "patient" },
  { href: "/patient/treatments", text: "Mes traitements", role: "patient" },
  { href: "/patient/documents", text: "Mes documents", role: "patient" },
  { href: "/patient/expenses", text: "Mes dépenses", role: "patient" },
  { href: "/patient/family", text: "Ma famille", role: "patient" },
  { href: "/pharmacy", text: "Ma pharmacie", role: "pharmacist" },
  { href: "/lab", text: "Mon laboratoire", role: "lab" },
  { href: "/clinic", text: "Ma clinique", role: "clinic" },
  { href: "/admin", text: "Administration", role: "admin" },
  { href: "/doctor/dashboard", text: "Mes consultations", role: "doctor" },
  { href: "/secretary", text: "Accueil du cabinet", role: "secretary" },
  {
    href: "/secretary/calendar",
    text: "Calendrier du cabinet",
    role: "secretary",
  },
];
const icons: Partial<Record<string, IconName>> = {
  "/doctors": "calendar",
  "/medicines": "pill",
  "/pharmacies": "pharmacy",
  "/patient": "home",
  "/patient/appointments": "calendar",
  "/patient/record": "record",
  "/patient/treatments": "pill",
  "/patient/family": "family",
};

const barItem =
  "inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-[0.94rem] transition-colors duration-200 hover:bg-[#E8F1EA] aria-[current=page]:font-medium aria-[current=page]:text-[#08513A] aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:decoration-[#0B6E4F] aria-[current=page]:underline-offset-[10px]";
const groupTitle = "px-3 pt-4 pb-1 text-sm text-[#4A5753]";

type MenuLink = { href: string; text: string };

export function SiteHeader() {
  const { loading } = useAuth();
  return (
    <header className="sticky top-0 z-30 px-2 pt-2 sm:px-5 sm:pt-3">
      <nav
        aria-label="Menu principal"
        className="relative mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-3 rounded-full border border-white/70 bg-white/80 pr-1.5 pl-3 sm:pr-2 sm:pl-5 shadow-[0_10px_40px_-8px_rgb(15_30_27/0.18)] backdrop-blur-xl backdrop-saturate-150"
      >
        <Link href="/" className="inline-flex">
          <Logo />
        </Link>
        {/* Only in the browser: Next.js can't read the path before that. */}
        {!loading && <Menu />}
      </nav>
    </header>
  );
}

/** One row on computers, one button on phones. */
function Menu() {
  const { user, logout } = useAuth();
  const path = usePathname();

  const search = publicLinks.filter(
    ({ roles }) => !user || user.roles.some((role) => roles.includes(role)),
  );
  const own = links.filter(({ role }) => user?.roles.includes(role));
  const patient = own.filter(({ role }) => role === "patient");
  const work = own.filter(({ role }) => role !== "patient");

  const current = (href: string) => (path === href ? "page" : undefined);
  const barLink = ({ href, text }: MenuLink) => (
    <Link
      key={href}
      href={href}
      aria-current={current(href)}
      className={barItem}
    >
      {text}
    </Link>
  );
  const panelLinks = (items: MenuLink[]) => (
    <ul>
      {items.map(({ href, text }) => (
        <li key={href}>
          <Link href={href} aria-current={current(href)} className={panelItem}>
            <Icon
              name={icons[href] ?? "document"}
              className="size-5 text-[#0B6E4F]"
            />
            {text}
          </Link>
        </li>
      ))}
    </ul>
  );
  const account = (
    <>
      <Link
        href="/account"
        aria-current={current("/account")}
        className={panelItem}
      >
        Mon compte
      </Link>
      <button type="button" onClick={logout} className={panelItem}>
        Se déconnecter
      </button>
    </>
  );
  // Without a photo the name is enough: no initials here.
  const photo = user?.photoId && (
    <Photo
      person={user}
      path="/account/photo"
      className="size-8 rounded-full"
    />
  );
  const arrow = (open: boolean) => (
    <Icon
      name="chevron"
      className={`size-4 motion-safe:transition-transform ${open ? "rotate-180" : ""}`}
    />
  );

  return (
    <div className="flex items-center gap-1">
      <div className="hidden items-center gap-1 lg:flex">
        {search.map(barLink)}
        {work.map(barLink)}
        {patient.length > 0 && (
          <Disclosure
            className="relative"
            buttonClass={`${barItem} font-semibold`}
            panelClass={dropdown}
            label={(open) => <>Mon espace {arrow(open)}</>}
          >
            {panelLinks(patient)}
          </Disclosure>
        )}
      </div>
      {user && <NotificationsLink className={barItem} />}
      <div className="hidden items-center gap-1 lg:flex">
        {user ? (
          <Disclosure
            className="relative"
            buttonClass={barItem}
            panelClass={dropdown}
            label={(open) => (
              <>
                {photo}
                <span className="max-w-32 truncate">{user.firstName}</span>{" "}
                {arrow(open)}
              </>
            )}
          >
            {account}
          </Disclosure>
        ) : (
          <>
            <Link
              href="/login"
              aria-current={current("/login")}
              className={barItem}
            >
              Se connecter
            </Link>
            <Link
              href="/register"
              className="ml-2 inline-flex min-h-11 items-center rounded-full bg-[#0F1E1B] px-5 text-[0.94rem] font-medium text-white transition-[background-color,transform] duration-200 hover:bg-[#0B6E4F] motion-safe:active:scale-[0.97]"
            >
              Créer un compte
            </Link>
          </>
        )}
      </div>

      <Disclosure
        className="lg:hidden"
        buttonClass="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-[#7D8A84] px-3 sm:px-4 font-medium transition-colors hover:border-[#0F1E1B] hover:bg-white"
        panelClass="absolute inset-x-0 top-full z-20 mt-2 max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-[28px] border border-[#E3E1D9] bg-white px-2 pb-4 shadow-[0_20px_50px_rgb(15_30_27/0.18)]"
        label={(open) => (
          <>
            <Icon name={open ? "close" : "menu"} className="size-5" />
            Menu
          </>
        )}
      >
        {work.length > 0 && <div className="pt-2">{panelLinks(work)}</div>}
        {patient.length > 0 && (
          <>
            <p className={groupTitle}>Mon espace</p>
            {panelLinks(patient)}
          </>
        )}
        {search.length > 0 && (
          <>
            <p className={groupTitle}>Chercher</p>
            {panelLinks(search)}
          </>
        )}
        <p className={`${groupTitle} flex items-center gap-2`}>
          {photo}
          {user ? `${user.firstName} ${user.lastName}` : "Compte"}
        </p>
        {user ? (
          account
        ) : (
          <>
            <Link href="/login" className={panelItem}>
              Se connecter
            </Link>
            <Link href="/register" className={panelItem}>
              Créer un compte
            </Link>
          </>
        )}
      </Disclosure>
    </div>
  );
}
