import type { ReactNode } from "react";

/**
 * Simple drawings of medicines, in two colours: `--ink` and `--paper`.
 * They show a kind of medicine, never a real product.
 */
const drawings = {
  tablet: (
    <>
      <circle cx="32" cy="32" r="22" fill="var(--ink)" />
      <path d="M17.5 46.5 46.5 17.5" stroke="var(--paper)" strokeWidth="3" />
    </>
  ),
  capsule: (
    <g transform="rotate(45 32 32)" stroke="var(--ink)" strokeWidth="3">
      <rect x="21" y="6" width="22" height="52" rx="11" fill="var(--paper)" />
      <path d="M21 32V17a11 11 0 0 1 22 0v15Z" fill="var(--ink)" />
    </g>
  ),
  spray: (
    <g stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round">
      <rect x="25" y="6" width="18" height="22" rx="4" fill="var(--paper)" />
      <path
        d="M21 22h26v33a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3V45a3 3 0 0 1 3-3h6Z"
        fill="var(--ink)"
      />
      <path d="M28 31h12" stroke="var(--paper)" strokeLinecap="round" />
    </g>
  ),
  blister: (
    <>
      <rect x="12" y="5" width="40" height="54" rx="6" fill="var(--ink)" />
      {[17, 32, 47].flatMap((y) =>
        [23, 41].map((x) => (
          <circle key={`${x} ${y}`} cx={x} cy={y} r="5.5" fill="var(--paper)" />
        )),
      )}
    </>
  ),
  box: (
    <>
      <rect x="7" y="16" width="50" height="34" rx="4" fill="var(--ink)" />
      <path
        d="M32 25v16m-8-8h16"
        stroke="var(--paper)"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </>
  ),
} satisfies Record<string, ReactNode>;

type DrawingName = keyof typeof drawings;

/** Always next to a text or only for the look, so hidden from screen readers. */
function Drawing({
  name,
  className,
}: {
  name: DrawingName;
  className: string;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      fill="none"
      className={`shrink-0 ${className}`}
    >
      {drawings[name]}
    </svg>
  );
}

const byForm: Partial<Record<string, DrawingName>> = {
  comprimé: "tablet",
  gélule: "capsule",
  spray: "spray",
};

/** The form of a medicine, or a box for a form without a drawing. */
export function MedicineDrawing({ form }: { form: string }) {
  return (
    <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-[14px] bg-[#E6F5F1]">
      <Drawing
        name={byForm[form] ?? "box"}
        className="size-10 [--ink:#0F766E] [--paper:#fff]"
      />
    </span>
  );
}

const scattered: { name: DrawingName; className: string }[] = [
  {
    name: "capsule",
    className:
      "-top-4 -right-3 size-28 sm:size-40 lg:right-[21rem] lg:top-4 lg:size-28",
  },
  {
    name: "blister",
    className: "hidden lg:block right-6 top-10 size-56 rotate-12",
  },
  {
    name: "tablet",
    className:
      "-bottom-8 -left-8 size-28 lg:top-64 lg:bottom-auto lg:left-auto lg:right-56 lg:size-20",
  },
  {
    name: "spray",
    className: "hidden xl:block right-2 bottom-4 size-40 -rotate-12",
  },
];

/** Light shapes behind a dark green block, which must be `relative isolate`. */
export function MedicineBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      <div className="relative mx-auto h-full max-w-[84rem]">
        {scattered.map(({ name, className }) => (
          <Drawing
            key={name}
            name={name}
            className={`absolute opacity-15 [--ink:#fff] [--paper:#0B5750] ${className}`}
          />
        ))}
      </div>
    </div>
  );
}
