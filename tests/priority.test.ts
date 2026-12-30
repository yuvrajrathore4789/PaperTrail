import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Order } from "../lib/domain";
import { rankOrders } from "../lib/priority";

const orders = JSON.parse(readFileSync("data/orders.json", "utf8")) as Order[];
const picks = rankOrders(orders, "2027-01-11");

describe("priority list", () => {
  it("puts savable orders before missed ones and leaves out delivered ones", () => {
    expect(picks).toHaveLength(10);
    expect(picks.map((p) => p.order.reference)).not.toContain("PT-1005");
    const tiers = picks.map((p) => p.tier);
    expect(tiers).toEqual([...tiers].sort());
  });

  it("uses the customer's date when it is sooner than ours", () => {
    const pick = picks.find((p) => p.order.reference === "PT-1011")!;
    expect(pick.deadline).toBe("2027-01-14"); // our due date is 22 Jan
  });
    it("puts orders we can act on before ones waiting on the issuing office", () => {
    const missed = picks.filter((p) => p.tier === 1).map((p) => p.order.reference);
    expect(missed.at(-1)).toBe("PT-1001"); // submitted, so there is nothing for us to move
  });

    it("keeps 3 slots for late orders when there is a lot to save", () => {
    const copies = (receivedOn: string, count: number) =>
      Array.from({ length: count }, (_, i) => ({ ...orders[2], reference: `${receivedOn}-${i}`, receivedOn }));
    const busy = [...copies("2027-01-07", 12), ...copies("2026-12-01", 5)]; // 12 savable, 5 late
    const tiers = rankOrders(busy, "2027-01-11").map((p) => p.tier);
    expect(tiers).toEqual([0, 0, 0, 0, 0, 0, 0, 1, 1, 1]);
  });
  
});