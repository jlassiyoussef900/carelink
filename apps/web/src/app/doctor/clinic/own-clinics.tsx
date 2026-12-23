"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { explain } from "@/app/clinic/explain";
import { dayText } from "@/app/patient/documents/labels";
import { LoadProblem } from "@/components/load-problem";
import { api } from "@/lib/api";
import {
  badNotice,
  card,
  cardTitle,
  dangerButton,
  goodNotice,
  link,
  muted,
  primaryButton,
  waitNotice,
} from "@/lib/doctor-theme";
import type { DoctorClinic, DoctorClinics } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export function OwnClinics() {
  const { data, failed, reload } = useApi<DoctorClinics>("/doctors/me/clinic");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const currentTitle = useRef<HTMLHeadingElement>(null);

  if (failed) return <LoadProblem onRetry={reload} />;
  if (!data)
    return (
      <p role="status" className="mt-8">
        Chargement…
      </p>
    );
  const { current, invitations } = data;

  async function run(change: () => Promise<unknown>, message: string) {
    if (busy) return;
    setBusy(true);
    setDone("");
    setError("");
    try {
      await change();
      setDone(message);
      // The button that was pressed is gone.
      currentTitle.current?.focus({ preventScroll: true });
    } catch (caught) {
      setError(explain(caught));
    } finally {
      setBusy(false);
      reload();
    }
  }
  const accept = ({ id, name }: DoctorClinic) =>
    run(
      () => api(`/doctors/me/clinic/${id}/accept`, { method: "POST" }),
      `Vous êtes maintenant sur la page de ${name}`,
    );
  function leave({ id, name, acceptedAt }: DoctorClinic) {
    const question = acceptedAt
      ? `Quitter ${name} ? Vous n’apparaîtrez plus sur sa page. Vos rendez-vous ne changent pas.`
      : `Refuser l’invitation de ${name} ?`;
    if (!window.confirm(question)) return;
    return run(
      () => api(`/doctors/me/clinic/${id}`, { method: "DELETE" }),
      acceptedAt ? `Vous avez quitté ${name}` : "Invitation refusée",
    );
  }

  return (
    <>
      <p role="status" className={done && `${goodNotice} mt-6`}>
        {done}
      </p>
      {error && (
        <p role="alert" className={`${badNotice} mt-6`}>
          {error}
        </p>
      )}

      <section aria-labelledby="current-title" className={`${card} mt-6`}>
        <h2
          id="current-title"
          ref={currentTitle}
          tabIndex={-1}
          className={cardTitle}
        >
          Où vous exercez
        </h2>
        {current ? (
          <>
            <ClinicLines clinic={current} />
            <button
              type="button"
              aria-disabled={busy}
              onClick={() => leave(current)}
              className={`${dangerButton} mt-4`}
            >
              Quitter la clinique
            </button>
          </>
        ) : (
          <p className={`mt-3 ${muted}`}>
            Vous n’êtes dans aucune clinique sur CareLink.
          </p>
        )}
      </section>

      <section aria-labelledby="invitations-title" className={`${card} mt-6`}>
        <h2 id="invitations-title" className={cardTitle}>
          Invitations
        </h2>
        {invitations.length === 0 ? (
          <p className={`mt-3 ${muted}`}>Aucune invitation pour l’instant.</p>
        ) : (
          <>
            {current && (
              <p className={`${waitNotice} mt-3`}>
                Vous pouvez être dans une seule clinique. Quittez {current.name}{" "}
                avant d’en rejoindre une autre.
              </p>
            )}
            <div className="mt-4">
              <h3 className="font-semibold">Si vous acceptez</h3>
              <ul className="mt-1 list-disc space-y-1 pl-5">
                <li>
                  La clinique et ses patients vous voient sur sa page, et votre
                  page dit que vous y exercez.
                </li>
                <li>
                  La clinique voit des totaux par service : rendez-vous
                  confirmés, terminés, annulés et absences.{" "}
                  <strong>
                    Si vous êtes seul dans un service, ces totaux sont les
                    vôtres.
                  </strong>
                </li>
                <li>
                  Elle ne voit ni vos patients, ni vos horaires de rendez-vous,
                  ni vos notes. Vos secrétaires ne changent pas.
                </li>
              </ul>
            </div>
            <ul className="mt-4 divide-y divide-[#DCEBE8]">
              {invitations.map((clinic) => (
                <li key={clinic.id} className="py-4">
                  <ClinicLines clinic={clinic} />
                  <div className="mt-4 flex flex-wrap gap-3">
                    {!current && (
                      <button
                        type="button"
                        aria-disabled={busy}
                        onClick={() => accept(clinic)}
                        className={primaryButton}
                      >
                        Accepter
                        <span className="sr-only">
                          {" "}
                          l’invitation de {clinic.name}
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      aria-disabled={busy}
                      onClick={() => leave(clinic)}
                      className={dangerButton}
                    >
                      Refuser
                      <span className="sr-only">
                        {" "}
                        l’invitation de {clinic.name}
                      </span>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  );
}

function ClinicLines({ clinic }: { clinic: DoctorClinic }) {
  const since = clinic.acceptedAt ?? clinic.invitedAt;
  return (
    <div className="mt-3">
      <p className="text-lg">
        <Link href={`/clinics/${clinic.id}`} className={link}>
          {clinic.name}
        </Link>
      </p>
      <p className={muted}>
        {clinic.address}, {clinic.city.name}
      </p>
      <p className="mt-1">
        {clinic.department ? `Service : ${clinic.department}` : "Sans service"}{" "}
        · {clinic.acceptedAt ? "depuis le" : "invitation du"}{" "}
        {dayText(since.slice(0, 10))}
      </p>
    </div>
  );
}
