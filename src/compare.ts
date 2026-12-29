export interface Comparison { homes: number; cheaper: number; middle: number }

/** How the new rent sits against similar homes, or null when there are too few to say anything useful. */
export function compare(rentNew: number, rents: number[]): Comparison | null {
  if (rents.length < 3) return null;
  const sorted = rents.toSorted((a, b) => a - b);
  const half = Math.floor(sorted.length / 2);
  const middle = sorted.length % 2 ? sorted[half]! : (sorted[half - 1]! + sorted[half]!) / 2;
  return { homes: rents.length, cheaper: rents.filter(rent => rent < rentNew).length, middle };
}
