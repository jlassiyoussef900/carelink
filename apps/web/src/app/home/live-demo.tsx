"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/icons";
import { shadow, title } from "@/lib/doctor-theme";

/**
 * The home page's example: what really happens after a search, in four steps.
 * Invented demo doctor, hidden from screen readers (the text beside it says the
 * same), with a pause button. Still for people who reduce motion.
 */
const steps = ["choose", "sent", "confirmed", "queue"] as const;
type Step = (typeof steps)[number];
const times = ["09:30", "10:00", "11:30", "14:00", "15:30", "16:00"];

const stillQuery = "(prefers-reduced-motion: reduce)";
function subscribe(onChange: () => void) {
  const query = window.matchMedia(stillQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function LiveDemo() {
  // On the server, and for people who reduce motion, the example stays still.
  const still = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(stillQuery).matches,
    () => true,
  );
  const [paused, setPaused] = useState(false);
  const [index, setIndex] = useState(2);
  const playing = !still && !paused;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(
      () => setIndex((i) => (i + 1) % steps.length),
      2600,
    );
    return () => window.clearInterval(timer);
  }, [playing]);

  const step: Step = steps[index];

  return (
    <div className="relative mx-auto w-full max-w-sm lg:mx-0 lg:ml-auto">
      <div
        aria-hidden="true"
        className={`relative overflow-hidden rounded-[28px] bg-white p-5 text-[#0F1E1B] ${shadow}`}
      >
        <div className="flex items-center gap-3">
          <span
            className={`${title} grid size-12 place-items-center rounded-full bg-[#D9EBDF] text-xl text-[#08513A]`}
          >
            AD
          </span>
          <div className="min-w-0">
            <p className="font-medium">Dr Amira Demo-Trabelsi</p>
            <p className="text-sm text-[#4A5753]">Cardiologie · Tunis</p>
          </div>
          <span className="ml-auto flex items-center gap-1 text-sm font-medium text-[#08513A]">
            <Icon name="check" className="size-4" />
            Vérifiée
          </span>
        </div>

        <p className="mt-5 text-sm font-medium text-[#4A5753]">
          Mardi 22 décembre
        </p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {times.map((time) => {
            const picked = time === "14:00";
            return (
              <span
                key={time}
                className={`rounded-xl border px-2 py-2 text-center text-sm tabular-nums transition-colors duration-500 ${
                  picked
                    ? "border-[#0B6E4F] bg-[#0B6E4F] text-white"
                    : "border-[#E3E1D9] text-[#0F1E1B]"
                }`}
              >
                {time}
              </span>
            );
          })}
        </div>

        <div className="relative mt-5 h-[5.5rem]">
          <Status shown={step === "choose"} tone="plain">
            <span className="text-[#4A5753]">Créneau choisi</span>
            <span className={`${title} text-2xl`}>Mardi à 14:00</span>
          </Status>
          <Status shown={step === "sent"} tone="wait">
            <span>Demande envoyée</span>
            <span className={`${title} text-2xl`}>Le médecin confirme…</span>
          </Status>
          <Status shown={step === "confirmed"} tone="good">
            <span className="flex items-center gap-1">
              <Icon name="check" className="size-4" /> Confirmé
            </span>
            <span className={`${title} text-2xl`}>Rendez-vous demain</span>
          </Status>
          <Status shown={step === "queue"} tone="warm">
            <span>Salle d’attente</span>
            <span className={`${title} text-2xl`}>Vous êtes le prochain</span>
          </Status>
        </div>

        <div className="mt-4 flex gap-1.5">
          {steps.map((name, i) => (
            <span
              key={name}
              className={`h-1 flex-1 rounded-full transition-colors duration-500 ${i <= index ? "bg-[#0B6E4F]" : "bg-[#E3E1D9]"}`}
            />
          ))}
        </div>
      </div>
      {!still && (
        <button
          type="button"
          onClick={() => setPaused((on) => !on)}
          className="mt-3 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-3 text-sm text-[#C9E3D3] underline decoration-1 underline-offset-4 hover:text-white"
        >
          {playing ? "Mettre l’exemple en pause" : "Lire l’exemple"}
        </button>
      )}
    </div>
  );
}

const tones = {
  plain: "bg-[#F6F5F1] text-[#0F1E1B]",
  wait: "bg-[#FDEDC0] text-[#5C4300]",
  good: "bg-[#D9EBDF] text-[#08513A]",
  warm: "bg-[#F7DCCB] text-[#5E2412]",
};

function Status({
  shown,
  tone,
  children,
}: {
  shown: boolean;
  tone: keyof typeof tones;
  children: React.ReactNode;
}) {
  return (
    <p
      className={`absolute inset-0 flex flex-col justify-center gap-0.5 rounded-2xl px-4 text-sm font-medium transition-[opacity,transform] duration-500 ease-out ${tones[tone]} ${
        shown
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-2 opacity-0"
      }`}
    >
      {children}
    </p>
  );
}
