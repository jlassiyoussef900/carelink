import { title } from "@/lib/doctor-theme";

/** The eight-point star of Tunisian doors and tiles (khatem), with a medical cross. */
export const STAR =
  "M16 1l4.39 4.39h6.22v6.22L31 16l-4.39 4.39v6.22h-6.22L16 31l-4.39-4.39H5.39v-6.22L1 16l4.39-4.39V5.39h6.22Z";

export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <path d={STAR} fill="#0B6E4F" />
      <path
        d="M16 4l3.51 3.51h4.98v4.98L28 16l-3.51 3.51v4.98h-4.98L16 28l-3.51-3.51H7.51v-4.98L4 16l3.51-3.51V7.51h4.98Z"
        fill="none"
        stroke="#8FD3B0"
        strokeWidth="0.8"
      />
      <path
        d="M13.6 9.5h4.8v4.1h4.1v4.8h-4.1v4.1h-4.8v-4.1H9.5v-4.8h4.1Z"
        fill="#fff"
      />
    </svg>
  );
}

/**
 * The mark and the name. The same star is the browser icon: change
 * `app/icon.svg` too.
 */
export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-2.5 ${title} text-[1.4rem] sm:text-[1.65rem] leading-none ${light ? "text-white" : "text-[#0F1E1B]"}`}
    >
      <LogoMark />
      CareLink
    </span>
  );
}
