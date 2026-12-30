import { z } from "zod";
import { TODAY } from "../../../lib/config";
import { customerStatus } from "../../../lib/customer";
import { getDb } from "../../../lib/db";
import { findForCustomer } from "../../../lib/orders";

const body = z.object({ reference: z.string().max(50), email: z.string().max(200) });

// POST, so the email address does not end up in URLs and server logs.
export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request." }, { status: 400 });

  const order = await findForCustomer(getDb(), parsed.data.reference, parsed.data.email);
  // One message for every failure, so nobody can test which references exist.
  if (!order) {
    return Response.json({ error: "We could not find an order with that reference and email." }, { status: 404 });
  }
  return Response.json(customerStatus(order, TODAY));
}