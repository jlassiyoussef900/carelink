import Form from "next/form";
import { card, field, primaryButton } from "@/lib/doctor-theme";

/** Puts the text in the URL, so a search can be shared and the back button works. */
export function MedicineSearchForm({ q = "" }: { q?: string }) {
  return (
    <Form action="/medicines" role="search" className={`${card} mt-6`}>
      <label htmlFor="q" className="text-lg font-semibold">
        Nom du médicament ou de la molécule
      </label>
      <div className="mt-2 flex flex-wrap gap-2">
        {/* The key shows the new text when the search changes by a link. */}
        <input
          key={q}
          id="q"
          name="q"
          type="search"
          defaultValue={q}
          maxLength={100}
          autoComplete="off"
          className={`${field} min-w-0 flex-1 basis-60`}
        />
        <button className={primaryButton}>Chercher</button>
      </div>
    </Form>
  );
}
