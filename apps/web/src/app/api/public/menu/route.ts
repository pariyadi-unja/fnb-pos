import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, diningTables, outlets, products } from "@/db/schema";
import { jsonError } from "@/server/route-utils";
import { HttpError } from "@/server/orders";

/** Menu publik per meja (Plan 5): tanpa login, harga dari server. */
export async function GET(req: Request) {
  try {
    const token = new URL(req.url).searchParams.get("token")?.trim() ?? "";
    const [t] = await db
      .select()
      .from(diningTables)
      .where(and(eq(diningTables.qrToken, token), eq(diningTables.isActive, true)))
      .limit(1);
    if (!t) throw new HttpError(404, "Kode meja tidak valid.");
    const [outlet] = await db.select().from(outlets).limit(1);
    const cats = await db
      .select()
      .from(categories)
      .where(eq(categories.isActive, true))
      .orderBy(asc(categories.sortOrder));
    const items = await db
      .select({
        id: products.id,
        categoryId: products.categoryId,
        name: products.name,
        description: products.description,
        price: products.price,
        memberPrice: products.memberPrice,
        imageUrl: products.imageUrl,
        isAvailable: products.isAvailable,
      })
      .from(products)
      .orderBy(asc(products.sortOrder));
    return NextResponse.json({
      outlet: outlet?.name ?? "",
      tableNumber: t.tableNumber,
      selfOrderActive: t.selfOrderActive,
      categories: cats,
      products: items,
    });
  } catch (e) {
    return jsonError(e);
  }
}
