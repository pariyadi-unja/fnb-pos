import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { diningTables } from "@/db/schema";
import { jsonError, outletIdOf, requireUser } from "@/server/route-utils";

/** Daftar meja + token QR untuk halaman kelola. */
export async function GET() {
  try {
    const user = await requireUser();
    const outletId = await outletIdOf(user);
    const rows = await db
      .select()
      .from(diningTables)
      .where(eq(diningTables.outletId, outletId))
      .orderBy(asc(diningTables.tableNumber));
    return NextResponse.json({ tables: rows });
  } catch (e) {
    return jsonError(e);
  }
}
