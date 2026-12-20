"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import type { Role } from "@/lib/types";
import { Logo } from "./logo";
import { NotificationsLink } from "./notifications-link";

/** Without a role: for everyone. */
const links: { href: string; text: string; role?: Role }[] = [
  { href: "/doctors", text: "Trouver un médecin" },
  { href: "/medicines", text: "Médicaments" },
  { href: "/pharmacies", text: "Pharmacies" },
  { href: "/labs", text: "Laboratoires" },
  { href: "/patient", text: "Mon espace", role: "patient" },
  { href: "/patient/appointments", text: "Mes rendez-vous", role: "patient" },
  { href: "/patient/record", text: "Mon dossier", role: "patient" },
  { href: "/patient/treatments", text: "Mes traitements", role: "patient" },
  { href: "/patient/documents", text: "Mes documents", role: "patient" },
  { href: "/patient/expenses", text: "Mes dépenses", role: "patient" },
  { href: "/patient/family", text: "Ma famille", role: "patient" },
  { href: "/pharmacy", text: "Ma pharmacie", role: "pharmacist" },
  { href: "/lab", text: "Mon laboratoire", role: "lab" },
  { href: "/admin", text: "Administration", role: "admin" },
];
const linkStyle = "inline-flex min-h-8 items-center hover:underline";
const buttonStyle =
  "inline-flex min-h-8 items-center rounded-[10px] border px-3 font-semibold";

export function SiteHeader() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();

  async function handleLogout() {
    await logout();
    router.push("/login");
  }

  return (
    <header className="border-b border-[#DCEBE8] bg-white">
      <nav
        aria-label="Menu principal"
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-5"
      >
        <Link href="/" className="inline-flex">
          <Logo />
        </Link>
        {!loading && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            {links
              .filter(({ role }) => !role || user?.roles.includes(role))
              .map(({ href, text }) => (
                <Link key={href} href={href} className={linkStyle}>
                  {text}
                </Link>
              ))}
            {user ? (
              <>
                <NotificationsLink className={linkStyle} />
                <Link href="/account" className={linkStyle}>
                  {user.firstName} {user.lastName}
                </Link>
                <button
                  onClick={handleLogout}
                  className={`${buttonStyle} border-[#6F918B] hover:bg-[#E6F5F1]`}
                >
                  Se déconnecter
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className={linkStyle}>
                  Se connecter
                </Link>
                <Link
                  href="/register"
                  className={`${buttonStyle} border-[#0F766E] bg-[#0F766E] text-white hover:bg-[#0B5750]`}
                >
                  Créer un compte
                </Link>
              </>
            )}
          </div>
        )}
      </nav>
    </header>
  );
}
