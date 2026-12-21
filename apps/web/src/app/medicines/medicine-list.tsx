import Link from "next/link";
import { Icon } from "@/components/icons";
import { MedicineSpecimen } from "@/components/medicine-specimen";
import { interactiveCard, muted, title } from "@/lib/doctor-theme";
import type { Medicine } from "@/lib/types";
import { StockBadge } from "./stock-badge";

export function MedicineList({ medicines }: { medicines: Medicine[] }) {
  return (
    <ul className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-3">
      {medicines.map(({ id, name, dosage, molecule, form, stock }) => (
        <li key={id}>
          <Link
            href={`/medicines/${id}`}
            className={`${interactiveCard} group flex h-full items-start gap-4 !p-4`}
          >
            <MedicineSpecimen form={form} className="size-[4.5rem]" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className={`${title} text-2xl leading-tight`}>
                {name} <span className="text-[#4A5753]">{dosage}</span>
              </span>
              <span className={`mt-0.5 text-sm ${muted}`}>
                {molecule}, {form}
              </span>
              <span className="mt-3 flex items-center justify-between gap-2">
                <StockBadge stock={stock} />
                <Icon
                  name="chevron"
                  className="size-5 -rotate-90 text-[#0B6E4F] transition-transform duration-300 group-hover:translate-x-1"
                />
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
