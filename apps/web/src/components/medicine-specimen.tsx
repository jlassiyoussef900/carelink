import type { ReactNode } from "react";

/**
 * Drawn specimens of the forms of medicine, one family: same light from the top
 * left, same soft shadow, a coloured plate per form. They show a form, never a
 * real product (our brands are invented).
 */
const shadow = (cx: number, rx: number) => (
  <ellipse cx={cx} cy="52" rx={rx} ry="3.2" fill="rgb(15 30 27 / 0.14)" />
);

const forms: Record<string, { plate: string; drawing: ReactNode }> = {
  comprimé: {
    plate: "#E1EEE5",
    drawing: (
      <>
        {shadow(32, 20)}
        {/* The tablet behind, seen from the side. */}
        <ellipse cx="40" cy="38" rx="13" ry="6" fill="#D3DCD6" />
        <ellipse cx="40" cy="35.5" rx="13" ry="6" fill="#FBFBF8" />
        <ellipse
          cx="40"
          cy="35.5"
          rx="9.5"
          ry="4"
          fill="none"
          stroke="#E2E8E4"
        />
        {/* The tablet in front, seen from above, with its score line. */}
        <circle cx="25" cy="30" r="14.5" fill="#CBD5CF" />
        <circle cx="24" cy="28.5" r="14" fill="#FFFFFF" />
        <circle
          cx="24"
          cy="28.5"
          r="10.5"
          fill="none"
          stroke="#E4EAE6"
          strokeWidth="1.4"
        />
        <path
          d="M14.5 28.5h19"
          stroke="#B8C6BE"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M15 22a11 11 0 0 1 8-5"
          stroke="#fff"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.9"
        />
      </>
    ),
  },
  gélule: {
    plate: "#F6E2D4",
    drawing: (
      <>
        {shadow(32, 21)}
        <g transform="rotate(-32 32 30)">
          <rect x="12" y="21" width="40" height="17" rx="8.5" fill="#F3EEE4" />
          <path d="M32 21h11.5a8.5 8.5 0 0 1 0 17H32Z" fill="#C4532E" />
          <path d="M32 21h-1.5v17H32Z" fill="#A9431F" />
          <rect
            x="15"
            y="24"
            width="34"
            height="3.2"
            rx="1.6"
            fill="#fff"
            opacity="0.65"
          />
        </g>
        <g transform="rotate(18 44 44) translate(30 36)">
          <rect width="22" height="9.5" rx="4.75" fill="#F3EEE4" />
          <path d="M11 0h6.25a4.75 4.75 0 0 1 0 9.5H11Z" fill="#C4532E" />
          <rect
            x="2"
            y="1.8"
            width="18"
            height="1.8"
            rx="0.9"
            fill="#fff"
            opacity="0.6"
          />
        </g>
      </>
    ),
  },
  spray: {
    plate: "#DFE7F1",
    drawing: (
      <>
        {shadow(30, 17)}
        {/* The canister, then the body and the mouthpiece. */}
        <rect x="24" y="6" width="14" height="22" rx="3.5" fill="#C9D3DF" />
        <rect
          x="26"
          y="8"
          width="3"
          height="16"
          rx="1.5"
          fill="#fff"
          opacity="0.7"
        />
        <path d="M20 20h22v26a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4Z" fill="#2D5A8E" />
        <path d="M14 40h10v10h-6a4 4 0 0 1-4-4Z" fill="#F3EEE4" />
        <rect
          x="23"
          y="23"
          width="3.5"
          height="22"
          rx="1.75"
          fill="#fff"
          opacity="0.28"
        />
        <path
          d="M28 32h9"
          stroke="#fff"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.6"
        />
      </>
    ),
  },
};

const box = {
  plate: "#ECEBE6",
  drawing: (
    <>
      {shadow(32, 22)}
      <path d="M12 22l8-8h32l-8 8Z" fill="#D9D7CF" />
      <path d="M44 22l8-8v28l-8 8Z" fill="#C4C2B9" />
      <rect x="12" y="22" width="32" height="28" rx="1.5" fill="#FBFAF7" />
      <path
        d="M28 29v14m-7-7h14"
        stroke="#0B6E4F"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
    </>
  ),
};

/** Always next to the name and the form, so screen readers skip it. */
export function MedicineSpecimen({
  form,
  className = "size-16",
}: {
  form: string;
  className?: string;
}) {
  const { plate, drawing } = forms[form] ?? box;
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={`shrink-0 rounded-2xl ${className}`}
    >
      <rect width="64" height="64" fill={plate} />
      {drawing}
    </svg>
  );
}
