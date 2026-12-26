import Link from "next/link";
import type { RefObject } from "react";
import {
  card,
  cardTitle,
  link,
  muted,
  secondaryButton,
  waitNotice,
} from "@/lib/doctor-theme";
import type { CheckedMedicine, MedicineWithAlternatives } from "@/lib/types";
import { StockBadge } from "../stock-badge";

export function ScanResults({
  titleRef,
  items,
  onRestart,
}: {
  titleRef: RefObject<HTMLHeadingElement | null>;
  items: CheckedMedicine[];
  onRestart: () => void;
}) {
  return (
    <section aria-labelledby="step-title" className={`${card} mt-6`}>
      <h2 id="step-title" ref={titleRef} tabIndex={-1} className={cardTitle}>
        {items.length === 1
          ? "Votre médicament"
          : `Vos ${items.length} médicaments`}
      </h2>
      <ul className="mt-4 divide-y divide-[#E3E1D9] border-t border-[#E3E1D9]">
        {items.map(({ name, dosage, matches }, index) => (
          <li key={index} className="py-5">
            {matches.length === 0 ? (
              <>
                <p className="text-xl font-semibold">
                  {name} {dosage}
                </p>
                <p className={`mt-1 ${muted}`}>
                  Nous n’avons pas trouvé ce médicament avec ce dosage. Vérifiez
                  l’écriture ou demandez à votre pharmacien.
                </p>
              </>
            ) : (
              <div className="space-y-4">
                {matches.map((medicine) => (
                  <Match key={medicine.id} medicine={medicine} />
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
      <p className={waitNotice}>
        <strong>Suivez toujours votre ordonnance.</strong> Demandez à votre
        pharmacien avant de changer de marque.
      </p>
      <button onClick={onRestart} className={`${secondaryButton} mt-5`}>
        Scanner une autre ordonnance
      </button>
    </section>
  );
}

function Match({ medicine }: { medicine: MedicineWithAlternatives }) {
  const { id, name, dosage, molecule, form, stock, alternatives } = medicine;
  // In stock first, so the first one is the best one.
  const other = alternatives[0];
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <Link
            href={`/medicines/${id}`}
            className={`${link} inline-flex min-h-8 items-center text-xl`}
          >
            {name} {dosage}
          </Link>
          <p className={muted}>
            {molecule}, {form}
          </p>
        </div>
        <StockBadge stock={stock} />
      </div>
      {stock !== "available" && other?.stock === "available" && (
        <p className="mt-3 rounded-2xl bg-[#E8F1EA] px-4 py-3 font-semibold">
          {other.name} {other.dosage} est disponible, avec la même molécule.
        </p>
      )}
    </div>
  );
}
