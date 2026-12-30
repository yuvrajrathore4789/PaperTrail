import { formatDate } from "./dates";
import { SERVICES, STAGES, dueDate, flagFor, type Order, type Stage } from "./domain";

const CUSTOMER_STEPS: Record<Stage, { step: string; message: string }> = {
  RECEIVED: { step: "We have your order", message: "We have your order and will check your documents next." },
  DOCS_CHECKED: {
    step: "Documents checked",
    message: "Your documents are checked. Next we send your application to the issuing office.",
  },
  SUBMITTED: {
    step: "Sent to the issuing office",
    message: "Your application is with the issuing office. We are waiting for your document.",
  },
  ISSUED: { step: "Document issued", message: "Your document has been issued. We are arranging delivery." },
  DELIVERED: { step: "Delivered", message: "Your order has been delivered." },
};

export interface CustomerStatus {
  reference: string;
  service: string;
  message: string;
  timing: string | null;
  steps: { label: string; done: boolean; current: boolean }[];
}

/**
 * Built field by field, never by removing fields from an Order, so a new internal
 * column cannot leak to customers by accident.
 */
export function customerStatus(order: Order, today: string): CustomerStatus {
  const onHold = order.stage === "ON_HOLD";
  const stage: Stage = order.stage === "ON_HOLD" ? order.heldFrom! : order.stage;
  const position = STAGES.indexOf(stage);

  let timing: string | null = null;
  if (!onHold && stage !== "DELIVERED") {
    timing =
      flagFor(order, today) === "LATE"
        ? "This is taking longer than we expected. We're sorry. Please contact us if you need it by a certain date."
        : `We expect to deliver by ${formatDate(dueDate(order))}.`;
  }

  return {
    reference: order.reference,
    service: SERVICES[order.service].label,
    message: onHold
      ? "Your order is paused. Our team will contact you about what happens next. If you have not heard from us, please get in touch."
      : CUSTOMER_STEPS[stage].message,
    timing,
    steps: STAGES.map((s, i) => ({
      label: CUSTOMER_STEPS[s].step,
      done: i <= position,
      current: i === position,
    })),
  };
}