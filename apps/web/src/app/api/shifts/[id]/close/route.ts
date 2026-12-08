import { NextResponse } from "next/server";
import { closeShift } from "@/server/shifts";
import { jsonError, requireUser } from "@/server/route-utils";

/** Tutup shift: kas harapan dihitung server dari transaksi tunai nyata. */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireUser();
    const { id } = await params;
    const body = (await req.json().catch(() => null)) as { closingCash?: number } | null;
    const result = await closeShift(id, Math.floor(body?.closingCash ?? 0));
    return NextResponse.json({ shift: result });
  } catch (e) {
    return jsonError(e);
  }
}
