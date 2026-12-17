import Link from "next/link";
import { cardTitle, link } from "@/lib/doctor-theme";

export default function NotFound() {
  return (
    <>
      <h1 className={cardTitle}>Médicament introuvable</h1>
      <p className="mt-2">
        <Link href="/medicines" className={link}>
          Chercher un médicament
        </Link>
      </p>
    </>
  );
}
