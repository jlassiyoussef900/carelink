import Link from "next/link";
import { link, muted } from "@/lib/doctor-theme";
import type { Medicine } from "@/lib/types";
import { StockBadge } from "./stock-badge";

export function MedicineList({ medicines }: { medicines: Medicine[] }) {
  return (
    <ul className="mt-4 divide-y divide-[#DCEBE8] border-t border-[#DCEBE8]">
      {medicines.map(({ id, name, dosage, molecule, form, stock }) => (
        <li
          key={id}
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-4"
        >
          <div className="min-w-0">
            <Link
              href={`/medicines/${id}`}
              className={`${link} inline-flex min-h-8 items-center text-lg`}
            >
              {name} {dosage}
            </Link>
            <p className={muted}>
              {molecule}, {form}
            </p>
          </div>
          <StockBadge stock={stock} />
        </li>
      ))}
    </ul>
  );
}
