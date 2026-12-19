const dayAndTime = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Africa/Tunis',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
});
const timeOnly = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Africa/Tunis',
  hour: '2-digit',
  minute: '2-digit',
});

/** "vendredi 18 décembre à 14:00", Tunis time. */
export const dayText = (date: Date) => dayAndTime.format(date);
/** "14:00", Tunis time. */
export const timeText = (date: Date) => timeOnly.format(date);
