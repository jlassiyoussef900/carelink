import type { AppointmentStatus } from "@/lib/types";

/** What a patient reads. */
export const statusText: Record<AppointmentStatus, string> = {
  pending: "En attente de confirmation",
  confirmed: "Confirmé",
  checked_in: "Arrivé",
  in_progress: "En consultation",
  completed: "Terminé",
  cancelled: "Annulé",
  no_show: "Absent",
  rescheduled: "Déplacé",
};

const styles: Partial<Record<AppointmentStatus, string>> = {
  pending: "bg-[#FDEDC0] text-[#5C4300]",
  confirmed: "bg-[#D8EFEA] text-[#0B5750]",
  no_show: "bg-red-50 text-red-900",
};

export const statusBadge = (status: AppointmentStatus) =>
  `rounded-full px-3.5 py-1.5 text-sm font-semibold ${styles[status] ?? "bg-[#EAF0EF] text-[#2F4744]"}`;
