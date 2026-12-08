import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { diningTables } from "@/db/schema";
import { jsonError } from "@/server/route-utils";

/** Token QR meja aktif — memang dirancang publik (tertempel di meja). */
export async function GET() {
  try {
    const rows = await db
      .select({ tableNumber: diningTables.tableNumber, qrToken: diningTables.qrToken })
      .from(diningTables)
      .where(and(eq(diningTables.isActive, true), eq(diningTables.selfOrderActive, true)))
      .orderBy(asc(diningTables.tableNumber));
    return NextResponse.json({ tables: rows });
  } catch (e) {
    return jsonError(e);
  }
}
