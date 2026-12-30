import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { beforeAll, describe, expect, it } from "vitest";

// Point the app at a throwaway database BEFORE the route is imported.
const path = join(mkdtempSync(join(tmpdir(), "papertrail-api-")), "test.db");
process.env.DATABASE_PATH = path;

let call: (reference: string, body: unknown) => Promise<Response>;

beforeAll(async () => {
  const sqlite = new Database(path);
  sqlite.exec(readFileSync("prisma/migrations/0001_init/migration.sql", "utf8"));
  sqlite.close();

  const { getDb } = await import("../lib/db");
  const { seed } = await import("../lib/seed");
  await seed(getDb(), JSON.parse(readFileSync("data/orders.json", "utf8")));

  const { POST } = await import("../app/api/orders/[reference]/actions/route");
  call = (reference, body) =>
    POST(new Request("http://test", { method: "POST", body: JSON.stringify(body) }), {
      params: Promise.resolve({ reference }),
    });
});

describe("calling the API directly", () => {
  const request = (action: object) => ({ action, actor: "Ravi", expectedVersion: 0 });

  it("rejects an unknown action", async () => {
    expect((await call("PT-1003", request({ type: "deliver" }))).status).toBe(400);
  });

  it("rejects a hold on a delivered order", async () => {
    expect((await call("PT-1005", request({ type: "hold", reason: "x" }))).status).toBe(422);
  });

  it("rejects moving an order that is on hold", async () => {
    expect((await call("PT-1004", request({ type: "advance" }))).status).toBe(422);
  });

  it("ignores a target stage and moves only one step", async () => {
    const response = await call("PT-1003", request({ type: "advance", stage: "DELIVERED" }));
    expect(await response.json()).toMatchObject({ stage: "DOCS_CHECKED" });
  });
});