import type { ExpenseCategory, ReimbursementStatus } from "@/lib/types";

export const categoryText: Record<ExpenseCategory, string> = {
  consultation: "Consultation",
  medicines: "Médicaments",
  analyses: "Analyses",
  imaging: "Imagerie",
  dental: "Soins dentaires",
  other: "Autre",
};

export const statusText: Record<ReimbursementStatus, string> = {
  to_send: "À envoyer",
  sent: "Envoyé",
  reimbursed: "Remboursé",
  refused: "Refusé",
  not_applicable: "Non concerné",
};

export const statusStyle: Record<ReimbursementStatus, string> = {
  to_send: "bg-[#FDEDC0] text-[#5C4300]",
  sent: "bg-[#E8EEFB] text-[#203A75]",
  reimbursed: "bg-[#D8EFEA] text-[#0B5750]",
  refused: "bg-red-50 text-red-900",
  not_applicable: "bg-[#EEF2F1] text-[#2F524C]",
};

const dinars = new Intl.NumberFormat("fr-FR", {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});
export const moneyText = (amount: number) => `${dinars.format(amount)} DT`;

/** "1 250,5" becomes 1250.5; anything else that isn't an amount, null. */
export function readMoney(typed: string): number | null {
  const clean = typed.replace(/\s/g, "").replace(",", ".");
  return /^\d{1,6}(\.\d{1,3})?$/.test(clean) ? Number(clean) : null;
}
