import type { StaticImageData } from "next/image";
import doctorConfirms from "@/assets/art/doctor-confirms.webp";
import doctor from "@/assets/art/doctor.webp";
import family from "@/assets/art/family.webp";
import hero from "@/assets/art/hero.webp";
import lab from "@/assets/art/lab.webp";
import medicines from "@/assets/art/medicines.webp";
import pharmacy from "@/assets/art/pharmacy.webp";
import record from "@/assets/art/record.webp";
import signIn from "@/assets/art/sign-in.webp";
import treatments from "@/assets/art/treatments.webp";
import waitingRoom from "@/assets/art/waiting-room.webp";

/**
 * The illustrations of the site, one per part of the app, generated with
 * Figma AI (2026-12-21) in the colours of `doctor-theme.ts`. They sit on
 * `artBackground`, so a card of that colour hides their edges.
 */
export const art = {
  hero,
  doctor,
  doctorConfirms,
  waitingRoom,
  medicines,
  pharmacy,
  lab,
  treatments,
  record,
  family,
  signIn,
} satisfies Record<string, StaticImageData>;

export const artBackground = "bg-[#F5F2EA]";
