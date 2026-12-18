/** Dates in Tunis, in French, for the doctor's calendar pages. */
const zone = { timeZone: "Africa/Tunis" } as const;

/** A day kept as a date only (YYYY-MM-DD or midnight UTC): "lundi 7 janvier". */
export function dayText(date: string, withYear = false) {
  return new Date(date.slice(0, 10) + "T12:00:00Z").toLocaleDateString(
    "fr-FR",
    {
      timeZone: "UTC",
      weekday: "long",
      day: "numeric",
      month: "long",
      ...(withYear ? { year: "numeric" } : {}),
    },
  );
}

/** A moment: "09:30". */
export function timeText(moment: string) {
  return new Date(moment).toLocaleTimeString("fr-FR", {
    ...zone,
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** A moment's day: "lundi 7 janvier 2030". */
export function momentDayText(moment: string) {
  return new Date(moment).toLocaleDateString("fr-FR", {
    ...zone,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** Today in Tunis, YYYY-MM-DD. */
export function today() {
  return new Date().toLocaleDateString("en-CA", zone);
}
