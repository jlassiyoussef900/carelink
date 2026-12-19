const inMilligrams: Record<string, number> = {
  g: 1000,
  mg: 1,
  µg: 0.001,
  ug: 0.001,
  mcg: 0.001,
};

/**
 * One way to write each dosage, to compare what a person or the AI wrote with
 * ours: "1g", "1 G" and "1000 mg" are the same. Text that isn't a single weight
 * ("5 mg/ml") is only compared as it is.
 */
export function normalizeDosage(text: string): string {
  // NFKC turns the two Unicode characters for "micro" into one.
  const plain = text.normalize('NFKC').toLowerCase().replace(/\s+/g, '');
  const [, amount, unit] = /^(\d+(?:[.,]\d+)?)([a-zμ]+)$/.exec(plain) ?? [];
  const factor = unit && inMilligrams[unit.replace('μ', 'µ')];
  if (!amount || !factor) return plain;
  // Rounded, as 0.1 + 0.2 isn't 0.3 for a computer.
  return `${Number((Number(amount.replace(',', '.')) * factor).toFixed(6))}mg`;
}
