import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { outletSettings } from "@/server/orders";
import { jsonError, requireUser } from "@/server/route-utils";

/** Katalog menu untuk kasir & pesanan manual. */
export async function GET() {
  try {
    await requireUser();
    const { settings } = await outletSettings();
    const cats = await db
      .select()
      .from(categories)
      .where(eq(categories.isActive, true))
      .orderBy(asc(categories.sortOrder));
    const items = await db
      .select()
      .from(products)
      .orderBy(asc(products.sortOrder));
    return NextResponse.json({ categories: cats, products: items, settings });
  } catch (e) {
    return jsonError(e);
  }
}
