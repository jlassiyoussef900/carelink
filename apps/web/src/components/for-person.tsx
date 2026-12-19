"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { PersonContext } from "@/lib/acting-for";
import { card, goodNotice, link, muted } from "@/lib/doctor-theme";
import type { Can, Family } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { PersonSelect } from "./person-select";

type Props = { area: keyof Can; children: ReactNode };

const loading = (
  <p role="status" className={`mt-6 ${muted}`}>
    Chargement…
  </p>
);

/** Shows `children` for the person in `?pour=`, with "Pour qui ?" above. */
export function ForPerson(props: Props) {
  // Next.js only reads the URL inside <Suspense>.
  return (
    <Suspense fallback={loading}>
      <PersonFromUrl {...props} />
    </Suspense>
  );
}

function PersonFromUrl({ area, children }: Props) {
  const pour = useSearchParams().get("pour");
  const router = useRouter();
  const path = usePathname();
  const family = useApi<Family>("/family");
  const people = family.data?.people.filter((person) => person.can[area]) ?? [];
  const person = people.find(({ patientId }) => patientId === pour);

  // Never show the user's own data under an address meant for someone else.
  if (pour && !person) {
    if (!family.data && !family.failed) {
      return loading;
    }
    return (
      <div role="alert" className={`mt-6 ${card}`}>
        <p>
          {family.failed
            ? "Le service ne répond pas. Réessayez dans un instant."
            : "Vous n’avez pas accès à cette page pour cette personne."}
        </p>
        <Link href={path} className={link}>
          Revenir à mes informations
        </Link>
      </div>
    );
  }
  return (
    <>
      {people.length > 0 && (
        <div className="mt-6">
          <PersonSelect
            people={people}
            value={pour ?? ""}
            onChange={(id) => router.push(id ? `${path}?pour=${id}` : path)}
          />
        </div>
      )}
      <p role="status" className={person && `mt-4 ${goodNotice}`}>
        {person && (
          <>
            Vous agissez pour{" "}
            <strong>
              {person.firstName} {person.lastName}
            </strong>
            .
          </>
        )}
      </p>
      {/* The key starts again from zero, so no data stays from someone else. */}
      <PersonContext value={person} key={person?.patientId ?? "me"}>
        {children}
      </PersonContext>
    </>
  );
}
