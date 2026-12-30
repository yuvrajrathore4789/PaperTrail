import { notFound } from "next/navigation";
import { formatDate } from "../../../lib/dates";
import { getDb } from "../../../lib/db";
import { SERVICES, STAGE_LABELS, dueDate } from "../../../lib/domain";
import { findOrder, historyFor } from "../../../lib/orders";
import { OrderActions } from "../../OrderActions";

export const dynamic = "force-dynamic";

export default async function OrderPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const db = getDb();
  const order = await findOrder(db, reference);
  if (!order) notFound();
  const history = await historyFor(db, reference);

  return (
    <>
      <h1>{order.reference}: {order.customerName}</h1>
      <p>
        {SERVICES[order.service].label} · {order.email}
        <br />
        Received {formatDate(order.receivedOn)} · Due {formatDate(dueDate(order))}
        <br />
        Stage: <strong>{STAGE_LABELS[order.stage]}</strong> since {formatDate(order.stageSince)}
        {order.stage === "ON_HOLD" && ` (${order.holdReason ?? "no reason recorded"})`}
      </p>
      <OrderActions reference={order.reference} stage={order.stage} version={order.version} />

      <h2>History</h2>
      {history.length === 0 ? (
        <p>No changes made in this app yet.</p>
      ) : (
        <ul>
          {history.map((e) => (
            <li key={e.id}>
              {formatDate(e.businessDate)}: {STAGE_LABELS[e.fromStage]} → {STAGE_LABELS[e.toStage]} by{" "}
              <strong>{e.actor}</strong>
              {e.reason && `, reason: ${e.reason}`}
              <span className="note"> (recorded {e.createdAt.slice(0, 19).replace("T", " ")} UTC)</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}