"use client";

import { useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import {
  card,
  cardTitle,
  field,
  muted,
  primaryButton,
  secondaryButton,
  textButton,
} from "@/lib/doctor-theme";
import type { ClinicDepartment } from "@/lib/types";
import type { PartProps } from "./clinic-desk";

const focusTitle = () => document.getElementById("departments-title")?.focus();

export function Departments({ clinic, busy, run }: PartProps) {
  const [editing, setEditing] = useState<number>();
  const path = `/clinics/${clinic.id}/departments`;

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    if (await run(() => api(path, { method: "POST", body }), "Service ajouté"))
      form.reset();
  }
  async function save(event: FormEvent<HTMLFormElement>, id: number) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    const saved = await run(
      () => api(`${path}/${id}`, { method: "PUT", body }),
      "Service enregistré",
    );
    if (saved) {
      setEditing(undefined);
      focusTitle();
    }
  }
  async function remove({ id, name }: ClinicDepartment) {
    if (
      !window.confirm(
        `Supprimer le service « ${name} » ? Ses médecins restent dans la clinique, sans service.`,
      )
    )
      return;
    const removed = await run(
      () => api(`${path}/${id}`, { method: "DELETE" }),
      `Service « ${name} » supprimé`,
    );
    if (removed) focusTitle();
  }

  return (
    <section aria-labelledby="departments-title" className={card}>
      <h2 id="departments-title" tabIndex={-1} className={cardTitle}>
        Services
      </h2>
      {clinic.departments.length === 0 ? (
        <p className={`mt-3 ${muted}`}>Aucun service pour l’instant.</p>
      ) : (
        <ul className="mt-3 divide-y divide-[#DCEBE8]">
          {clinic.departments.map((department) => (
            <li key={department.id} className="py-3">
              {editing === department.id ? (
                <form
                  onSubmit={(event) => save(event, department.id)}
                  className="grid gap-3"
                >
                  <Fields department={department} />
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="submit"
                      aria-disabled={busy}
                      className={primaryButton}
                    >
                      Enregistrer
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(undefined);
                        focusTitle();
                      }}
                      className={secondaryButton}
                    >
                      Annuler
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <h3 className="font-semibold">{department.name}</h3>
                  {department.services && (
                    <p className={`whitespace-pre-line ${muted}`}>
                      {department.services}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-x-5">
                    <button
                      type="button"
                      onClick={() => setEditing(department.id)}
                      className={`${textButton} text-[#0B5750]`}
                    >
                      Modifier
                      <span className="sr-only"> {department.name}</span>
                    </button>
                    <button
                      type="button"
                      aria-disabled={busy}
                      onClick={() => remove(department)}
                      className={`${textButton} text-red-800`}
                    >
                      Supprimer
                      <span className="sr-only"> {department.name}</span>
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      <form
        onSubmit={add}
        aria-labelledby="add-department"
        className="mt-4 grid gap-3 border-t border-[#DCEBE8] pt-4"
      >
        <h3 id="add-department" className="text-lg font-semibold">
          Ajouter un service
        </h3>
        <Fields />
        <button type="submit" aria-disabled={busy} className={primaryButton}>
          Ajouter le service
        </button>
      </form>
    </section>
  );
}

function Fields({ department }: { department?: ClinicDepartment }) {
  return (
    <>
      <label className="grid gap-1 font-semibold">
        Nom
        <input
          name="name"
          required
          maxLength={120}
          autoFocus={Boolean(department)}
          defaultValue={department?.name}
          className={`${field} w-full min-w-0 font-normal`}
        />
      </label>
      <label className="grid gap-1 font-semibold">
        Prestations (facultatif)
        <textarea
          name="services"
          rows={2}
          maxLength={500}
          defaultValue={department?.services ?? ""}
          className={`${field} w-full min-w-0 font-normal`}
        />
      </label>
    </>
  );
}
