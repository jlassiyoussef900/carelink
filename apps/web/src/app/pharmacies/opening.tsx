import type { Pharmacy, PharmacyDuty } from "@/lib/types";

export const WEEKDAYS = [
  "Lundi",
  "Mardi",
  "Mercredi",
  "Jeudi",
  "Vendredi",
  "Samedi",
  "Dimanche",
];

const dayAndTime = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Africa/Tunis",
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});
const timeOnly = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Africa/Tunis",
  hour: "2-digit",
  minute: "2-digit",
});

/** "vendredi 18 décembre à 20:00 → samedi 19 décembre à 08:00", in Tunis time. */
export function dutyText({ startsAt, endsAt }: PharmacyDuty) {
  return `${dayAndTime.format(new Date(startsAt))} → ${dayAndTime.format(new Date(endsAt))}`;
}

/** "24:00" reads better as "minuit". */
export const timeText = (time: string) => (time === "24:00" ? "minuit" : time);

type State = Pick<Pharmacy, "openNow" | "onDutyNow" | "closesAt" | "duty">;

/** The lines under the badge: until when it is open, and its coming duty. */
export function openingLines({ openNow, onDutyNow, closesAt, duty }: State) {
  if (onDutyNow && duty) {
    return [`De garde jusqu’à ${timeOnly.format(new Date(duty.endsAt))}`];
  }
  const lines = [];
  if (openNow) {
    lines.push(
      closesAt ? `Ouverte jusqu’à ${timeText(closesAt)}` : "Ouverte 24 h/24",
    );
  }
  if (duty) lines.push(`De garde : ${dutyText(duty)}`);
  return lines;
}

const looks = {
  duty: {
    text: "De garde",
    color: "bg-[#E1E7FB] text-[#1E3A8A]",
    icon: <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" />,
  },
  open: {
    text: "Ouverte",
    color: "bg-[#D9EBDF] text-[#08513A]",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
  },
  closed: {
    text: "Fermée",
    color: "bg-[#ECEBE6] text-[#36423F]",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M8 12h8" />
      </>
    ),
  },
};

/** Text and icon as well as a colour. */
export function OpenBadge({ openNow, onDutyNow }: State) {
  const { text, color, icon } =
    looks[onDutyNow ? "duty" : openNow ? "open" : "closed"];
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full py-1.5 pr-3.5 pl-2.5 text-sm font-semibold whitespace-nowrap ${color}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-5 shrink-0"
      >
        {icon}
      </svg>
      {text}
    </span>
  );
}
