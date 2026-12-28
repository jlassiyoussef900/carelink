"use client";

import { useState, type FormEvent } from "react";
import { LoadProblem } from "@/components/load-problem";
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
import type { DoctorSearchResult, ManagedClinic } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { dayText } from "../patient/documents/labels";
import type { PartProps } from "./clinic-desk";

type Member = ManagedClinic["doctors"][number];
const day = (iso: string) => dayText(iso.slice(0, 10));
/** The department chosen in a form; "" is none. */
const chosen = (form: HTMLFormElement) =>
  Number(new FormData(form).get("departmentId")) || null;

export function Members(props: PartProps) {
  const { clinic } = props;
  const members = clinic.doctors.filter(({ acceptedAt }) => acceptedAt);
  const invited = clinic.doctors.filter(({ acceptedAt }) => !acceptedAt);
  return (
    <section aria-labelledby="members-title" className={card}>
      <h2 id="members-title" tabIndex={-1} className={cardTitle}>
        Médecins
      </h2>
      <p className={`mt-1 ${muted}`}>
        Un médecin apparaît sur votre page après avoir accepté votre invitation.
        Il garde ses horaires, ses secrétaires et ses patients.
      </p>
      <div className="mt-4 grid gap-8 lg:grid-cols-2">
        <div>
          <h3 className="text-lg font-semibold">Dans la clinique</h3>
          <List
            {...props}
            list={members}
            empty="Aucun médecin pour l’instant"
          />
          <h3 className="mt-6 text-lg font-semibold">Invitations en attente</h3>
          <List
            {...props}
            list={invited}
            empty="Aucune invitation en attente"
          />
        </div>
        <Invite {...props} />
      </div>
    </section>
  );
}

function List({
  list,
  empty,
  clinic,
  busy,
  run,
}: PartProps & { list: Member[]; empty: string }) {
  if (list.length === 0) return <p className={`mt-2 ${muted}`}>{empty}</p>;

  async function remove({ id, firstName, lastName, acceptedAt }: Member) {
    const name = `Dr ${firstName} ${lastName}`;
    const question = acceptedAt
      ? `Retirer ${name} de la clinique ? Ses rendez-vous ne changent pas.`
      : `Annuler l’invitation de ${name} ?`;
    if (!window.confirm(question)) return;
    const removed = await run(
      () => api(`/clinics/${clinic.id}/doctors/${id}`, { method: "DELETE" }),
      acceptedAt
        ? `${name} n’est plus dans la clinique`
        : `Invitation de ${name} annulée`,
    );
    // The button that was pressed is gone.
    if (removed) document.getElementById("members-title")?.focus();
  }

  return (
    <ul className="mt-2 divide-y divide-[#DCEBE8]">
      {list.map((doctor) => (
        <li key={doctor.id} className="py-3">
          <p className="font-semibold">
            Dr {doctor.firstName} {doctor.lastName}
          </p>
          <p className={`text-sm ${muted}`}>
            {doctor.specialty.name} ·{" "}
            {doctor.acceptedAt
              ? `depuis le ${day(doctor.acceptedAt)}`
              : `invitation du ${day(doctor.invitedAt)}`}
          </p>
          {!doctor.visible && (
            <p className="mt-1 text-sm font-semibold text-[#5C4300]">
              Pas sur votre page : compte suspendu ou à vérifier
            </p>
          )}
          <form
            // A new department from the server fills the field again.
            key={doctor.departmentId}
            onSubmit={(event) => {
              event.preventDefault();
              const departmentId = chosen(event.currentTarget);
              void run(
                () =>
                  api(`/clinics/${clinic.id}/doctors/${doctor.id}`, {
                    method: "PUT",
                    body: { departmentId },
                  }),
                `Service de Dr ${doctor.lastName} enregistré`,
              );
            }}
            className="mt-2 flex flex-wrap items-end gap-2"
          >
            <label className="grid min-w-0 flex-1 basis-44 gap-1 text-sm font-semibold">
              <span>
                Service
                <span className="sr-only"> de Dr {doctor.lastName}</span>
              </span>
              <DepartmentSelect clinic={clinic} value={doctor.departmentId} />
            </label>
            <button
              type="submit"
              aria-disabled={busy}
              className={secondaryButton}
            >
              Changer
              <span className="sr-only">
                {" "}
                le service de Dr {doctor.lastName}
              </span>
            </button>
          </form>
          <button
            type="button"
            aria-disabled={busy}
            onClick={() => remove(doctor)}
            className={`${textButton} text-red-800`}
          >
            {doctor.acceptedAt ? "Retirer" : "Annuler l’invitation"}
            <span className="sr-only"> : Dr {doctor.lastName}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function DepartmentSelect({
  clinic,
  value,
}: {
  clinic: ManagedClinic;
  value: number | null;
}) {
  return (
    <select
      name="departmentId"
      defaultValue={value ?? ""}
      className={`${field} w-full min-w-0 font-normal`}
    >
      <option value="">Sans service</option>
      {clinic.departments.map(({ id, name }) => (
        <option key={id} value={id}>
          {name}
        </option>
      ))}
    </select>
  );
}

/** Finds a verified doctor with the public search. */
function Invite(props: PartProps) {
  const [q, setQ] = useState("");
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setQ(String(new FormData(event.currentTarget).get("q")).trim());
  }
  return (
    <div>
      <h3 className="text-lg font-semibold">Inviter un médecin</h3>
      <form
        role="search"
        aria-label="Médecins à inviter"
        onSubmit={search}
        className="mt-2 flex flex-wrap items-end gap-2"
      >
        <label className="grid min-w-0 flex-1 basis-44 gap-1 font-semibold">
          Nom du médecin
          <input
            name="q"
            required
            maxLength={100}
            className={`${field} w-full min-w-0 font-normal`}
          />
        </label>
        <button type="submit" className={secondaryButton}>
          Chercher
        </button>
      </form>
      {q && <Found key={q} {...props} q={q} />}
    </div>
  );
}

function Found({ clinic, busy, run, q }: PartProps & { q: string }) {
  const { data, failed, reload } = useApi<DoctorSearchResult>(
    `/doctors?${new URLSearchParams({ q })}`,
  );
  if (failed) return <LoadProblem onRetry={reload} />;
  if (!data)
    return (
      <p role="status" className="mt-3">
        Recherche en cours…
      </p>
    );
  const known = new Set(clinic.doctors.map(({ id }) => id));
  return (
    <>
      <p role="status" className={`mt-3 ${muted}`}>
        {data.total === 0
          ? `Aucun médecin vérifié ne correspond à « ${q} »`
          : `${data.total} médecin${data.total > 1 ? "s" : ""} pour « ${q} »`}
        {data.total > data.items.length &&
          `, voici les ${data.items.length} premiers`}
      </p>
      <ul className="mt-2 divide-y divide-[#DCEBE8]">
        {data.items.map((doctor) => {
          const name = `Dr ${doctor.firstName} ${doctor.lastName}`;
          return (
            <li key={doctor.id} className="py-3">
              <p className="font-semibold">{name}</p>
              <p className={`text-sm ${muted}`}>
                {doctor.specialty.name}, {doctor.city.name}
              </p>
              {known.has(doctor.id) ? (
                <p className="mt-1">Déjà dans votre liste</p>
              ) : (
                <form
                  onSubmit={async (event) => {
                    event.preventDefault();
                    const departmentId = chosen(event.currentTarget);
                    const sent = await run(
                      () =>
                        api(`/clinics/${clinic.id}/doctors`, {
                          method: "POST",
                          body: { doctorId: doctor.id, departmentId },
                        }),
                      `Invitation envoyée à ${name}`,
                    );
                    if (sent) document.getElementById("members-title")?.focus();
                  }}
                  className="mt-2 flex flex-wrap items-end gap-2"
                >
                  <label className="grid min-w-0 flex-1 basis-44 gap-1 text-sm font-semibold">
                    <span>
                      Service<span className="sr-only"> pour {name}</span>
                    </span>
                    <DepartmentSelect clinic={clinic} value={null} />
                  </label>
                  <button
                    type="submit"
                    aria-disabled={busy}
                    className={primaryButton}
                  >
                    Inviter<span className="sr-only"> {name}</span>
                  </button>
                </form>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
