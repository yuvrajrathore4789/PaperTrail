import Link from "next/link";
import { TODAY } from "../../lib/config";
import { getDb } from "../../lib/db";
import { listOrders } from "../../lib/orders";
import { rankOrders } from "../../lib/priority";
import { OrderActions } from "../OrderActions";

export const dynamic = "force-dynamic";

const GROUPS = ["Save these now", "Already missed: recover", "Work ahead"];

export default async function PickPage() {
  const picks = rankOrders(await listOrders(getDb()), TODAY);

  return (
    <>
      <h1>Today&apos;s 10</h1>
      <p>
        First, orders whose deadline is today or within 2 working days. Then missed deadlines, oldest first. Then the
        nearest upcoming. The deadline is our due date or the customer&apos;s date, whichever is sooner.
      </p>
      <ol>
        {picks.map((p) => (
          <li key={p.order.reference}>
            <p>
              <Link href={`/orders/${p.order.reference}`}>{p.order.reference}</Link> {p.order.customerName}{" "}
              <span className={`badge ${p.tier === 1 ? "late" : p.tier === 0 ? "risk" : ""}`}>{GROUPS[p.tier]}</span>
              <br />
              <span className="note">{p.why}</span>
            </p>
            <OrderActions reference={p.order.reference} stage={p.order.stage} version={p.order.version} />
          </li>
        ))}
      </ol>
    </>
  );
}