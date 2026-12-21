import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { card, cardTitle, link, muted, title } from "@/lib/doctor-theme";
import type { PharmacyDetail } from "@/lib/types";
import {
  dutyText,
  OpenBadge,
  openingLines,
  timeText,
  WEEKDAYS,
} from "../opening";

export const metadata: Metadata = { title: "Pharmacie | CareLink" };

async function getPharmacy(id: string) {
  try {
    return await api<PharmacyDetail>(`/pharmacies/${encodeURIComponent(id)}`);
  } catch (error) {
    // 400 is an id that isn't even in the right format.
    if (error instanceof ApiError && [400, 404].includes(error.status)) {
      notFound();
    }
    throw error;
  }
}

export default async function PharmacyPage(
  props: PageProps<"/pharmacies/[id]">,
) {
  const { id } = await props.params;
  const pharmacy = await getPharmacy(id);
  const lines = openingLines(pharmacy);

  return (
    <>
      <Link
        href="/pharmacies"
        className={`${link} inline-flex min-h-11 items-center`}
      >
        Chercher une autre pharmacie
      </Link>
      <div className="mt-3 grid items-start gap-6 lg:grid-cols-5">
        <article className={`${card} lg:col-span-2`}>
          <h1 className={`${title} text-3xl leading-tight`}>{pharmacy.name}</h1>
          <p className={`mt-1 text-lg ${muted}`}>
            {pharmacy.address}, {pharmacy.city.name} (
            {pharmacy.city.governorate})
          </p>
          {pharmacy.phone && (
            <p className="mt-3 text-lg">
              <a
                href={`tel:${pharmacy.phone.replace(/\s/g, "")}`}
                className={link}
              >
                Appeler le {pharmacy.phone}
              </a>
            </p>
          )}
          <div className="mt-5">
            <OpenBadge {...pharmacy} />
          </div>
          {lines.map((line) => (
            <p key={line} className="mt-3">
              {line}
            </p>
          ))}
        </article>

        <div className="grid gap-6 lg:col-span-3">
          <section aria-labelledby="hours" className={card}>
            <h2 id="hours" className={cardTitle}>
              Horaires
            </h2>
            {pharmacy.hours.length === 0 ? (
              <p className={`mt-3 ${muted}`}>
                La pharmacie n’a pas encore donné ses horaires.
              </p>
            ) : (
              <table className="mt-3 w-full text-left">
                <caption className="sr-only">
                  Horaires de la semaine, heure de Tunis
                </caption>
                <tbody>
                  {WEEKDAYS.map((day, index) => {
                    const ranges = pharmacy.hours.filter(
                      (row) => row.weekday === index + 1,
                    );
                    return (
                      <tr
                        key={day}
                        className="border-t border-[#DCEBE8] first:border-0"
                      >
                        <th scope="row" className="py-2 pr-4 font-semibold">
                          {day}
                        </th>
                        <td className="py-2">
                          {ranges.length === 0
                            ? "Fermée"
                            : ranges
                                .map(
                                  (row) =>
                                    `${row.opensAt} – ${timeText(row.closesAt)}`,
                                )
                                .join(", ")}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </section>

          <section aria-labelledby="duties" className={card}>
            <h2 id="duties" className={cardTitle}>
              Gardes des 14 prochains jours
            </h2>
            {pharmacy.duties.length === 0 ? (
              <p className={`mt-3 ${muted}`}>Aucune garde prévue.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {pharmacy.duties.map((duty) => (
                  <li key={duty.id}>{dutyText(duty)}</li>
                ))}
              </ul>
            )}
            <p className={`mt-4 text-sm ${muted}`}>
              Une pharmacie de garde est ouverte en dehors de ses horaires
              habituels, la nuit ou le week-end.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
