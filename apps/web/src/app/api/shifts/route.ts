import { NextResponse } from "next/server";
import { listShifts, openShift } from "@/server/shifts";
import { jsonError, outletIdOf, requireUser } from "@/server/route-utils";

/** Riwayat shift (terbaru dulu) + shift aktif. */
export async function GET() {
  try {
    const user = await requireUser();
    const outletId = await outletIdOf(user);
    const shifts = await listShifts(outletId);
    return NextResponse.json({ shifts });
  } catch (e) {
    return jsonError(e);
  }
}

/** Buka shift dengan kas awal. */
export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const outletId = await outletIdOf(user);
    const body = (await req.json().catch(() => null)) as { openingCash?: number } | null;
    const shift = await openShift(outletId, user.id, Math.floor(body?.openingCash ?? 0));
    return NextResponse.json({ shift }, { status: 201 });
  } catch (e) {
    return jsonError(e);
  }
}
