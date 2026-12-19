"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { LoadProblem } from "@/components/load-problem";
import { api, ApiError } from "@/lib/api";
import {
  badNotice,
  card,
  cardTitle,
  dangerButton,
  goodNotice,
  link,
  muted,
  primaryButton,
  secondaryButton,
  waitNotice,
} from "@/lib/doctor-theme";
import type { Can, Family, FamilyLink } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { AccessSwitches } from "./access-switches";
import { AddChild } from "./add-child";
import { InviteCaregiver } from "./invite-caregiver";
import { areas, relationships } from "./labels";

/** Does one change, then shows `success`. False when it didn't work. */
export type Run = (
  request: { path: string; method: string; body?: unknown },
  success: string,
) => Promise<boolean>;

const nameOf = (person: FamilyLink) => `${person.firstName} ${person.lastName}`;

function explain(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401)
      return "Votre session a expiré. Reconnectez-vous.";
    if (error.status === 400)
      return "Vérifiez les champs : une valeur n’est pas acceptée.";
    if ([403, 404, 409].includes(error.status)) return `${error.message}.`;
  }
  return "Le service ne répond pas. Réessayez dans un instant.";
}

export function MyFamily() {
  const { data, failed, reload } = useApi<Family>("/family");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [done, setDone] = useState("");
  const status = useRef<HTMLParagraphElement>(null);
  const problem = useRef<HTMLParagraphElement>(null);

  const run: Run = async ({ path, ...options }, success) => {
    if (busy) return false;
    setBusy(true);
    setError(undefined);
    setDone("");
    let worked = false;
    try {
      await api(path, options);
      worked = true;
      setDone(success);
      // The button pressed may be gone after the reload.
      status.current?.focus();
    } catch (caught) {
      flushSync(() => setError(explain(caught)));
      problem.current?.focus();
    }
    reload();
    setBusy(false);
    return worked;
  };

  if (!data) {
    return failed ? (
      <LoadProblem onRetry={reload} />
    ) : (
      <p role="status" className="mt-6">
        Chargement…
      </p>
    );
  }
  return (
    <>
      {failed && (
        <div role="alert" className={`mt-6 ${waitNotice}`}>
          <p>La page n’est plus à jour : le service ne répond pas.</p>
          <button onClick={reload} className={`${secondaryButton} mt-3`}>
            Réessayer
          </button>
        </div>
      )}
      {error && (
        <p
          role="alert"
          ref={problem}
          tabIndex={-1}
          className={`mt-6 ${badNotice}`}
        >
          {error}
        </p>
      )}
      {/* Always on the page: screen readers only announce changes inside it. */}
      <p
        role="status"
        ref={status}
        tabIndex={-1}
        className={done && `mt-6 ${goodNotice}`}
      >
        {done}
      </p>

      {data.invitations.length > 0 && (
        <section aria-labelledby="invitations-title" className={`mt-6 ${card}`}>
          <h2 id="invitations-title" className={cardTitle}>
            Invitations à répondre
          </h2>
          <ul className="mt-3 divide-y divide-[#DCEBE8]">
            {data.invitations.map((person) => (
              <Invitation key={person.id} person={person} busy={busy} run={run} />
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="people-title" className={`mt-6 ${card}`}>
        <h2 id="people-title" className={cardTitle}>
          Les personnes que j’aide
        </h2>
        {data.people.length === 0 ? (
          <p className={`mt-3 ${muted}`}>
            Vous n’aidez personne pour le moment.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[#DCEBE8]">
            {data.people.map((person) => (
              <Helped key={person.id} person={person} busy={busy} run={run} />
            ))}
          </ul>
        )}
        <AddChild busy={busy} run={run} />
      </section>

      <section aria-labelledby="caregivers-title" className={`mt-6 ${card}`}>
        <h2 id="caregivers-title" className={cardTitle}>
          Qui peut m’aider
        </h2>
        <p className={`mt-2 ${muted}`}>
          Un proche voit seulement ce que vous ouvrez. Vous pouvez changer ou
          retirer ses accès à tout moment.
        </p>
        {data.caregivers.length === 0 ? (
          <p className="mt-3">Personne n’a accès à vos informations.</p>
        ) : (
          <ul className="mt-3 divide-y divide-[#DCEBE8]">
            {data.caregivers.map((person) => (
              <Caregiver
                // Starts again from what was saved.
                key={`${person.id} ${JSON.stringify(person.can)}`}
                person={person}
                busy={busy}
                run={run}
              />
            ))}
          </ul>
        )}
        <InviteCaregiver busy={busy} run={run} />
      </section>
    </>
  );
}

type RowProps = { person: FamilyLink; busy: boolean; run: Run };

function Invitation({ person, busy, run }: RowProps) {
  const name = nameOf(person);
  const path = `/family/links/${person.id}`;
  return (
    <li className="py-4">
      <p className="text-lg font-semibold">{name}</p>
      <p>vous demande de l’aider. Vous pourrez :</p>
      <ul className="mt-1 list-disc pl-6">
        {areas
          .filter(({ key }) => person.can[key])
          .map(({ key, label }) => (
            <li key={key}>{label}</li>
          ))}
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          onClick={() =>
            run(
              { path: `${path}/accept`, method: "POST" },
              `Vous pouvez maintenant aider ${name}.`,
            )
          }
          aria-disabled={busy}
          aria-label={`Accepter l’invitation de ${name}`}
          className={primaryButton}
        >
          Accepter
        </button>
        <button
          onClick={() =>
            run({ path, method: "DELETE" }, `Invitation de ${name} refusée.`)
          }
          aria-disabled={busy}
          aria-label={`Refuser l’invitation de ${name}`}
          className={secondaryButton}
        >
          Refuser
        </button>
      </div>
    </li>
  );
}

function Helped({ person, busy, run }: RowProps) {
  const name = nameOf(person);
  const isChild = person.kind === "guardian";

  function stop() {
    if (
      !window.confirm(
        isChild
          ? `Supprimer le profil de ${name} ? C’est possible seulement s’il est vide.`
          : `Ne plus aider ${name} ? Vous perdez vos accès.`,
      )
    ) {
      return;
    }
    return isChild
      ? run(
          { path: `/family/children/${person.patientId}`, method: "DELETE" },
          `Le profil de ${name} est supprimé.`,
        )
      : run(
          { path: `/family/links/${person.id}`, method: "DELETE" },
          `Vous n’aidez plus ${name}.`,
        );
  }

  return (
    <li className="py-4">
      <p className="text-lg font-semibold">{name}</p>
      {isChild && <p className={muted}>Enfant sans compte</p>}
      <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
        {areas
          .filter(({ key }) => person.can[key])
          .map(({ key, short, href }) => (
            <li key={key}>
              <Link href={`${href}?pour=${person.patientId}`} className={link}>
                {short}
                <span className="sr-only"> de {name}</span>
              </Link>
            </li>
          ))}
      </ul>
      <button
        onClick={stop}
        aria-disabled={busy}
        aria-label={
          isChild ? `Supprimer le profil de ${name}` : `Ne plus aider ${name}`
        }
        className={`${dangerButton} mt-4`}
      >
        {isChild ? "Supprimer le profil" : "Ne plus aider"}
      </button>
    </li>
  );
}

function Caregiver({ person, busy, run }: RowProps) {
  const [can, setCan] = useState<Can>(person.can);
  const name = nameOf(person);
  const path = `/family/links/${person.id}`;
  const changed = areas.some(({ key }) => can[key] !== person.can[key]);
  const nothing = !areas.some(({ key }) => can[key]);
  return (
    <li className="py-4">
      <p className="text-lg font-semibold">{name}</p>
      <p className={muted}>
        {relationships[person.relationship]}
        {person.status === "pending" && " · Invitation envoyée, sans réponse"}
      </p>
      <AccessSwitches
        legend={`${name} peut`}
        value={can}
        onChange={setCan}
      />
      {nothing && (
        <p className="mt-2 text-red-800">
          Pour fermer tous les accès, retirez cette personne.
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        {changed && !nothing && (
          <button
            onClick={() =>
              run(
                { path, method: "PATCH", body: { can } },
                `Les accès de ${name} sont enregistrés.`,
              )
            }
            aria-disabled={busy}
            aria-label={`Enregistrer les accès de ${name}`}
            className={primaryButton}
          >
            Enregistrer
          </button>
        )}
        <button
          onClick={() => {
            if (
              window.confirm(
                `Retirer ${name} ? Cette personne ne verra plus rien.`,
              )
            ) {
              void run(
                { path, method: "DELETE" },
                `${name} n’a plus accès à vos informations.`,
              );
            }
          }}
          aria-disabled={busy}
          aria-label={`Retirer ${name}`}
          className={dangerButton}
        >
          Retirer
        </button>
      </div>
    </li>
  );
}
