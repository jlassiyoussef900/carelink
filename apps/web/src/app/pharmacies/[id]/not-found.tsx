import Link from "next/link";
import { link, pageTitle } from "@/lib/doctor-theme";

export default function PharmacyNotFound() {
  return (
    <>
      <h1 className={pageTitle}>Pharmacie introuvable</h1>
      <p className="mt-3">
        Cette pharmacie n’existe pas ou plus.{" "}
        <Link href="/pharmacies" className={link}>
          Chercher une pharmacie
        </Link>
      </p>
    </>
  );
}
