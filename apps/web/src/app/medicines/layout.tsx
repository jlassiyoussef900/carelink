import { container, muted, page } from "@/lib/doctor-theme";

export default function MedicinesLayout({
  children,
}: LayoutProps<"/medicines">) {
  return (
    <main lang="fr" className={page}>
      <div className={container}>
        {children}
        <p className={`mt-8 text-sm ${muted}`}>
          Projet universitaire. Les marques et les stocks affichés sont fictifs.
        </p>
      </div>
    </main>
  );
}
