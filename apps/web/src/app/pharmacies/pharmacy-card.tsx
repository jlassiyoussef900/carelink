import Link from "next/link";
import { card, link, muted, title } from "@/lib/doctor-theme";
import type { Pharmacy } from "@/lib/types";
import { StockBadge } from "../medicines/stock-badge";
import { OpenBadge, openingLines } from "./opening";
import { PharmacyMark } from "@/components/marks";

export function PharmacyCard({ pharmacy }: { pharmacy: Pharmacy }) {
  const lines = openingLines(pharmacy);
  return (
    <li
      className={`${card} flex flex-wrap items-start justify-between gap-4 transition-[border-color,translate] duration-300 hover:-translate-y-0.5 hover:border-[#0B6E4F]`}
    >
      <PharmacyMark className="size-12 shrink-0" />
      <div className="min-w-0 flex-1 basis-56">
        <h2 className={`${title} text-xl`}>
          <Link href={`/pharmacies/${pharmacy.id}`} className={link}>
            {pharmacy.name}
          </Link>
        </h2>
        <p className={`mt-1 ${muted}`}>
          {pharmacy.address}, {pharmacy.city.name}
        </p>
        {pharmacy.phone && (
          <p className="mt-1">
            <a
              href={`tel:${pharmacy.phone.replace(/\s/g, "")}`}
              className={link}
            >
              {pharmacy.phone}
            </a>
          </p>
        )}
      </div>
      <div className="flex flex-col items-start gap-2 sm:items-end">
        <div className="flex flex-wrap gap-2">
          <OpenBadge {...pharmacy} />
          {pharmacy.stock && <StockBadge stock={pharmacy.stock.status} />}
        </div>
        {lines.map((line) => (
          <p key={line} className={`text-sm ${muted} sm:text-right`}>
            {line}
          </p>
        ))}
      </div>
    </li>
  );
}
