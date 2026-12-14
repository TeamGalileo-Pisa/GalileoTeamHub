const WORD_SIZES = ["XXS", "XS", "S", "M", "L", "XL"];

/** Posizione di una taglia: XXS…XL, poi 2XL, 3XL…, poi taglie numeriche; le etichette sconosciute vanno in fondo. */
function sizeRank(label: string): [number, number] {
  const text = label.trim().toUpperCase().replace(/\s+/g, "");
  if (text === "UNICA") return [0, 0];
  const word = WORD_SIZES.indexOf(text);
  if (word >= 0) return [1, word];
  const multiple = /^(\d+)XL$/.exec(text);
  if (multiple) return [1, WORD_SIZES.length - 1 + Number(multiple[1]) - 1];
  const repeated = /^(X{2,})L$/.exec(text);
  if (repeated) return [1, WORD_SIZES.length - 1 + repeated[1].length - 1];
  if (/^\d+([.,]\d+)?$/.test(text)) return [2, Number(text.replace(",", "."))];
  return [3, 0];
}

/** Ordina le taglie da XS a 3XL (e oltre), mantenendo in coda le etichette non riconosciute. */
export function sortSizes<T extends { label: string }>(variants: T[]): T[] {
  return [...variants].sort((a, b) => {
    const [groupA, valueA] = sizeRank(a.label);
    const [groupB, valueB] = sizeRank(b.label);
    return groupA - groupB || valueA - valueB || a.label.localeCompare(b.label, "it");
  });
}
