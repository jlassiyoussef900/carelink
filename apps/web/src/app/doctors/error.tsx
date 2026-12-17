"use client";

export default function SearchError({ retry }: { retry: () => void }) {
  return (
    <div role="alert">
      <h1 className="text-2xl font-semibold">La recherche ne répond pas</h1>
      <p className="mt-2 text-slate-700">
        Le service ne répond pas. Réessayez dans un instant.
      </p>
      <button
        onClick={() => retry()}
        className="mt-5 rounded-lg bg-teal-700 px-4 py-2.5 font-medium text-white hover:bg-teal-800"
      >
        Réessayer
      </button>
    </div>
  );
}
