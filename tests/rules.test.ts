import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { customerStatus } from "../lib/customer";
import { addWorkingDays, workingDaysBetween } from "../lib/dates";
import { createDb, type Db } from "../lib/db";
import { dueDate, flagFor } from "../lib/domain";
import { changeOrder, findForCustomer, findOrder, historyFor } from "../lib/orders";
import { applyAction } from "../lib/rules";
import { seed } from "../lib/seed";

const TODAY = "2027-01-11"; // fixed here so changing the app's date does not break the tests
const sample = JSON.parse(readFileSync("data/orders.json", "utf8"));

// Every test gets an empty database file, built from the same SQL that the app uses.
const schema = readFileSync("prisma/migrations/0001_init/migration.sql", "utf8");
let db: Db;
beforeEach(async () => {
  const path = join(mkdtempSync(join(tmpdir(), "papertrail-")), "test.db");
  const sqlite = new Database(path);
  sqlite.exec(schema);
  sqlite.close();
  db = createDb(path);
  await seed(db, sample);
});
afterEach(() => db.$disconnect());

const order = async (reference: string) => (await findOrder(db, reference))!;

describe("working days", () => {
  it("skips weekends", () => {
    expect(addWorkingDays("2027-01-08", 1)).toBe("2027-01-11"); // Friday -> Monday
  });

  it("counts from the next working day when an order arrives on a Saturday", async () => {
    expect(addWorkingDays("2027-01-02", 1)).toBe("2027-01-04");
    expect(dueDate(await order("PT-1006"))).toBe("2027-01-15");
  });

  it("counts backwards as a negative number", () => {
    expect(workingDaysBetween("2027-01-11", "2027-01-07")).toBe(-2);
  });
});

describe("late and at risk", () => {
  const flagDue = (receivedOn: string, stage: "RECEIVED" | "DELIVERED" = "RECEIVED") =>
    flagFor({ service: "FINGERPRINT", receivedOn, stage }, TODAY);

  it("treats due today as at risk, not late", () => {
    expect(flagDue("2027-01-06")).toBe("AT_RISK"); // due 11 Jan
    expect(flagDue("2027-01-05")).toBe("LATE"); // due 8 Jan
  });

  it("includes the second working day ahead but not the third", () => {
    expect(flagDue("2027-01-08")).toBe("AT_RISK"); // due 13 Jan
    expect(flagDue("2027-01-11")).toBeNull(); // due 14 Jan
  });

  it("never flags a delivered order", () => {
    expect(flagDue("2026-12-01", "DELIVERED")).toBeNull();
  });
});

describe("stage rules", () => {
  const at = (stage: "RECEIVED" | "DELIVERED") => ({ stage, heldFrom: null, holdReason: null });

  it("moves one step at a time", () => {
    expect(applyAction(at("RECEIVED"), { type: "advance" }).stage).toBe("DOCS_CHECKED");
    expect(() => applyAction(at("DELIVERED"), { type: "advance" })).toThrow();
  });

  it("requires a reason for a hold and refuses to hold a delivered order", () => {
    expect(() => applyAction(at("RECEIVED"), { type: "hold", reason: "   " })).toThrow(/reason/);
    expect(() => applyAction(at("DELIVERED"), { type: "hold", reason: "x" })).toThrow();
  });

  it("returns a held order to the stage it left", () => {
    const held = applyAction(at("RECEIVED"), { type: "hold", reason: "Blurry scan" });
    expect(() => applyAction(held, { type: "advance" })).toThrow();
    expect(applyAction(held, { type: "resume" }).stage).toBe("RECEIVED");
  });
});

describe("saving changes", () => {
  const advance = (expectedVersion: number, actor = "Ravi") =>
    changeOrder(db, { reference: "PT-1002", action: { type: "advance" }, actor, expectedVersion, today: TODAY });

  it("records who changed what", async () => {
    await advance(0);
    expect((await order("PT-1002")).stage).toBe("SUBMITTED");
    expect(await historyFor(db, "PT-1002")).toMatchObject([
      { fromStage: "DOCS_CHECKED", toStage: "SUBMITTED", actor: "Ravi", businessDate: TODAY },
    ]);
  });

  it("rejects a second click made from the same old screen", async () => {
    await advance(0);
    await expect(advance(0)).rejects.toThrow(/Someone else/);
    expect((await order("PT-1002")).stage).toBe("SUBMITTED");
    expect(await historyFor(db, "PT-1002")).toHaveLength(1);
  });

  it("lets only one of two simultaneous clicks through", async () => {
    const results = await Promise.allSettled([advance(0, "Ravi"), advance(0, "Meera")]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await historyFor(db, "PT-1002")).toHaveLength(1);
  });

  it("changes nothing without a name", async () => {
    await expect(advance(0, "  ")).rejects.toThrow(/name/);
    expect((await order("PT-1002")).version).toBe(0);
  });
});

describe("customer status", () => {
  it("matches email regardless of case and spaces, and needs both values to match", async () => {
    expect(await findForCustomer(db, "pt-1003", " mei.tanaka@example.com")).toBeDefined();
    expect(await findForCustomer(db, "PT-1003", "asha.menon@example.com")).toBeUndefined();
  });

  it("does not expose the internal hold reason", async () => {
    const shown = JSON.stringify(customerStatus(await order("PT-1004"), TODAY));
    expect(shown).not.toContain("Passport scan unreadable");
  });

  it("does not promise a date that has already passed", async () => {
    expect(customerStatus(await order("PT-1001"), TODAY).timing).toMatch(/longer than we expected/);
  });
});