import { Figtree, Fraunces } from "next/font/google";

/**
 * CareLink's look: a Tunisian pharmacy rather than a startup. Pharmacy-cross
 * green, near-black ink, whitewashed chalk, one terracotta for what needs the
 * patient now, and a serif for titles. Text is at least 4.5:1 on its
 * background, and field and button borders at least 3:1 (checked 2026-12-21).
 */
const bodyFont = Figtree({ variable: "--font-body", subsets: ["latin"] });
/** A soft, optical-size serif: rounder at large sizes, with a lively italic. */
const displayFont = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["SOFT", "WONK", "opsz"],
});

/** Goes on the outermost element: fonts, colours and a clear keyboard focus. */
export const theme = `${bodyFont.variable} ${displayFont.variable} font-[family-name:var(--font-body)] text-[#0F1E1B] [&_:focus-visible]:outline-3 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[#08513A]`;

export const page = `${theme} paper flex-1`;
const spacing = "mx-auto px-4 py-8 sm:px-6 sm:py-12";
export const container = `${spacing} max-w-6xl`;
export const narrowContainer = `${spacing} max-w-3xl`;

/** The serif has one weight: hierarchy comes from size, never from bold. */
export const title =
  "font-[family-name:var(--font-display)] font-[420] tracking-[-0.02em]";
export const pageTitle = `${title} text-4xl leading-[1.05] sm:text-5xl`;
export const cardTitle = `${title} text-[1.75rem] leading-tight`;
export const muted = "text-[#4A5753]";

/** A hairline on chalk is enough: no shadow on things that don't float. */
export const card =
  "min-w-0 rounded-[20px] border border-[#E3E1D9] bg-white p-5 sm:p-7";

/** Only for what floats above the page: menus, the example on the home page. */
export const shadow =
  "shadow-[0_1px_1px_rgb(15_30_27/0.04),0_18px_40px_-20px_rgb(15_30_27/0.28)]";

/** A whole card that is a link: the border darkens and it lifts a little. */
export const interactiveCard = `${card} block transition-[transform,border-color] duration-300 ease-out hover:border-[#0B6E4F] motion-safe:hover:-translate-y-0.5`;

const button =
  "inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full border px-5 font-medium sm:px-6 transition-[background-color,border-color,color,transform] duration-200 ease-out motion-safe:active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60";
export const primaryButton = `${button} border-[#0B6E4F] bg-[#0B6E4F] text-white hover:border-[#08513A] hover:bg-[#08513A]`;
export const secondaryButton = `${button} border-[#7D8A84] bg-white hover:border-[#0F1E1B] hover:bg-[#F6F5F1]`;
export const dangerButton = `${button} border-[#7D8A84] bg-white text-red-800 hover:border-red-800 hover:bg-red-50`;

/** For the less important steps, 44 px high. Add a text colour. */
export const textButton =
  "inline-flex min-h-11 cursor-pointer items-center font-medium underline decoration-1 underline-offset-4 hover:decoration-2 aria-disabled:cursor-not-allowed aria-disabled:opacity-60";

export const field =
  "min-h-12 rounded-xl border border-[#7D8A84] bg-white px-3.5 py-2.5 text-base transition-[border-color,box-shadow] duration-200 hover:border-[#0F1E1B] focus:border-[#0B6E4F] focus:shadow-[0_0_0_4px_rgb(11_110_79/0.14)]";
export const link =
  "font-medium text-[#08513A] underline decoration-[#0B6E4F]/40 decoration-1 underline-offset-4 transition-[text-decoration-color] duration-200 hover:decoration-[#08513A] hover:decoration-2";

const notice = "rounded-2xl px-4 py-3";
export const goodNotice = `${notice} bg-[#D9EBDF] text-[#08513A]`;
export const waitNotice = `${notice} bg-[#FDEDC0] text-[#5C4300]`;
export const badNotice = `${notice} bg-red-50 text-red-900`;

/** The warm touch: only for what needs the patient now (their turn, today, a dose). */
export const warm = "bg-[#F7DCCB] text-[#5E2412]";

export const avatar = `${title} grid shrink-0 place-items-center bg-[#D9EBDF] text-[#08513A]`;

export const initials = (firstName: string, lastName: string) =>
  `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
