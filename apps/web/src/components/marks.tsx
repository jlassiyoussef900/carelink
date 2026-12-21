/**
 * Small drawn logos: one for each specialty, and the signs of a pharmacy and
 * of a laboratory. The text next to them always says the same thing.
 */
type Mark = { className?: string };

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

/** Paths drawn on a 24 × 24 grid, chosen from the specialty's name. */
const specialtyPaths: [RegExp, string][] = [
  [
    /cardio/i,
    "M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10ZM5 12h3.5l1.5-2.5 2.5 5 1.5-2.5H19",
  ],
  [
    /p[ée]diatr/i,
    "M12 20a6 6 0 1 0 0-12 6 6 0 0 0 0 12Zm-2.2-6.5h.01M14.2 13.5h.01M10 16.2c1.2 1 2.8 1 4 0M8.5 9 7 5.5M15.5 9 17 5.5",
  ],
  [
    /dermato/i,
    "M12 3.5s6 6.6 6 10.8a6 6 0 0 1-12 0C6 10.1 12 3.5 12 3.5Zm-2.5 11.2a2.6 2.6 0 0 0 2.5 2.6",
  ],
  [
    /ophtalm|yeux/i,
    "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  ],
  [/gyn[ée]co/i, "M12 14a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0 0v6.5M9 18h6"],
  [
    /orl/i,
    "M8 9a4 4 0 1 1 8 0c0 3-3 3.5-3 6.5a2.5 2.5 0 0 1-5 0M11 9a1.2 1.2 0 1 1 2.2.6",
  ],
  [
    /dent/i,
    "M7.5 4c-2.2 0-3.5 1.8-3 4.5.4 2 1.3 3 1.6 5.5.4 3.4 1 6 2.4 6s1.7-4 3.5-4 2.1 4 3.5 4 2-2.6 2.4-6c.3-2.5 1.2-3.5 1.6-5.5.5-2.7-.8-4.5-3-4.5-1.8 0-2.7 1-4.5 1S9.3 4 7.5 4Z",
  ],
  [
    /neuro|psych/i,
    "M9 4.5a3 3 0 0 0-3 3 3 3 0 0 0-1.5 5.5A3 3 0 0 0 8 18a3 3 0 0 0 4 1.5V5A3 3 0 0 0 9 4.5Zm6 0a3 3 0 0 1 3 3 3 3 0 0 1 1.5 5.5A3 3 0 0 1 16 18a3 3 0 0 1-4 1.5",
  ],
  [
    /rhumato|ortho/i,
    "M8 3.5a2.2 2.2 0 0 1 2.2 3l3.6 3.6a2.2 2.2 0 1 1 3 3l-3.6-3.6M16 20.5a2.2 2.2 0 0 1-2.2-3l-3.6-3.6a2.2 2.2 0 1 1-3-3",
  ],
];
const stethoscope =
  "M6 3.5v5a4.5 4.5 0 0 0 9 0v-5M10.5 13v2.5a4.5 4.5 0 0 0 9 0V13m0 0a2 2 0 1 0 0-.1";

export function SpecialtyMark({
  name,
  className = "size-5",
}: Mark & { name: string }) {
  const path =
    specialtyPaths.find(([test]) => test.test(name))?.[1] ?? stethoscope;
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d={path} {...stroke} />
    </svg>
  );
}

/** The green cross of Tunisian pharmacies. */
export function PharmacyMark({ className = "size-12" }: Mark) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={className}>
      <rect width="48" height="48" rx="14" fill="#0A3B2C" />
      <path d="M19 9h10v10h10v10H29v10H19V29H9V19h10Z" fill="#12A26F" />
      <path d="M21.5 12h5v9.5H36v5h-9.5V36h-5v-9.5H12v-5h9.5Z" fill="#8FE3B9" />
    </svg>
  );
}

/** A flask, for laboratories. */
export function LabMark({ className = "size-12" }: Mark) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={className}>
      <rect width="48" height="48" rx="14" fill="#DFE7F1" />
      <path
        d="M19.5 11h9M21 11v9l-7.5 13.5A3 3 0 0 0 16.1 38h15.8a3 3 0 0 0 2.6-4.5L27 20v-9"
        fill="#FFFFFF"
        stroke="#1F3F6B"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M16.5 29h15l3 4.5a3 3 0 0 1-2.6 4.5H16.1a3 3 0 0 1-2.6-4.5Z"
        fill="#23599E"
      />
      <circle cx="22" cy="33" r="1.6" fill="#DFE7F1" />
    </svg>
  );
}
