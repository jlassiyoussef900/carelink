import { container, muted, page } from "@/lib/doctor-theme";

export default function ClinicsLayout({ children }: LayoutProps<"/clinics">) {
  return (
    <main lang="fr" className={page}>
      <div className={container}>
        {children}
        <p className={`mt-8 text-sm ${muted}`}>
          Projet universitaire. Les cliniques, leurs services et leurs médecins
          sont fictifs.
        </p>
      </div>
    </main>
  );
}
