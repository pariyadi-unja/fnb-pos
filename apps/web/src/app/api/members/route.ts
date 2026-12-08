import { NextResponse } from "next/server";
import { and, asc, eq, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { members, orders } from "@/db/schema";
import { computeTotals, isPaid } from "@/features/kasir/data";
import { outletSettings } from "@/server/orders";
import { jsonError, outletIdOf, requireUser } from "@/server/route-utils";
import { POINTS_PER_RP } from "@/lib/pricing-rules";

/** Member + saldo poin (poin awal + poin transaksi lunas − penukaran). */
export async function GET() {
  try {
    const user = await requireUser();
    const outletId = await outletIdOf(user);
    const rows = await db
      .select()
      .from(members)
      .where(eq(members.outletId, outletId))
      .orderBy(asc(members.name));
    const paid = await db
      .select({
        phone: orders.memberPhone,
        total: orders.total,
      })
      .from(orders)
      .where(and(eq(orders.status, "paid"), isNotNull(orders.memberPhone)));
    const earned = new Map<string, number>();
    for (const o of paid) {
      if (!o.phone) continue;
      earned.set(o.phone, (earned.get(o.phone) ?? 0) + Math.floor(o.total / POINTS_PER_RP));
    }
    return NextResponse.json({
      members: rows.map((m) => ({
        ...m,
        points: Math.max(0, m.initialPoints + (earned.get(m.phone) ?? 0)),
      })),
    });
  } catch (e) {
    return jsonError(e);
  }
}

/** Daftarkan member (HP unik per outlet). */
export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const outletId = await outletIdOf(user);
    const body = (await req.json().catch(() => null)) as {
      name?: string;
      phone?: string;
    } | null;
    const phone = (body?.phone ?? "").replace(/\D/g, "").slice(0, 13);
    const name = (body?.name ?? "").trim().slice(0, 40);
    if (!name || phone.length < 9)
      return NextResponse.json({ message: "Nama & nomor HP wajib benar." }, { status: 400 });
    const [dup] = await db
      .select({ id: members.id })
      .from(members)
      .where(and(eq(members.outletId, outletId), eq(members.phone, phone)))
      .limit(1);
    if (dup)
      return NextResponse.json({ message: "Nomor HP sudah terdaftar." }, { status: 409 });
    const [m] = await db
      .insert(members)
      .values({ outletId, name, phone, level: "Member", initialPoints: 0 })
      .returning();
    void computeTotals;
    void outletSettings;
    return NextResponse.json({ member: m }, { status: 201 });
  } catch (e) {
    return jsonError(e);
  }
}
