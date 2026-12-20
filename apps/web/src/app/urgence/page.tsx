import type { Metadata } from "next";
import { Icon } from "@/components/icons";
import {
  badNotice,
  card,
  cardTitle,
  muted,
  narrowContainer,
  page,
  pageTitle,
} from "@/lib/doctor-theme";

export const metadata: Metadata = { title: "Urgence | CareLink" };

/**
 * Checked by hand before the merge (sources in the pull request). Public, with
 * no API call, so the page works even when the rest of CareLink is down.
 */
const numbers = [
  { number: "190", name: "le SAMU", what: "Urgence médicale, ambulance" },
  {
    number: "198",
    name: "la Protection civile",
    what: "Incendie, accident, secours",
  },
  { number: "197", name: "la Police", what: "Danger, agression" },
];

/** Signs to call for, never a diagnosis. */
const signs = [
  "Une douleur ou une forte pression dans la poitrine",
  "Une faiblesse soudaine d’un côté du corps, ou le visage qui se déforme",
  "Du mal à parler ou à comprendre, d’un coup",
  "Une grande difficulté à respirer",
];

export default function EmergencyPage() {
  return (
    <main className={page}>
      <div className={narrowContainer}>
        <h1 className={pageTitle}>Urgence</h1>
        <p className={`mt-2 text-lg ${muted}`}>
          En cas de danger pour la vie, appelez tout de suite.
        </p>

        <ul className="mt-6 grid gap-3">
          {numbers.map(({ number, name, what }) => (
            <li key={number}>
              <a
                href={`tel:${number}`}
                className="flex min-h-16 items-center gap-4 rounded-3xl border-2 border-[#9F2D10] bg-[#FBDCCF] px-5 py-3 text-[#5E2412] hover:bg-[#F8CBB8]"
              >
                <Icon name="phone" className="size-7 shrink-0" />
                <span className="font-[family-name:var(--font-bricolage)] text-4xl font-bold tabular-nums">
                  {number}
                </span>{" "}
                <span className="min-w-0">
                  <span className="block text-lg font-semibold">
                    Appeler {name}
                  </span>{" "}
                  <span className="block">{what}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>

        <section aria-labelledby="signs-title" className={`mt-8 ${card}`}>
          <h2 id="signs-title" className={cardTitle}>
            Quand appeler le 190
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-6">
            {signs.map((sign) => (
              <li key={sign}>{sign}</li>
            ))}
          </ul>
          <p className="mt-4 font-semibold">
            Appelez le 190 ou allez aux urgences les plus proches. N’attendez
            pas que cela passe.
          </p>
        </section>

        <p className={`mt-6 ${badNotice}`}>
          CareLink ne remplace pas les urgences : il ne peut ni appeler les
          secours pour vous, ni dire ce que vous avez.
        </p>
      </div>
    </main>
  );
}
