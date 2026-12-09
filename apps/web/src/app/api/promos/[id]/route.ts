import { NextResponse } from "next/server";
import { setActivePromo } from "@/server/promos";
import { jsonError, outletIdOf, requireOwner } from "@/server/route-utils";

/** Nonaktifkan/aktifkan promo (owner). */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireOwner();
    const outletId = await outletIdOf(user);
    const { id } = await params;
    const body = (await req.json().catch(() => null)) as { isActive?: boolean } | null;
    if (typeof body?.isActive !== "boolean")
      return NextResponse.json({ message: "isActive wajib boolean." }, { status: 400 });
    await setActivePromo(outletId, id, body.isActive);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return jsonError(e);
  }
}
