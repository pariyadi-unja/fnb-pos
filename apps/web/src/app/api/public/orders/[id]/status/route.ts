import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { diningTables, orders } from "@/db/schema";
import { jsonError } from "@/server/route-utils";
import { HttpError } from "@/server/orders";

/** Status pesanan tamu: tanpa data keuangan. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const [o] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
    if (!o || o.source !== "guest_qr") throw new HttpError(404, "Pesanan tidak ditemukan.");
    const [t] = o.tableId
      ? await db.select({ n: diningTables.tableNumber }).from(diningTables).where(eq(diningTables.id, o.tableId))
      : [];
    return NextResponse.json({
      orderNumber: o.orderNumber,
      tableNumber: t?.n ?? null,
      status: o.status,
      createdAt: o.createdAt.toISOString(),
    });
  } catch (e) {
    return jsonError(e);
  }
}
