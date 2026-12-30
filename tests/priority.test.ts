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
});