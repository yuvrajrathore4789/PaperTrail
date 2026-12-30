import { addWorkingDays, formatDate, workingDaysBetween } from "./dates";
import { STAGES, STAGE_LABELS, dueDate, type Order } from "./domain";

export interface Pick {
  order: Order;
  /** 0 = can still be saved, 1 = deadline already missed, 2 = not urgent yet. */
  tier: 0 | 1 | 2;
  deadline: string;
  stepsLeft: number;
  /** True when the next move belongs to the issuing office, not to us. */
  waiting: boolean;
  why: string;
}

function assess(order: Order, today: string): Pick {
  const due = dueDate(order);
  const customerIsSooner = order.neededBy !== null && order.neededBy < due;
  const deadline = customerIsSooner ? order.neededBy! : due;
  const source = customerIsSooner ? "customer needs it" : "due";

  const current = order.stage === "ON_HOLD" ? order.heldFrom! : order.stage;
  const stepsLeft = STAGES.length - 1 - STAGES.indexOf(current);

  const tier = deadline < today ? 1 : deadline <= addWorkingDays(today, 2) ? 0 : 2;
  const days = Math.abs(workingDaysBetween(today, deadline));
  const span = `${days} working ${days === 1 ? "day" : "days"}`;
  const timing = tier === 1 ? `missed (${span} ago)` : deadline === today ? "today" : `in ${span}`;

  const waiting = order.stage === "SUBMITTED";
  const note = waiting ? " Waiting on the issuing office." : "";
  const hold = order.stage === "ON_HOLD" ? ` On hold: ${order.holdReason ?? "no reason recorded"}.` : "";
  const why =
    `${source[0].toUpperCase()}${source.slice(1)} ${formatDate(deadline)}, ${timing}. ` +
    `${stepsLeft} step(s) left after ${STAGE_LABELS[current]}.${hold}`;

    return { order, tier, deadline, stepsLeft, waiting, why };
}

/** Slots kept for missed deadlines, so late orders are never forgotten on a busy day. */
const LATE_SLOTS = 3;

/**
 * Deliberately a short sort rather than a weighted score, so it can be explained:
 * save what can still be saved, but always recover a few missed ones, then work ahead.
 */
export function rankOrders(orders: Order[], today: string, limit = 10, lateSlots = LATE_SLOTS): Pick[] {
  const sorted = orders
    .filter((o) => o.stage !== "DELIVERED")
    .map((o) => assess(o, today))
    .sort(
      (a, b) =>
        a.tier - b.tier ||
        Number(a.waiting) - Number(b.waiting) ||
        a.deadline.localeCompare(b.deadline) ||
        b.stepsLeft - a.stepsLeft ||
        a.order.reference.localeCompare(b.order.reference),
    );

  const savable = sorted.filter((p) => p.tier === 0);
  const late = sorted.filter((p) => p.tier === 1);
  const upcoming = sorted.filter((p) => p.tier === 2);

  const first = savable.slice(0, limit - Math.min(lateSlots, late.length, limit));
  // Any reserved slot that is not needed goes back to the other groups.
  return [...first, ...late, ...savable.slice(first.length), ...upcoming].slice(0, limit);
}