"use client";

import { LoadProblem } from "@/components/load-problem";
import {
  card,
  cardTitle,
  link,
  muted,
  secondaryButton,
} from "@/lib/doctor-theme";
import { useApi } from "@/lib/use-api";

type Mail = {
  to: string;
  subject: string;
  text: string;
  link: string;
  sentAt: string;
};

const timeFormat = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Africa/Tunis",
  hour: "2-digit",
  minute: "2-digit",
});

export function Outbox() {
  const mails = useApi<Mail[]>("/dev/outbox");
  if (!mails.data) {
    return mails.failed ? (
      <LoadProblem onRetry={mails.reload} />
    ) : (
      <p role="status" className="mt-6">
        Chargement…
      </p>
    );
  }
  return (
    <>
      <button onClick={mails.reload} className={`mt-6 ${secondaryButton}`}>
        Actualiser
      </button>
      {mails.data.length === 0 ? (
        <p className="mt-6">Aucun message pour le moment.</p>
      ) : (
        <ul className="mt-6 grid gap-4">
          {mails.data.map((mail) => (
            <li key={mail.link} className={card}>
              <h2 className={cardTitle}>{mail.subject}</h2>
              <p className={`mt-1 break-words ${muted}`}>
                À {mail.to}, à {timeFormat.format(new Date(mail.sentAt))}
              </p>
              <p className="mt-3">{mail.text}</p>
              <p className="mt-3">
                <a href={mail.link} className={link}>
                  Ouvrir le lien
                </a>
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
