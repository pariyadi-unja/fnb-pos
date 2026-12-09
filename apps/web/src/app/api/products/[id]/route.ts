import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { products, stockMovements } from "@/db/schema";
import { jsonError, outletIdOf, requireUser } from "@/server/route-utils";

/** Atur stok menu (restock/penyesuaian) — tercatat di stock_movements. */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser();
    const outletId = await outletIdOf(user);
    const { id } = await params;
    const body = (await req.json().catch(() => null)) as {
      stockQty?: number;
      isAvailable?: boolean;
    } | null;
    const [p] = await db
      .select()
      .from(products)
      .where(and(eq(products.id, id), eq(products.outletId, outletId)))
      .limit(1);
    if (!p) return NextResponse.json({ message: "Menu tidak ditemukan." }, { status: 404 });
    const qty = Math.max(0, Math.floor(body?.stockQty ?? p.stockQty));
    await db
      .update(products)
      .set({ stockQty: qty, isAvailable: body?.isAvailable ?? p.isAvailable })
      .where(eq(products.id, id));
    if (qty !== p.stockQty) {
      await db.insert(stockMovements).values({
        productId: id,
        type: qty > p.stockQty ? "restock" : "adjustment",
        quantity: qty - p.stockQty,
        note: `oleh ${user.id}`,
      });
    }
    return NextResponse.json({ product: { ...p, stockQty: qty } });
  } catch (e) {
    return jsonError(e);
  }
}
