import { describe, expect, it } from "vitest";
import { plainProductName, productTechnique, sortByPlainName } from "./merch-products";

describe("sortByPlainName", () => {
  it("ignora i prefissi tra parentesi quadre", () => {
    expect(plainProductName("[STAMPA] Cappello con visiera")).toBe("Cappello con visiera");
    expect(plainProductName("Tote bag")).toBe("Tote bag");
  });
  it("ordina alfabeticamente senza considerare [STAMPA] e [RICAMO]", () => {
    const names = ["[STAMPA] Cappello da pescatore", "Tote bag", "[RICAMO] Cappello con visiera", "[RICAMO] Cappello da pescatore", "[STAMPA] Cappello con visiera"];
    expect(sortByPlainName(names.map((name) => ({ name }))).map((item) => item.name)).toEqual([
      "[RICAMO] Cappello con visiera", "[STAMPA] Cappello con visiera", "[RICAMO] Cappello da pescatore", "[STAMPA] Cappello da pescatore", "Tote bag",
    ]);
  });
});

describe("productTechnique", () => {
  it("riconosce ricamato e stampato dal prefisso", () => {
    expect(productTechnique("[RICAMO] Cappello")).toBe("Ricamato");
    expect(productTechnique("[STAMPA] Felpa Blu")).toBe("Stampato");
    expect(productTechnique("[stampa] Felpa")).toBe("Stampato");
    expect(productTechnique("Tote bag")).toBeNull();
  });
});
