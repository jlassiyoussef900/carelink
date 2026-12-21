import type { Can, Relationship } from "@/lib/types";

export const areas: {
  key: keyof Can;
  /** For a link. */
  short: string;
  /** What a caregiver can do there. */
  label: string;
  href: string;
}[] = [
  {
    key: "appointments",
    short: "Rendez-vous",
    label: "Rendez-vous : voir, prendre, déplacer, annuler",
    href: "/patient/appointments",
  },
  {
    key: "treatments",
    short: "Traitements",
    label: "Traitements : voir, noter les prises",
    href: "/patient/treatments",
  },
  {
    key: "record",
    short: "Dossier médical",
    label: "Dossier médical : lire seulement",
    href: "/patient/record",
  },
];

/** What the helper is to the person helped. */
export const relationships: Record<Relationship, string> = {
  parent: "Parent",
  child: "Enfant",
  spouse: "Conjoint",
  sibling: "Frère ou sœur",
  other: "Autre",
};
