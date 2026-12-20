import { muted, secondaryButton } from "@/lib/doctor-theme";

/** What a part of the page shows until it has its data. */
export function SectionState({
  failed,
  reload,
}: {
  failed: boolean;
  reload: () => void;
}) {
  if (!failed) return <p className={`mt-3 ${muted}`}>Chargement…</p>;
  return (
    <div role="alert" className="mt-3">
      <p>Le service ne répond pas. Réessayez dans un instant.</p>
      <button onClick={reload} className={`${secondaryButton} mt-3`}>
        Réessayer
      </button>
    </div>
  );
}
