import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { MedicineSpecimen } from "@/components/medicine-specimen";
import {
  card,
  cardTitle,
  link,
  muted,
  title,
  waitNotice,
} from "@/lib/doctor-theme";
import type {
  MedicineWithAlternatives,
  PharmacySearchResult,
  StockStatus,
} from "@/lib/types";
import { OpenBadge } from "../../pharmacies/opening";
import { MedicineList } from "../medicine-list";
import { StockBadge } from "../stock-badge";
import { StockAlertButton } from "./stock-alert-button";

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

export default async function MedicinePage(
  props: PageProps<"/medicines/[id]">,
) {
  const { id } = await props.params;
  const medicine = await getMedicine(id);
  // The pharmacies that say they have it. The page still works without them.
  const pharmacies = await api<PharmacySearchResult>(
    `/pharmacies?medicineId=${medicine.id}`,
  ).catch(() => null);
  const shown = pharmacies?.items.slice(0, 5) ?? [];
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
          <MedicineSpecimen form={form} className="mb-5 size-28 rounded-3xl" />
          <h1 className={`${title} text-4xl leading-tight`}>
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

        <section aria-labelledby="where" className={`${card} lg:col-span-5`}>
          <h2 id="where" className={cardTitle}>
            Où le trouver
          </h2>
          {pharmacies === null ? (
            <p className={`mt-3 ${muted}`}>
              La liste des pharmacies ne répond pas. Réessayez plus tard.
            </p>
          ) : shown.length === 0 ? (
            <>
              <p className={`mt-3 ${muted}`}>
                Aucune pharmacie de CareLink ne nous a dit en avoir.{" "}
                <Link href="/pharmacies?open=true" className={link}>
                  Voir les pharmacies ouvertes
                </Link>
              </p>
              <StockAlertButton medicineId={medicine.id} />
            </>
          ) : (
            <>
              <ul className="mt-3 divide-y divide-[#E3E1D9]">
                {shown.map((pharmacy) => (
                  <li
                    key={pharmacy.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/pharmacies/${pharmacy.id}`}
                        className={link}
                      >
                        {pharmacy.name}
                      </Link>
                      <p className={`text-sm ${muted}`}>{pharmacy.city.name}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <OpenBadge {...pharmacy} />
                      {pharmacy.stock && (
                        <StockBadge stock={pharmacy.stock.status} />
                      )}
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-3">
                <Link
                  href={`/pharmacies?medicineId=${medicine.id}`}
                  className={link}
                >
                  {pharmacies.total > shown.length
                    ? `Voir les ${pharmacies.total} pharmacies`
                    : "Chercher par ville"}
                </Link>
              </p>
              <p className={`mt-3 text-sm ${muted}`}>
                C’est ce que disent les pharmacies. Appelez avant de vous
                déplacer.
              </p>
            </>
          )}
        </section>
      </div>
    </>
  );
}
