import { container, page } from "@/lib/doctor-theme";

export default function DoctorsLayout({ children }: LayoutProps<"/doctors">) {
  return (
    <main lang="fr" className={page}>
      <div className={container}>{children}</div>
    </main>
  );
}
