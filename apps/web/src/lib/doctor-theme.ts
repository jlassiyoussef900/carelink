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

/** A soft light from the top, so pages have depth without a second colour. */
export const page = `${theme} flex-1 bg-[#F4FAF8] bg-[radial-gradient(70rem_28rem_at_50%_-10rem,#DDF1EB_0,transparent_70%)] bg-no-repeat`;
const spacing = "mx-auto px-4 py-8 sm:px-5 sm:py-10";
export const container = `${spacing} max-w-6xl`;
export const narrowContainer = `${spacing} max-w-3xl`;

export const title =
  "font-[family-name:var(--font-bricolage)] font-bold tracking-tight";
export const pageTitle = `${title} text-3xl leading-tight sm:text-4xl`;
export const cardTitle = `${title} text-2xl`;
export const muted = "text-[#2F524C]";

/** Layered, quiet shadows: depth without lines. */
export const shadow =
  "shadow-[0_1px_2px_rgb(18_48_45/0.05),0_12px_32px_-16px_rgb(18_48_45/0.18)]";
export const card = `min-w-0 rounded-3xl border border-[#DCEBE8] bg-white p-4 sm:p-7 ${shadow}`;

/** Only for a whole card that is a link: it lifts a little under the pointer. */
export const interactiveCard = `${card} block transition-[transform,box-shadow,border-color] duration-300 ease-out hover:border-[#B9D6D0] hover:shadow-[0_2px_4px_rgb(18_48_45/0.06),0_22px_44px_-18px_rgb(18_48_45/0.28)] motion-safe:hover:-translate-y-1`;

/** A small label above a title. */
export const eyebrow =
  "text-sm font-semibold tracking-wide text-[#0F766E] uppercase";

const button =
  "inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-[14px] border px-5 font-semibold transition-[background-color,border-color,box-shadow,transform] duration-200 ease-out motion-safe:active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60";
export const primaryButton = `${button} border-[#0B5750] bg-[#0F766E] bg-[linear-gradient(180deg,#0F766E,#0B6760)] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_8px_18px_-8px_rgb(11_87_80/0.6)] hover:bg-[#0B5750] hover:bg-none hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_12px_24px_-10px_rgb(11_87_80/0.7)]`;
export const secondaryButton = `${button} border-[#6F918B] bg-white shadow-[0_1px_2px_rgb(18_48_45/0.06)] hover:border-[#0F766E] hover:bg-[#E6F5F1]`;
export const dangerButton = `${button} border-[#6F918B] bg-white text-red-800 hover:bg-red-50`;

/** For the less important steps, 44 px high. Add a text colour. */
export const textButton =
  "inline-flex min-h-11 items-center font-semibold underline underline-offset-4 hover:no-underline aria-disabled:cursor-not-allowed aria-disabled:opacity-60";

export const field =
  "min-h-12 rounded-[14px] border border-[#6F918B] bg-white px-3 py-2.5 text-base transition-[border-color,box-shadow] duration-200 hover:border-[#0F766E] focus:border-[#0F766E] focus:shadow-[0_0_0_4px_rgb(15_118_110/0.16)]";
export const link =
  "font-semibold text-[#0B5750] underline decoration-[#0F766E]/40 decoration-2 underline-offset-4 transition-[text-decoration-color] duration-200 hover:decoration-[#0B5750]";

const notice = "rounded-2xl px-4 py-3";
export const goodNotice = `${notice} bg-[#D8EFEA] text-[#0B5750]`;
export const waitNotice = `${notice} bg-[#FDEDC0] text-[#5C4300]`;
export const badNotice = `${notice} bg-red-50 text-red-900`;

/** The warm touch: only for what needs the patient now (their turn, today, a dose). */
export const warm = "bg-[#FBDCCF] text-[#5E2412]";

export const avatar = `${title} grid shrink-0 place-items-center bg-[#D8EFEA] text-[#0B5750]`;

export const initials = (firstName: string, lastName: string) =>
  `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
