import Link from "next/link";
import { link, pageTitle } from "@/lib/doctor-theme";

export default function ClinicNotFound() {
  return (
    <>
      <h1 className={pageTitle}>Clinique introuvable</h1>
      <p className="mt-3">
        Cet établissement n’existe pas ou plus.{" "}
        <Link href="/clinics" className={link}>
          Chercher une clinique
        </Link>
      </p>
    </>
  );
}
