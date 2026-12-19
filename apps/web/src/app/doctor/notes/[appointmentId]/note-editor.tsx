"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { LoadProblem } from "@/components/load-problem";
import { ApiError, api } from "@/lib/api";
import {
  badNotice,
  card,
  field,
  goodNotice,
  link,
  muted,
  pageTitle,
  primaryButton,
} from "@/lib/doctor-theme";
import type { NoteView } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { momentDayText, timeText } from "../../calendar/dates";

export function NoteEditor({ appointmentId }: { appointmentId: string }) {
  const view = useApi<NoteView>(`/doctors/me/notes/${appointmentId}`);

  if (
    view.error instanceof ApiError &&
    [400, 404].includes(view.error.status)
  ) {
    return (
      <>
        <h1 className={pageTitle}>Rendez-vous introuvable</h1>
        <p className="mt-4">
          Ce rendez-vous n’existe pas ou n’est pas l’un des vôtres.{" "}
          <Link href="/doctor/calendar" className={link}>
            Retour au calendrier
          </Link>
        </p>
      </>
    );
  }
  if (view.failed) return <LoadProblem onRetry={view.reload} />;
  if (!view.data) {
    return (
      <p role="status" className="mt-6">
        Chargement…
      </p>
    );
  }
  return (
    <NoteForm
      appointmentId={appointmentId}
      view={view.data}
      onSaved={view.setData}
    />
  );
}

function NoteForm({
  appointmentId,
  view,
  onSaved,
}: {
  appointmentId: string;
  view: NoteView;
  onSaved: (view: NoteView) => void;
}) {
  const { appointment, note } = view;
  const [text, setText] = useState(note?.text ?? "");
  const [followUpOn, setFollowUpOn] = useState(
    note?.followUpOn?.slice(0, 10) ?? "",
  );
  const [followUpDone, setFollowUpDone] = useState(
    Boolean(note?.followUpDoneAt),
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ good: boolean; text: string }>();
  const textBox = useRef<HTMLTextAreaElement>(null);
  const patient = `${appointment.patient.firstName} ${appointment.patient.lastName}`;
  // The first day a follow-up can be: the consultation's day in Tunis.
  const day = new Date(appointment.startsAt).toLocaleDateString("en-CA", {
    timeZone: "Africa/Tunis",
  });

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(undefined);
    try {
      const saved = await api<NoteView>(`/doctors/me/notes/${appointmentId}`, {
        method: "PUT",
        body: {
          text,
          followUpOn: followUpOn || null,
          followUpDone: followUpOn ? followUpDone : false,
        },
      });
      onSaved(saved);
      setMessage({ good: true, text: "Note enregistrée." });
    } catch (caught) {
      setMessage({
        good: false,
        text:
          caught instanceof ApiError
            ? caught.message
            : "La note n’a pas pu être enregistrée. Réessayez.",
      });
      textBox.current?.focus();
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <p>
        <Link href="/doctor/calendar" className={link}>
          ← Calendrier
        </Link>
      </p>
      <h1 className={`mt-2 ${pageTitle}`}>Note de consultation</h1>
      <p className={`mt-3 text-lg ${muted}`}>
        {patient},{" "}
        <span className="first-letter:uppercase">
          {momentDayText(appointment.startsAt)}
        </span>{" "}
        à {timeText(appointment.startsAt)}.
      </p>
      <p className={`mt-2 ${muted}`}>
        Cette note est privée : seul vous la lisez. Elle ne va pas dans le
        dossier du patient.
      </p>

      <form onSubmit={save} className={`mt-6 grid gap-4 ${card}`}>
        <label className="grid min-w-0 gap-1 font-semibold">
          Note
          <textarea
            ref={textBox}
            required
            rows={8}
            maxLength={4000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className={`${field} w-full min-w-0`}
          />
        </label>
        <label className="grid min-w-0 gap-1 font-semibold">
          Suivi le{" "}
          <span className={`text-sm font-normal ${muted}`}>
            (facultatif : revoir ou rappeler le patient)
          </span>
          <input
            type="date"
            min={day}
            value={followUpOn}
            onChange={(e) => setFollowUpOn(e.target.value)}
            className={`${field} w-full min-w-0 sm:w-60`}
          />
        </label>
        {followUpOn && (
          <label className="flex min-h-11 items-center gap-3 font-semibold">
            <input
              type="checkbox"
              checked={followUpDone}
              onChange={(e) => setFollowUpDone(e.target.checked)}
              className="size-5"
            />
            Suivi fait
          </label>
        )}
        <div>
          <button type="submit" className={primaryButton} disabled={busy}>
            {busy ? "Enregistrement…" : "Enregistrer la note"}
          </button>
        </div>
        <div role="status" aria-live="polite">
          {message && (
            <p className={message.good ? goodNotice : badNotice}>
              {message.text}
            </p>
          )}
        </div>
      </form>
    </>
  );
}
