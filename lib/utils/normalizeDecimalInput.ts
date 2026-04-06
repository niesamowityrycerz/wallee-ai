/** Accepts `1,5`-style input (common with locale decimal keys) before parsing. */
export function normalizeDecimalInput(raw: string): string {
  const t = raw.trim().replace(/\s/g, "");
  if (t.length === 0) return "";
  if (!t.includes(".") && t.includes(",")) {
    return t.replace(",", ".");
  }
  return t;
}
