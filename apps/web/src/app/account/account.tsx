"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import {
  card,
  cardTitle,
  link,
  muted,
  secondaryButton,
  waitNotice,
} from "@/lib/doctor-theme";
import type { Role } from "@/lib/types";
import { DeleteAccount } from "./delete-account";
import { OwnPhoto } from "./own-photo";

const roleText: Record<Role, string> = {
  patient: "Patient",
  doctor: "Médecin",
  secretary: "Secrétaire",
  pharmacist: "Pharmacien",
  lab: "Laboratoire",
  admin: "Administrateur",
};
const pages: { role?: Role; href: string; text: string }[] = [
  { role: "doctor", href: "/doctor/dashboard", text: "Mes consultations" },
  { role: "secretary", href: "/secretary", text: "Accueil du cabinet" },
  { role: "pharmacist", href: "/pharmacy", text: "Ma pharmacie" },
  { role: "lab", href: "/lab", text: "Mon laboratoire" },
  { role: "admin", href: "/admin", text: "Administration" },
  { role: "patient", href: "/patient/record", text: "Mon dossier médical" },
  { role: "patient", href: "/patient/family", text: "Ma famille" },
  { href: "/notifications", text: "Mes notifications" },
  { href: "/forgot-password", text: "Changer mon mot de passe" },
];

export function Account() {
  const { user, logout } = useAuth();
  const router = useRouter();
  if (!user) return null;
  const professional = user.roles.some((role) => role !== "patient");

  async function leave() {
    await logout();
    router.push("/login");
  }

  return (
    <>
      {user.roles.includes("doctor") && !user.hasDoctorProfile && (
        <p className={`mt-6 ${waitNotice}`}>
          <Link href="/doctor/profile" className="font-semibold underline">
            Complétez votre profil de médecin
          </Link>{" "}
          pour que les patients vous trouvent.
        </p>
      )}
      <section aria-labelledby="me-title" className={`mt-6 ${card}`}>
        <h2 id="me-title" className={`${cardTitle} break-words`}>
          {user.firstName} {user.lastName}
        </h2>
        <p className={`mt-1 break-words ${muted}`}>
          {user.email} · {user.roles.map((role) => roleText[role]).join(", ")}
        </p>
        <OwnPhoto user={user} />
      </section>

      <section aria-labelledby="pages-title" className={`mt-6 ${card}`}>
        <h2 id="pages-title" className={cardTitle}>
          Mes pages
        </h2>
        <ul className="mt-3 grid gap-3">
          {pages
            .filter(({ role }) => !role || user.roles.includes(role))
            .map(({ href, text }) => (
              <li key={href}>
                <Link href={href} className={link}>
                  {text}
                </Link>
              </li>
            ))}
        </ul>
        <button onClick={leave} className={`mt-5 ${secondaryButton}`}>
          Se déconnecter
        </button>
      </section>

      <section aria-labelledby="delete-title" className={`mt-6 ${card}`}>
        <h2 id="delete-title" className={cardTitle}>
          Supprimer mon compte
        </h2>
        {professional ? (
          <p className="mt-3">
            Un compte professionnel est fermé par l’administration, pour que
            personne ne perde un rendez-vous ou un dossier.
          </p>
        ) : (
          <DeleteAccount />
        )}
      </section>
    </>
  );
}
