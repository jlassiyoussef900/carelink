import { container, muted, page } from "@/lib/doctor-theme";
import { MedicineTabs } from "./medicine-tabs";

export default function MedicinesLayout({
  children,
}: LayoutProps<"/medicines">) {
  return (
    <main lang="fr" className={page}>
      <div className={container}>
        <MedicineTabs />
        {children}
        <p className={`mt-8 text-sm ${muted}`}>
          Projet universitaire. Les marques et les stocks affichés sont fictifs.
        </p>
      </div>
    </main>
  );
}
