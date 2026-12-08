import { NextResponse } from "next/server";
import { getOrder } from "@/server/orders";
import { jsonError, requireUser } from "@/server/route-utils";

/** Detail satu pesanan. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireUser();
    const { id } = await params;
    return NextResponse.json({ order: await getOrder(id) });
  } catch (e) {
    return jsonError(e);
  }
}
