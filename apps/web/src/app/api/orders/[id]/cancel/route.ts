import { NextResponse } from "next/server";
import { cancelOrder } from "@/server/orders";
import { jsonError, requireUser } from "@/server/route-utils";

/** Batalkan dengan alasan wajib; pesanan lunas tidak bisa dibatalkan. */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireUser();
    const { id } = await params;
    const body = (await req.json().catch(() => null)) as { reason?: string } | null;
    const reason = body?.reason?.trim();
    if (!reason) return NextResponse.json({ message: "Alasan wajib diisi." }, { status: 400 });
    return NextResponse.json({ order: await cancelOrder(id, reason) });
  } catch (e) {
    return jsonError(e);
  }
}
