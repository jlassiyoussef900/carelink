import { container, muted, page } from "@/lib/doctor-theme";

export default function PharmaciesLayout({
  children,
}: LayoutProps<"/pharmacies">) {
  return (
    <main lang="fr" className={page}>
      <div className={container}>
        {children}
        <p className={`mt-8 text-sm ${muted}`}>
          Projet universitaire. Les pharmacies, leurs horaires et leurs stocks
          sont fictifs.
        </p>
      </div>
    </main>
  );
}
