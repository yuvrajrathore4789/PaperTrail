import { z } from "zod";
import { TODAY } from "../../../../../lib/config";
import { getDb } from "../../../../../lib/db";
import { changeOrder } from "../../../../../lib/orders";
import { RuleError } from "../../../../../lib/rules";

const body = z.object({
  action: z.discriminatedUnion("type", [
    z.object({ type: z.literal("advance") }),
    z.object({ type: z.literal("hold"), reason: z.string().max(500) }),
    z.object({ type: z.literal("resume") }),
  ]),
  actor: z.string().max(100),
  expectedVersion: z.number().int().min(0),
});

export async function POST(request: Request, { params }: { params: Promise<{ reference: string }> }) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request." }, { status: 400 });

  const { reference } = await params;
  try {
    const order = await changeOrder(getDb(), { ...parsed.data, reference, today: TODAY });
    return Response.json({ stage: order.stage, version: order.version });
  } catch (error) {
    if (error instanceof RuleError) return Response.json({ error: error.message }, { status: error.status });
    throw error;
  }
}