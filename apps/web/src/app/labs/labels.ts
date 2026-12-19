const dinars = new Intl.NumberFormat("fr-FR", {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});

/** "12,000 DT", or nothing when the lab gave no price. */
export const priceText = (price: number | null) =>
  price === null ? null : `${dinars.format(price)} DT`;

export const delayText = (days: number | null) =>
  days === null
    ? null
    : days === 0
      ? "Résultat le jour même"
      : `Résultat en ${days} jour${days > 1 ? "s" : ""}`;
