import { NextResponse } from "next/server";
import { and, eq, gte, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { members, promoUsages, promos } from "@/db/schema";
import { jsonError, outletIdOf, requireUser } from "@/server/route-utils";

/** Ringkasan pemakaian promo + member baru pada rentang (laporan owner). */
export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const outletId = await outletIdOf(user);
    const url = new URL(req.url);
    const from = new Date(url.searchParams.get("from") ?? Date.now() - 30 * 86400e3);
    const to = new Date(url.searchParams.get("to") ?? Date.now());

    const used = await db
      .select({
        promoId: promoUsages.promoId,
        name: promos.name,
        code: promos.code,
        count: sql<number>`COUNT(*)`,
        totalDiscount: sql<number>`COALESCE(SUM(${promoUsages.discount}), 0)`,
      })
      .from(promoUsages)
      .innerJoin(promos, eq(promoUsages.promoId, promos.id))
      .where(and(eq(promos.outletId, outletId), gte(promoUsages.at, from), lte(promoUsages.at, to)))
      .groupBy(promoUsages.promoId, promos.name, promos.code)
      .orderBy(sql`COUNT(*) DESC`);

    const [newMembers] = await db
      .select({ n: sql<number>`COUNT(*)` })
      .from(members)
      .where(and(eq(members.outletId, outletId), gte(members.createdAt, from), lte(members.createdAt, to)));

    return NextResponse.json({
      used: used.map((u) => ({ ...u, count: Number(u.count), totalDiscount: Number(u.totalDiscount) })),
      count: used.reduce((n, u) => n + Number(u.count), 0),
      totalDiscount: used.reduce((n, u) => n + Number(u.totalDiscount), 0),
      newMembers: Number(newMembers?.n ?? 0),
    });
  } catch (e) {
    return jsonError(e);
  }
}
