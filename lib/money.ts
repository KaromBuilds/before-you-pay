// What the buyer types in a price field, read as pesos. Moved here from the checker (Week 16) so it can be tested.
export function parseMoney(v: string): number | null {
  if (v.trim() === "") return null;
  const n = Number(v.replace(/[^0-9.]/g, ""));
  return isFinite(n) && n < 10_000_000 ? n : null;
}
