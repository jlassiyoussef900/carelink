import { ApiError } from "@/lib/api";

/** A French sentence for a failed action on a clinic. */
export function explain(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 400) return "Vérifiez les champs du formulaire";
    if (error.status === 401) return "Votre session a expiré. Reconnectez-vous";
    // The API writes these in French; 0 is "no answer".
    if ([0, 403, 404, 409].includes(error.status)) return error.message;
  }
  return "Une erreur est survenue. Réessayez";
}
