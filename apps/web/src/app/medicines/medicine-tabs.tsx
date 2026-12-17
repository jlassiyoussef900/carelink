"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { secondaryButton } from "@/lib/doctor-theme";

const tabs = [
  { href: "/medicines", label: "Chercher" },
  { href: "/medicines/scan", label: "Scanner une ordonnance" },
] as const;

export function MedicineTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Médicaments" className="mb-8 flex flex-wrap gap-2">
      {tabs.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className={`${secondaryButton} aria-[current=page]:border-[#0B5750] aria-[current=page]:bg-[#0B5750] aria-[current=page]:text-white`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
