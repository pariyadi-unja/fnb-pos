import { NextResponse } from "next/server";
import { advanceOrder } from "@/server/orders";
import { jsonError, requireUser } from "@/server/route-utils";

/** Naikkan status satu langkah (Baru→Diproses→Siap→Diantar). */
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireUser();
    const { id } = await params;
    return NextResponse.json({ order: await advanceOrder(id) });
  } catch (e) {
    return jsonError(e);
  }
}
