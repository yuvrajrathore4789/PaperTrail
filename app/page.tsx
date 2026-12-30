import Link from "next/link";
import { TODAY } from "../lib/config";
import { getDb } from "../lib/db";
import { formatDate } from "../lib/dates";
import { SERVICES, STAGE_LABELS, dueDate, flagFor, type Order } from "../lib/domain";
import { listOrders } from "../lib/orders";
import { ChangeName, OrderActions } from "./OrderActions";

export const dynamic = "force-dynamic";

const FLAG_FILTERS = { any: "Late or at risk", LATE: "Late", AT_RISK: "At risk" };

/** Same customer, service and received date: possibly entered twice. We warn but never merge. */
const duplicateKey = (o: Order) => `${o.email}|${o.service}|${o.receivedOn}`;

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ stage?: string; flag?: string }>;
}) {
  const { stage = "", flag = "" } = await searchParams;
  const all = await listOrders(getDb());

  const counts = new Map<string, number>();
  for (const o of all) counts.set(duplicateKey(o), (counts.get(duplicateKey(o)) ?? 0) + 1);

  const rows = all
    .map((order) => ({ order, due: dueDate(order), flag: flagFor(order, TODAY) }))
    .filter((r) => !stage || r.order.stage === stage)
    .filter((r) => !flag || (flag === "any" ? r.flag !== null : r.flag === flag))
    .sort(
      (a, b) =>
        Number(a.order.stage === "DELIVERED") - Number(b.order.stage === "DELIVERED") ||
        a.due.localeCompare(b.due),
    );
    const count = (f: "LATE" | "AT_RISK") => all.filter((o) => flagFor(o, TODAY) === f).length;

  return (
    <>
      <h1>Orders</h1>
      <p>Today is {formatDate(TODAY)}.</p>
      <p>
        <Link href="/?flag=LATE">{count("LATE")} late</Link> · <Link href="/?flag=AT_RISK">{count("AT_RISK")} at risk</Link>
      </p>

      {/* A plain GET form: filters live in the URL and can be bookmarked. */}
      <form>
        <select name="stage" defaultValue={stage} aria-label="Stage">
          <option value="">All stages</option>
          {Object.entries(STAGE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <select name="flag" defaultValue={flag} aria-label="Late or at risk">
          <option value="">Any timing</option>
          {Object.entries(FLAG_FILTERS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <button>Filter</button>
        <Link href="/">Clear</Link>
        <ChangeName />
      </form>

      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Order</th><th>Customer</th><th>Service</th><th>Stage</th>
              <th>Due</th><th>Needed by</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ order, due, flag }) => (
              <tr key={order.reference}>
                <td><Link href={`/orders/${order.reference}`}>{order.reference}</Link></td>
                <td>
                  {order.customerName}
                  {counts.get(duplicateKey(order))! > 1 && <div className="note">Possible duplicate</div>}
                </td>
                <td>{SERVICES[order.service].label}</td>
                <td>
                  {STAGE_LABELS[order.stage]}
                  {order.stage === "ON_HOLD" && (
                    <div className="note">{order.holdReason ?? "Reason missing: please check"}</div>
                  )}
                </td>
                <td>
                  {formatDate(due)}{" "}
                  {flag === "LATE" && <span className="badge late">Late</span>}
                  {flag === "AT_RISK" && <span className="badge risk">At risk</span>}
                </td>
                <td>{order.neededBy ? formatDate(order.neededBy) : "-"}</td>
                <td><OrderActions reference={order.reference} stage={order.stage} version={order.version} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 && <p>No orders match these filters.</p>}
    </>
  );
}