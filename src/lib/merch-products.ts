/** Nome senza i prefissi tra parentesi quadre, es. "[STAMPA] Cappello" → "Cappello". */
export const plainProductName = (name: string) => name.replace(/^(\s*\[[^\]]*\])+\s*/, "").trim();

/** Ordine alfabetico ignorando i prefissi tra parentesi quadre; a parità vale il nome completo. */
export function sortByPlainName<T extends { name: string }>(products: T[]): T[] {
  return [...products].sort((a, b) =>
    plainProductName(a.name).localeCompare(plainProductName(b.name), "it", { sensitivity: "base" }) || a.name.localeCompare(b.name, "it", { sensitivity: "base" }));
}

/** Tecnica di personalizzazione dedotta dal prefisso del nome: [RICAMO] → Ricamato, [STAMPA] → Stampato. */
export function productTechnique(name: string): "Ricamato" | "Stampato" | null {
  const prefixes = (name.match(/^(\s*\[[^\]]*\])+/)?.[0] ?? "").toUpperCase();
  if (prefixes.includes("[RICAMO]")) return "Ricamato";
  if (prefixes.includes("[STAMPA]")) return "Stampato";
  return null;
}
