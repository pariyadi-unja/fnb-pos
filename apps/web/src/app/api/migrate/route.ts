import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  orderItems,
  orders,
  outlets,
  payments,
  products,
  shifts,
} from "@/db/schema";
import { jsonError, requireOwner } from "@/server/route-utils";
import { randomBytes } from "node:crypto";
import type { OrderDto } from "@/features/kasir/data";

type MigratePayload = {
  app?: string;
  schema?: number;
  orders?: { orders?: OrderDto[] };
  shifts?: { shifts?: { id: string; openedAt: string; closedAt: string | null; openingCash: number; closingCash: number | null; status: string }[] };
};

/** Impor data localStorage lama ke server (sekali jalan; skip yang sudah ada). */
export async function POST(req: Request) {
  try {
    await requireOwner();
    const body = (await req.json().catch(() => null)) as MigratePayload | null;
    if (body?.app !== "fnb-pos" || body.schema !== 2)
      return NextResponse.json({ message: "Cadangan tidak dikenali." }, { status: 400 });

    const [outlet] = await db.select().from(outlets).limit(1);
    if (!outlet) return NextResponse.json({ message: "Outlet belum di-seed." }, { status: 500 });

    const productRows = await db.select().from(products);
    const byName = new Map(productRows.map((p) => [p.name.toLowerCase(), p.id]));

    let imported = 0;
    let skipped = 0;
    for (const o of body.orders?.orders ?? []) {
      const [dup] = await db
        .select({ id: orders.id })
        .from(orders)
        .where(eq(orders.orderNumber, o.orderNumber))
        .limit(1);
      if (dup) {
        skipped++;
        continue;
      }
      const items = o.items
        .map((i) => {
          const productId = byName.get(i.name.toLowerCase());
          return productId
            ? {
                productId,
                productName: i.name,
                price: i.price,
                quantity: i.qty,
                subtotal: i.price * i.qty,
                notes: i.note ?? "",
              }
            : null;
        })
        .filter((x) => x !== null);
      if (!items.length) {
        skipped++;
        continue;
      }
      const status = (o.status === "paid" ? "paid" : o.status === "cancelled" ? "cancelled" : "new") as
        | "paid"
        | "cancelled"
        | "new";
      const [row] = await db
        .insert(orders)
        .values({
          outletId: outlet.id,
          orderNumber: o.orderNumber,
          source: o.source,
          orderType: o.orderType,
          status,
          subtotal: o.items.reduce((n, i) => n + i.price * i.qty, 0),
          discount: o.discount ?? 0,
          tax: 0,
          serviceCharge: 0,
          total: o.items.reduce((n, i) => n + i.price * i.qty, 0),
          customerName: o.customerName,
          memberPhone: o.memberPhone,
          createdAt: new Date(o.createdAt),
          servedAt: o.servedAt ? new Date(o.servedAt) : null,
          paidAt: o.paidAt ? new Date(o.paidAt) : null,
          receiptNumber: o.receiptNumber ?? null,
          printCount: o.printCount ?? 0,
          receiptPrintedAt: o.receiptPrintedAt ? new Date(o.receiptPrintedAt) : null,
          cancelReason: o.cancelReason,
        })
        .returning();
      await db.insert(orderItems).values(items.map((l) => ({ ...l, orderId: row.id })));
      if (o.paidAt) {
        await db.insert(payments).values({
          orderId: row.id,
          method: o.paymentMethod === "cash" ? "cash" : "qris",
          amount: o.paidAmount ?? row.total,
          changeAmount: Math.max(0, (o.paidAmount ?? row.total) - row.total),
          status: "paid",
          paidAt: new Date(o.paidAt),
        });
      }
      imported++;
    }

    let shiftsImported = 0;
    for (const s of body.shifts?.shifts ?? []) {
      const [dup] = await db
        .select({ id: shifts.id })
        .from(shifts)
        .where(eq(shifts.id, s.id))
        .limit(1);
      if (dup) continue;
      await db.insert(shifts).values({
        id: undefined as never,
        outletId: outlet.id,
        cashierId: (await db.select({ id: orders.cashierId }).from(orders).limit(1))[0]?.id ??
          `seed-${randomBytes(4).toString("hex")}`,
        openedAt: new Date(s.openedAt),
        closedAt: s.closedAt ? new Date(s.closedAt) : null,
        openingCash: s.openingCash,
        closingCash: s.closingCash,
        status: s.status,
      });
      shiftsImported++;
    }

    return NextResponse.json({ imported, skipped, shiftsImported });
  } catch (e) {
    return jsonError(e);
  }
}
