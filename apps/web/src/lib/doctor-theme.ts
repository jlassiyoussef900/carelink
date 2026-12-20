import { Bricolage_Grotesque, Figtree } from "next/font/google";

/**
 * Look shared by the doctor pages. Colours were chosen for contrast: text is at
 * least 4.5:1 on its background, and field and button borders at least 3:1.
 */
const bodyFont = Figtree({ variable: "--font-figtree", subsets: ["latin"] });
const titleFont = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});

/** Goes on the outermost element: fonts, colours and a clear keyboard focus. */
export const theme = `${bodyFont.variable} ${titleFont.variable} font-[family-name:var(--font-figtree)] text-[#12302D] [&_:focus-visible]:outline-3 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[#0B5750]`;

export const page = `${theme} flex-1 bg-[#F4FAF8]`;
const spacing = "mx-auto px-4 py-8 sm:px-5 sm:py-10";
export const container = `${spacing} max-w-6xl`;
export const narrowContainer = `${spacing} max-w-3xl`;

export const title =
  "font-[family-name:var(--font-bricolage)] font-bold tracking-tight";
export const pageTitle = `${title} text-3xl leading-tight sm:text-4xl`;
export const cardTitle = `${title} text-2xl`;
export const muted = "text-[#2F524C]";

export const card =
  "min-w-0 rounded-3xl border border-[#DCEBE8] bg-white p-4 sm:p-7";

const button =
  "inline-flex min-h-12 items-center justify-center rounded-[14px] border px-5 font-semibold disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60";
export const primaryButton = `${button} border-[#0F766E] bg-[#0F766E] text-white hover:bg-[#0B5750]`;
export const secondaryButton = `${button} border-[#6F918B] bg-white hover:bg-[#E6F5F1]`;
export const dangerButton = `${button} border-[#6F918B] bg-white text-red-800 hover:bg-red-50`;

/** For the less important steps, 44 px high. Add a text colour. */
export const textButton =
  "inline-flex min-h-11 items-center font-semibold underline underline-offset-4 hover:no-underline aria-disabled:cursor-not-allowed aria-disabled:opacity-60";

export const field =
  "min-h-12 rounded-[14px] border border-[#6F918B] bg-white px-3 py-2.5 text-base";
export const link =
  "font-semibold text-[#0B5750] underline underline-offset-4 hover:no-underline";

const notice = "rounded-2xl px-4 py-3";
export const goodNotice = `${notice} bg-[#D8EFEA] text-[#0B5750]`;
export const waitNotice = `${notice} bg-[#FDEDC0] text-[#5C4300]`;
export const badNotice = `${notice} bg-red-50 text-red-900`;

/** The warm touch: only for what needs the patient now (their turn, today, a dose). */
export const warm = "bg-[#FBDCCF] text-[#5E2412]";

export const avatar = `${title} grid shrink-0 place-items-center bg-[#D8EFEA] text-[#0B5750]`;

export const initials = (firstName: string, lastName: string) =>
  `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
