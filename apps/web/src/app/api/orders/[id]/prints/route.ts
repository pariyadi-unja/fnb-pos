import { NextResponse } from "next/server";
import { recordPrint } from "@/server/orders";
import { jsonError, requireUser } from "@/server/route-utils";

/** Catat cetak struk: waktu terakhir + jumlah cetak. */
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireUser();
    const { id } = await params;
    return NextResponse.json({ order: await recordPrint(id) });
  } catch (e) {
    return jsonError(e);
  }
}
