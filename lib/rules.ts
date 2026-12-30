import { STAGES, type Order, type Stage } from "./domain";

// The caller names an action, never a target stage, so skipping a stage is impossible.
export type Action = { type: "advance" } | { type: "hold"; reason: string } | { type: "resume" };

export class RuleError extends Error {
  constructor(
    message: string,
    public status: 404 | 409 | 422 = 422,
  ) {
    super(message);
  }
}

type Change = Pick<Order, "stage" | "heldFrom" | "holdReason">;

export function nextStage(stage: Stage): Stage | null {
  return STAGES[STAGES.indexOf(stage) + 1] ?? null;
}

/** Pure function: the current order and an action in, the new state out (or a RuleError). */
export function applyAction(order: Change, action: Action): Change {
  switch (action.type) {
    case "advance": {
      if (order.stage === "ON_HOLD") throw new RuleError("Take the order off hold before moving it.");
      const next = nextStage(order.stage);
      if (!next) throw new RuleError("A delivered order cannot move any further.");
      return { stage: next, heldFrom: null, holdReason: null };
    }
    case "hold": {
      if (order.stage === "ON_HOLD") throw new RuleError("The order is already on hold.");
      if (order.stage === "DELIVERED") throw new RuleError("A delivered order cannot be put on hold.");
      const reason = action.reason.trim();
      if (!reason) throw new RuleError("A reason is required to put an order on hold.");
      return { stage: "ON_HOLD", heldFrom: order.stage, holdReason: reason };
    }
    case "resume": {
      if (order.stage !== "ON_HOLD") throw new RuleError("The order is not on hold.");
      if (!order.heldFrom) throw new RuleError("The stage this order was held from is unknown.");
      return { stage: order.heldFrom, heldFrom: null, holdReason: null };
    }
  }
}