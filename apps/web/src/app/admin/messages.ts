import { ApiError } from "@/lib/api";

/** A French sentence for a failed admin action. */
export function explain(error: unknown): string {
  if (!(error instanceof ApiError))
    return "Une erreur est survenue. Réessayez.";
  switch (error.status) {
    case 0:
      return "Le service ne répond pas. Réessayez dans un instant.";
    case 401:
      return "Votre session a expiré. Reconnectez-vous.";
    case 403:
    case 409:
      // The API writes these in French.
      return error.message;
    case 404:
      return "Introuvable : la page n’est peut-être plus à jour.";
    case 400:
      return "Vérifiez les champs du formulaire.";
    default:
      return "Une erreur est survenue. Réessayez.";
  }
}

export const dateFormat = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Africa/Tunis",
  day: "numeric",
  month: "long",
  year: "numeric",
});
