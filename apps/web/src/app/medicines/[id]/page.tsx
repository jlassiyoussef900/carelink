import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import {
  card,
  cardTitle,
  link,
  muted,
  title,
  waitNotice,
} from "@/lib/doctor-theme";
import type { MedicineWithAlternatives, StockStatus } from "@/lib/types";
import { MedicineList } from "../medicine-list";
import { StockBadge } from "../stock-badge";

export const metadata: Metadata = { title: "Médicament | CareLink" };

const explanation: Record<StockStatus, string> = {
  available: "La plupart des pharmacies en ont.",
  low: "Il en reste peu. Cherchez-le avant la fin de votre boîte.",
  out_of_stock: "Presque aucune pharmacie n’en a en ce moment.",
};

const dateFormat = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Africa/Tunis",
  day: "numeric",
  month: "long",
  year: "numeric",
});

async function getMedicine(id: string): Promise<MedicineWithAlternatives> {
  try {
    return await api<MedicineWithAlternatives>(
      `/medicines/${encodeURIComponent(id)}`,
    );
  } catch (error) {
    // 400 is an id that isn't even in the right format.
    if (error instanceof ApiError && [400, 404].includes(error.status)) {
      notFound();
    }
    throw error;
  }
}

export default async function MedicinePage(props: PageProps<"/medicines/[id]">) {
  const { id } = await props.params;
  const medicine = await getMedicine(id);
  const { name, molecule, dosage, form, stock, alternatives } = medicine;

  return (
    <>
      <Link
        href="/medicines"
        className={`${link} inline-flex min-h-11 items-center`}
      >
        Chercher un autre médicament
      </Link>
      <div className="mt-3 grid items-start gap-6 lg:grid-cols-5">
        <article className={`${card} lg:col-span-2`}>
          <h1 className={`${title} text-3xl leading-tight`}>
            {name} {dosage}
          </h1>
          <p className={`mt-1 mb-5 text-lg ${muted}`}>
            {molecule}, {form}
          </p>
          <StockBadge stock={stock} />
          <p className="mt-4 text-lg">{explanation[stock]}</p>
          <p className={`mt-2 text-sm ${muted}`}>
            Mis à jour le {dateFormat.format(new Date(medicine.stockUpdatedAt))}
          </p>
        </article>

        <section
          aria-labelledby="alternatives"
          className={`${card} lg:col-span-3`}
        >
          <h2 id="alternatives" className={cardTitle}>
            Même molécule, même dosage
          </h2>
          {alternatives.length === 0 ? (
            <p className={`mt-3 ${muted}`}>
              Nous ne connaissons pas d’autre marque avec {molecule} {dosage} en{" "}
              {form}. Demandez conseil à votre pharmacien ou à votre médecin.
            </p>
          ) : (
            <>
              <MedicineList medicines={alternatives} />
              <p className={`mt-4 ${waitNotice}`}>
                <strong>Demandez à votre pharmacien avant de changer.</strong>{" "}
                Lui seul peut confirmer que l’autre marque vous convient.
              </p>
            </>
          )}
        </section>
      </div>
    </>
  );
}
