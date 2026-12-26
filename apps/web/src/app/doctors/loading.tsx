export default function Loading() {
  return (
    <>
      <p role="status">Recherche en cours…</p>
      <div
        aria-hidden="true"
        className="mt-6 grid gap-6 lg:grid-cols-[19rem_1fr]"
      >
        <div className="h-80 rounded-3xl bg-[#E8F1EA] shimmer" />
        <div className="grid content-start gap-4">
          <div className="h-40 rounded-3xl bg-[#E8F1EA] shimmer" />
          <div className="h-40 rounded-3xl bg-[#E8F1EA] shimmer" />
        </div>
      </div>
    </>
  );
}
