import { NextResponse } from "next/server";
import { createPromo, listPromos } from "@/server/promos";
import { jsonError, outletIdOf, requireOwner, requireUser } from "@/server/route-utils";

/** Daftar promo (kasir melihat yang aktif; owner semua). */
export async function GET() {
  try {
    const user = await requireUser();
    const outletId = await outletIdOf(user);
    const all = await listPromos(outletId);
    return NextResponse.json({
      promos: user.role === "owner" ? all : all.filter((p) => p.isActive),
    });
  } catch (e) {
    return jsonError(e);
  }
}

/** Buat promo (khusus owner). */
export async function POST(req: Request) {
  try {
    const user = await requireOwner();
    const outletId = await outletIdOf(user);
    const body = (await req.json().catch(() => null)) as {
      name?: string;
      kind?: string;
      value?: number;
      minSpend?: number;
      membersOnly?: boolean;
      days?: number[];
      start?: string;
      end?: string;
      code?: string | null;
    } | null;
    if (!body?.name?.trim() || !body.value || !["percent", "fixed"].includes(body.kind ?? ""))
      return NextResponse.json({ message: "Nama, jenis, dan nilai promo wajib." }, { status: 400 });
    const promo = await createPromo(outletId, {
      name: body.name,
      kind: body.kind as "percent" | "fixed",
      value: body.value,
      minSpend: body.minSpend ?? 0,
      membersOnly: !!body.membersOnly,
      days: body.days ?? [0, 1, 2, 3, 4, 5, 6],
      start: body.start ?? "00:00",
      end: body.end ?? "23:59",
      code: body.code ?? null,
    });
    return NextResponse.json({ promo }, { status: 201 });
  } catch (e) {
    return jsonError(e);
  }
}
