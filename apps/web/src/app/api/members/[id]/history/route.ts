import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { members, orders } from "@/db/schema";
import { jsonError, outletIdOf, requireUser } from "@/server/route-utils";

/** Riwayat kunjungan penuh member (semua transaksi lunas). */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser();
    const outletId = await outletIdOf(user);
    const { id } = await params;
    const [m] = await db
      .select()
      .from(members)
      .where(and(eq(members.id, id), eq(members.outletId, outletId)))
      .limit(1);
    if (!m) return NextResponse.json({ message: "Member tidak ditemukan." }, { status: 404 });
    const rows = await db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        total: orders.total,
        paidAt: orders.paidAt,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .where(and(eq(orders.outletId, outletId), eq(orders.memberPhone, m.phone), eq(orders.status, "paid")))
      .orderBy(desc(orders.paidAt))
      .limit(100);
    return NextResponse.json({
      member: m,
      visits: rows.map((r) => ({
        id: r.id,
        orderNumber: r.orderNumber,
        total: r.total,
        at: (r.paidAt ?? r.createdAt).toISOString(),
      })),
    });
  } catch (e) {
    return jsonError(e);
  }
}
