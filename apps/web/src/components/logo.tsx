import { title } from "@/lib/doctor-theme";

/**
 * Two linked capsules: the link between people, and the medicine.
 * The same drawing is the browser icon: change `app/icon.svg` too.
 */
export function Logo() {
  return (
    <span
      className={`inline-flex items-center gap-2 ${title} text-xl text-[#0B5750]`}
    >
      <svg viewBox="0 0 32 32" aria-hidden="true" className="size-8">
        <rect width="32" height="32" rx="9" fill="#0B5750" />
        <g transform="rotate(-45 16 16)" fill="none" strokeWidth="3">
          <rect x="13.5" y="11.5" width="14" height="9" rx="4.5" stroke="#7FD6C6" />
          <rect x="4.5" y="11.5" width="14" height="9" rx="4.5" stroke="#fff" />
          <path d="M13.5 16a4.5 4.5 0 0 1 4.5-4.5h2" stroke="#7FD6C6" />
        </g>
      </svg>
      CareLink
    </span>
  );
}
