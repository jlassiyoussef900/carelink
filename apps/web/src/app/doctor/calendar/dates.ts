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

/** The Monday of a day's week, YYYY-MM-DD (the weeks start on Monday). */
export function mondayOf(date: string) {
  const day = new Date(date.slice(0, 10) + "T12:00:00Z");
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  return day.toISOString().slice(0, 10);
}

/** The Monday of the week before (-1) or after (+1) a day's week. */
export function otherWeek(date: string, weeks: number) {
  const monday = new Date(mondayOf(date) + "T12:00:00Z");
  monday.setUTCDate(monday.getUTCDate() + 7 * weeks);
  return monday.toISOString().slice(0, 10);
}
