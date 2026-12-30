import type { Db } from "./db";
import { normaliseEmail, type Order, type Status } from "./domain";
import { applyAction, RuleError, type Action } from "./rules";

export async function listOrders(db: Db): Promise<Order[]> {
  // SQLite has no enums here, so Prisma types these columns as plain strings.
  return (await db.order.findMany({ orderBy: { reference: "asc" } })) as Order[];
}

export async function findOrder(db: Db, reference: string): Promise<Order | undefined> {
  const order = await db.order.findUnique({ where: { reference } });
  return (order as Order | null) ?? undefined;
}

export async function historyFor(db: Db, reference: string) {
  const events = await db.event.findMany({ where: { reference }, orderBy: { id: "desc" } });
  return events.map((e) => ({ ...e, fromStage: e.fromStage as Status, toStage: e.toStage as Status }));
}

/** Both the reference and the email must match. Customers may type either in any case. */
export async function findForCustomer(db: Db, reference: string, email: string): Promise<Order | undefined> {
  const order = await findOrder(db, reference.trim().toUpperCase());
  return order?.email === normaliseEmail(email) ? order : undefined;
}

export interface ChangeRequest {
  reference: string;
  action: Action;
  actor: string;
  /** The version the user was looking at when they clicked. */
  expectedVersion: number;
  today: string;
}

const stale = () => new RuleError("Someone else changed this order. Reload and check it again.", 409);

/** Updates the order and writes its history row in one transaction: both happen or neither does. */
export async function changeOrder(db: Db, request: ChangeRequest): Promise<Order> {
  const { reference, action, expectedVersion, today } = request;
  const actor = request.actor.trim();
  if (!actor) throw new RuleError("Enter your name so the change can be recorded.");

  return db.$transaction(async (tx) => {
    const order = (await tx.order.findUnique({ where: { reference } })) as Order | null;
    if (!order) throw new RuleError("Order not found.", 404);
    if (order.version !== expectedVersion) throw stale();

    const change = applyAction(order, action);
    const updated: Order = { ...order, ...change, stageSince: today, version: order.version + 1 };

    // The version in `where` means that of two simultaneous requests, only one can update.
    const { count } = await tx.order.updateMany({
      where: { reference, version: expectedVersion },
      data: { ...change, stageSince: today, version: updated.version },
    });
    if (count !== 1) throw stale();

    await tx.event.create({
      data: {
        reference,
        fromStage: order.stage,
        toStage: change.stage,
        reason: change.holdReason,
        actor,
        businessDate: today,
        createdAt: new Date().toISOString(),
      },
    });
    return updated;
  });
}