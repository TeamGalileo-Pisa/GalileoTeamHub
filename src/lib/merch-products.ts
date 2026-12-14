/** Nome senza i prefissi tra parentesi quadre, es. "[STAMPA] Cappello" → "Cappello". */
export const plainProductName = (name: string) => name.replace(/^(\s*\[[^\]]*\])+\s*/, "").trim();

/** Ordine alfabetico ignorando i prefissi tra parentesi quadre; a parità vale il nome completo. */
export function sortByPlainName<T extends { name: string }>(products: T[]): T[] {
  return [...products].sort((a, b) =>
    plainProductName(a.name).localeCompare(plainProductName(b.name), "it", { sensitivity: "base" }) || a.name.localeCompare(b.name, "it", { sensitivity: "base" }));
}
