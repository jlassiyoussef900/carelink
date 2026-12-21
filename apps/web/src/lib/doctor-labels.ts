import type { ConsultationType, Language } from "./types";

export const languageText: Record<Language, string> = {
  ar: "Arabe",
  fr: "Français",
  en: "Anglais",
  it: "Italien",
  de: "Allemand",
};

export const consultationText: Record<ConsultationType, string> = {
  clinic: "Au cabinet",
  home: "À domicile",
};
