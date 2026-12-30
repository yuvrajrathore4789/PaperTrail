import { z } from "zod";
import type { Db } from "./db";
import { SERVICES, STAGES, normaliseEmail, type Service } from "./domain";

const date = z.iso.date();

const row = z
  .object({
    reference: z.string().trim().min(1),
    customerName: z.string().trim().min(1),
    email: z.string().transform(normaliseEmail).pipe(z.email()),
    service: z.enum(Object.keys(SERVICES) as [Service, ...Service[]]),
    receivedOn: date,
    stage: z.enum([...STAGES, "ON_HOLD"]),
    stageSince: date,
    neededBy: date.nullable(),
    heldFrom: z.enum(STAGES).exclude(["DELIVERED"]).nullable(),
    // May be missing in old spreadsheet data; new holds always require one.
    holdReason: z.string().nullable(),
  })
  .refine((o) => (o.stage === "ON_HOLD") === (o.heldFrom !== null), {
    message: "heldFrom must be set for on-hold orders, and only for them",
  });

/** Loads the sample data. Does nothing if orders already exist, so app changes are never overwritten. */
export async function seed(db: Db, raw: unknown): Promise<number> {
  if ((await db.order.count()) > 0) return 0;
  const rows = z.array(row).parse(raw);
  await db.order.createMany({ data: rows });
  return rows.length;
}