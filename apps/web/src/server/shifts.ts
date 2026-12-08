// Layanan shift: kas harapan selalu dihitung dari transaksi tunai nyata.
import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders, payments, shifts } from "@/db/schema";
import { HttpError } from "./orders";

export type ShiftDto = {
  id: string;
  openedAt: string;
  closedAt: string | null;
  openingCash: number;
  closingCash: number | null;
  status: "open" | "closed";
  cashierName?: string;
};

export async function listShifts(outletId: string): Promise<ShiftDto[]> {
  const rows = await db
    .select()
    .from(shifts)
    .where(eq(shifts.outletId, outletId))
    .orderBy(desc(shifts.openedAt))
    .limit(50);
  return rows.map((r) => ({
    id: r.id,
    openedAt: r.openedAt.toISOString(),
    closedAt: r.closedAt?.toISOString() ?? null,
    openingCash: r.openingCash,
    closingCash: r.closingCash,
    status: r.status as "open" | "closed",
  }));
}

export async function activeShift(outletId: string): Promise<ShiftDto | null> {
  const [r] = await db
    .select()
    .from(shifts)
    .where(and(eq(shifts.outletId, outletId), eq(shifts.status, "open")))
    .orderBy(desc(shifts.openedAt))
    .limit(1);
  return r
    ? {
        id: r.id,
        openedAt: r.openedAt.toISOString(),
        closedAt: null,
        openingCash: r.openingCash,
        closingCash: null,
        status: "open" as const,
      }
    : null;
}

/** Buka shift (satu shift aktif pada satu waktu). */
export async function openShift(outletId: string, cashierId: string, openingCash: number) {
  const [existing] = await db
    .select()
    .from(shifts)
    .where(and(eq(shifts.outletId, outletId), eq(shifts.status, "open")))
    .limit(1);
  if (existing) throw new HttpError(400, "Masih ada shift aktif — tutup dulu.");
  const [row] = await db
    .insert(shifts)
    .values({ outletId, cashierId, openingCash: Math.max(0, Math.floor(openingCash)), status: "open" })
    .returning();
  return {
    id: row.id,
    openedAt: row.openedAt.toISOString(),
    closedAt: null,
    openingCash: row.openingCash,
    closingCash: null,
    status: "open" as const,
  };
}

/** Kas tunai yang benar-benar tersimpan pada jendela shift. */
export async function cashSalesOf(shift: { openedAt: Date; closedAt: Date | null }) {
  const [row] = await db
    .select({
      total: sql<number>`COALESCE(SUM(${payments.amount}), 0)`,
      count: sql<number>`COUNT(*)`,
    })
    .from(payments)
    .innerJoin(orders, eq(payments.orderId, orders.id))
    .where(
      and(
        eq(payments.method, "cash"),
        eq(orders.status, "paid"),
        gte(payments.paidAt, shift.openedAt),
        lte(payments.paidAt, shift.closedAt ?? new Date()),
      ),
    );
  return { total: Number(row?.total ?? 0), count: Number(row?.count ?? 0) };
}

/** Tutup shift: bandingkan kas akhir dengan kas harapan (server). */
export async function closeShift(shiftId: string, closingCash: number) {
  const [row] = await db.select().from(shifts).where(eq(shifts.id, shiftId)).limit(1);
  if (!row) throw new HttpError(404, "Shift tidak ditemukan.");
  if (row.status !== "open") throw new HttpError(400, "Shift sudah ditutup.");
  const { total: cashSales, count } = await cashSalesOf(row);
  const expected = row.openingCash + cashSales;
  const now = new Date();
  await db
    .update(shifts)
    .set({ status: "closed", closedAt: now, closingCash: Math.max(0, Math.floor(closingCash)) })
    .where(eq(shifts.id, shiftId));
  return {
    id: row.id,
    openedAt: row.openedAt.toISOString(),
    closedAt: now.toISOString(),
    openingCash: row.openingCash,
    closingCash: Math.max(0, Math.floor(closingCash)),
    status: "closed" as const,
    cashSales,
    transactions: count,
    expectedCash: expected,
  };
}

