import Link from "next/link";
import { TODAY } from "../../lib/config";
import { getDb } from "../../lib/db";
import { listOrders } from "../../lib/orders";
import { rankOrders } from "../../lib/priority";
import { OrderActions } from "../OrderActions";

export const dynamic = "force-dynamic";

const GROUPS = ["Save these now", "Already missed: recover", "Work ahead"];

export default async function PickPage({ searchParams }: { searchParams: Promise<{ late?: string }> }) {
  const { late = "3" } = await searchParams;
  // Anything unexpected typed into the URL falls back to 3.
  const lateSlots = ["0", "1", "2", "3", "4", "5"].includes(late) ? Number(late) : 3;
  const picks = rankOrders(await listOrders(getDb()), TODAY, 10, lateSlots);
  return (
    <>
      <h1>Today&apos;s 10</h1>
      <p>
        Orders due today or within 2 working days come first, but 3 places are kept to but {lateSlots} places are kept for missed deadlines. The deadline is our due date or the customer&apos;s date, whichever is sooner.
      </p>
            <form>
        <label>
          Places kept for late orders{" "}
          <select key={lateSlots} name="late" defaultValue={lateSlots}>
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>
        <button>Apply</button>
      </form>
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