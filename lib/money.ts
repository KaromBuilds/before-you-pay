// What the buyer types in a price field, read as pesos. Moved here from the checker (Week 16) so it can be tested.
// Week 16 check 2 (safe failure): letters used to become MX$0, and "1.290,00" became MX$1.29. Now anything without a
// digit is "no price" (shown and flagged, never counted as zero), and both decimal styles are read.
export function parseMoney(v: string): number | null {
  let s = v.replace(/[^0-9.,]/g, "");
  if (!/\d/.test(s)) return null;
  const lastComma = s.lastIndexOf(","), lastDot = s.lastIndexOf(".");
  if (lastComma > lastDot && /,\d{1,2}$/.test(s)) {
    s = s.replace(/\./g, "").replace(",", "."); // 1.290,00 → 1290.00
  } else {
    s = s.replace(/,/g, ""); // 1,290.00 → 1290.00
    if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ""); // 1.290 → 1290 (a dot before exactly three digits)
  }
  const n = Number(s);
  return isFinite(n) && n < 10_000_000 ? n : null;
}
