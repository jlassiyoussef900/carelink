import Form from "next/form";
import Link from "next/link";
import { connection } from "next/server";
import { api } from "@/lib/api";
import { field, link, primaryButton } from "@/lib/doctor-theme";
import type { City, Specialty } from "@/lib/types";
import { byGovernorate } from "../doctors/by-governorate";

const box =
  "rounded-[32px] border border-[#E3E1D9] bg-white p-4 text-[#0F1E1B] shadow-[0_24px_60px_-30px_rgb(15_30_27/0.35)] sm:p-6";
const row = "grid items-end gap-4 md:grid-cols-[1fr_1fr_auto]";

/** Same size as the form, so the page doesn't jump when it arrives. */
export function DoctorSearchLoading() {
  return (
    <div className={box}>
      <p role="status" className="sr-only">
        Chargement de la recherche…
      </p>
      <div aria-hidden="true" className={row}>
        <div className="h-[4.75rem] rounded-[14px] bg-[#E8F1EA] shimmer" />
        <div className="h-[4.75rem] rounded-[14px] bg-[#E8F1EA] shimmer" />
        <div className="h-12 rounded-[14px] bg-[#E8F1EA] shimmer md:w-48" />
      </div>
    </div>
  );
}

/** Sends the choices to `/doctors`, which has the other filters. */
export async function DoctorSearch() {
  await connection();
  const choices = await Promise.all([
    api<Specialty[]>("/specialties"),
    api<City[]>("/cities"),
  ]).catch(() => null);

  // The home page still works when the API doesn't answer.
  if (!choices) {
    return (
      <div className={box}>
        <p>
          La recherche ne répond pas pour le moment.{" "}
          <Link href="/doctors" className={link}>
            Ouvrir la liste des médecins
          </Link>
        </p>
      </div>
    );
  }

  const [specialties, cities] = choices;
  return (
    <Form
      action="/doctors"
      role="search"
      aria-label="Médecins"
      className={`${box} ${row}`}
    >
      <label className="block min-w-0 font-semibold">
        Spécialité
        <select
          name="specialtyId"
          className={`${field} mt-1 w-full font-normal`}
        >
          <option value="">Toutes les spécialités</option>
          {specialties.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <label className="block min-w-0 font-semibold">
        Ville
        <select name="cityId" className={`${field} mt-1 w-full font-normal`}>
          <option value="">Toutes les villes</option>
          {byGovernorate(cities).map(([governorate, group]) => (
            <optgroup key={governorate} label={`Gouvernorat : ${governorate}`}>
              {group.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      <button className={primaryButton}>Trouver un médecin</button>
    </Form>
  );
}
