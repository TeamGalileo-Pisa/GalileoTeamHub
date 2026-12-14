import { describe, expect, it } from "vitest";
import { sortSizes } from "./merch-sizes";

const labels = (list: string[]) => sortSizes(list.map((label) => ({ label }))).map((item) => item.label);

describe("sortSizes", () => {
  it("ordina le taglie da S a 3XL", () => {
    expect(labels(["2XL", "3XL", "L", "M", "S", "XL"])).toEqual(["S", "M", "L", "XL", "2XL", "3XL"]);
  });
  it("gestisce XS, XXL, taglia unica, numeri ed etichette libere", () => {
    expect(labels(["Rosso", "42", "XXL", "XS", "Unica", "40", "M"])).toEqual(["Unica", "XS", "M", "XXL", "40", "42", "Rosso"]);
  });
  it("non modifica l'elenco originale", () => {
    const original = [{ label: "L" }, { label: "S" }];
    sortSizes(original);
    expect(original.map((item) => item.label)).toEqual(["L", "S"]);
  });
});
