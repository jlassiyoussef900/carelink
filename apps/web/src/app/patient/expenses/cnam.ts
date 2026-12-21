export const CNAM_DAYS = 60;

export function cnamDeadline(spentOn: string): string {
  const d = new Date(spentOn + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + CNAM_DAYS);
  return d.toISOString().slice(0, 10);
}
