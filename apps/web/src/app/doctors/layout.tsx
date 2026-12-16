export default function DoctorsLayout({ children }: LayoutProps<"/doctors">) {
  return (
    <main lang="fr" className="flex-1 bg-white text-slate-900">
      <div className="mx-auto max-w-2xl px-5 py-12">{children}</div>
    </main>
  );
}
