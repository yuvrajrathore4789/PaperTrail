import { addWorkingDays } from "./dates";

export const STAGES = ["RECEIVED", "DOCS_CHECKED", "SUBMITTED", "ISSUED", "DELIVERED"] as const;
export type Stage = (typeof STAGES)[number];
export type Status = Stage | "ON_HOLD";

export const STAGE_LABELS: Record<Status, string> = {
  RECEIVED: "Received",
  DOCS_CHECKED: "Documents checked",
  SUBMITTED: "Submitted",
  ISSUED: "Issued",
  DELIVERED: "Delivered",
  ON_HOLD: "On hold",
};

export const SERVICES = {
  POLICE_CERT: { label: "Police certificate", targetDays: 10 },
  APOSTILLE: { label: "Apostille", targetDays: 7 },
  FINGERPRINT: { label: "Fingerprinting", targetDays: 3 },
} as const;
export type Service = keyof typeof SERVICES;

export interface Order {
  reference: string;
  customerName: string;
  email: string;
  service: Service;
  receivedOn: string;
  stage: Status;
  stageSince: string;
  neededBy: string | null;
  heldFrom: Stage | null;
  holdReason: string | null;
  /** Goes up on every change, so two people cannot act on the same old screen. */
  version: number;
}

/** A hold does not pause the clock: the due date depends only on when we received the order. */
export function dueDate(order: Pick<Order, "service" | "receivedOn">): string {
  return addWorkingDays(order.receivedOn, SERVICES[order.service].targetDays);
}

export type Flag = "LATE" | "AT_RISK" | null;

export function flagFor(order: Pick<Order, "service" | "receivedOn" | "stage">, today: string): Flag {
  if (order.stage === "DELIVERED") return null;
  const due = dueDate(order);
  if (due < today) return "LATE";
  if (due <= addWorkingDays(today, 2)) return "AT_RISK";
  return null;
}

export const normaliseEmail = (email: string) => email.trim().toLowerCase();