import { describe, expect, it } from "vitest";
import { addSaving, coinsFor, deleteSaving, deposit, fillRatio, parseAmount, savedAmount } from "../savings";

describe("salvadanaio", () => {
  it("legge gli importi scritti all'italiana e rifiuta quelli strani", () => {
    expect(parseAmount("12,50")).toBe(1250);
    expect(parseAmount("12.5")).toBe(1250);
    expect(parseAmount("1.200")).toBe(120000);
    expect(parseAmount("1.200,30 €")).toBe(120030);
    expect(parseAmount("0")).toBeNull();
    expect(parseAmount("-5")).toBeNull();
    expect(parseAmount("abc")).toBeNull();
    expect(parseAmount("3,456")).toBeNull();
  });

  it("crea un obiettivo, ci versa e si riempie senza passare il 100%", () => {
    const now = new Date(2026, 11, 3, 10);
    expect(addSaving([], { name: "  ", target: "100" }).id).toBeNull();
    expect(addSaving([], { name: "Bici", target: "zero" }).id).toBeNull();
    const { savings, id } = addSaving([], { name: " Bici nuova ", target: "400" }, now);
    expect(savings[0]).toMatchObject({ name: "Bici nuova", target: 40000, deposits: [] });
    let next = deposit(savings, id, 15000, now);
    next = deposit(next, id, 2.5, now);
    expect(savedAmount(next[0])).toBe(15000);
    expect(next[0].deposits[0].date).toBe("2026-12-03");
    expect(fillRatio(next[0])).toBe(0.375);
    expect(fillRatio(deposit(next, id, 90000, now)[0])).toBe(1);
    expect(deleteSaving(next, id)).toEqual([]);
  });

  it("più monete per versamenti più grandi, mai più di cinque", () => {
    expect(coinsFor(100)).toBe(1);
    expect(coinsFor(5000)).toBeGreaterThan(coinsFor(500));
    expect(coinsFor(100000000)).toBe(5);
  });
});
