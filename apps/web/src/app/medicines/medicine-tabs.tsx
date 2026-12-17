"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { secondaryButton } from "@/lib/doctor-theme";

const tabs = [
  { href: "/medicines", label: "Chercher" },
  { href: "/medicines/scan", label: "Scanner une ordonnance" },
] as const;

/**
 * A page with an [id] only knows its URL on request. Until then, the same links
 * show without the current one marked, so nothing moves on the page.
 */
export function MedicineTabs() {
  return (
    <Suspense fallback={<TabLinks />}>
      <CurrentTabLinks />
    </Suspense>
  );
}

function CurrentTabLinks() {
  return <TabLinks pathname={usePathname()} />;
}

function TabLinks({ pathname }: { pathname?: string }) {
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
