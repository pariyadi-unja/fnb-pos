// Layanan pesanan server: satu-satunya sumber kebenaran untuk nomor pesanan,
// perhitungan total, dan perubahan status. Klien tidak bisa memaksa harga.
import { and, asc, desc, eq, gte, inArray, isNotNull, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  diningTables,
  members,
  orderItems,
  orders,
  outlets,
  payments,
  products,
  shifts,
  stockMovements,
  users,
} from "@/db/schema";
import { ORDER_FLOW, type OrderStatus } from "@/lib/domain";
import { applyDiscount, type DiscountSelection } from "./promos";
import { computeTotals, type CafeSettingsDto, type OrderDto, type PayMethod } from "@/features/kasir/data";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/* ---------- Settings ---------- */

export async function outletSettings(): Promise<{
  outlet: typeof outlets.$inferSelect;
  settings: CafeSettingsDto;
}> {
  const [outlet] = await db.select().from(outlets).limit(1);
  if (!outlet) throw new HttpError(500, "Outlet belum di-seed.");
  return {
    outlet,
    settings: {
      cafeName: outlet.name,
      address: outlet.address,
      phone: outlet.phone,
      taxPercent: outlet.taxPercent,
      servicePercent: outlet.serviceChargePercent,
      taxInclusive: outlet.taxInclusive,
      receiptPaperMm: outlet.receiptPaperMm,
      footer: outlet.receiptFooter,
    },
  };
}

/* ---------- DTO mapping ---------- */

type OrderRow = typeof orders.$inferSelect;
type ItemRow = typeof orderItems.$inferSelect;

export function toDto(o: OrderRow, items: ItemRow[], tableNumber: string | null): OrderDto {
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    source: o.source,
    orderType: o.orderType,
    tableNumber,
    customerName: o.customerName,
    memberPhone: o.memberPhone,
    items: items.map((i) => ({
      menuId: i.productId,
      name: i.productName,
      imageUrl: (i as { imageUrl?: string | null }).imageUrl ?? "",
      price: i.price,
      qty: i.quantity,
      note: i.notes,
    })),
    status: o.status as OrderStatus,
    discount: o.discount,
    paymentMethod: null,
    paidAmount: null,
    receiptNumber: o.receiptNumber,
    printCount: o.printCount,
    cashierName: null, // diisi dari join di bawah oleh pemanggil bila perlu
    notes: o.notes,
    createdAt: o.createdAt.toISOString(),
    paidAt: o.paidAt?.toISOString() ?? null,
    servedAt: null,
    receiptPrintedAt: o.receiptPrintedAt?.toISOString() ?? null,
    cancelReason: o.cancelReason,
  };
}

/** Pesanan hari ini (papan kasir): status apa pun kecuali lebih tua dari 1 hari. */
export async function listTodayOrders(): Promise<OrderDto[]> {
  const { settings } = await outletSettings();
  const since = startOfLocalDay();
  const rows = await db
    .select()
    .from(orders)
    .where(gte(orders.createdAt, since))
    .orderBy(asc(orders.createdAt));
  if (!rows.length) return [];
  const items = await db
    .select({
      id: orderItems.id,
      orderId: orderItems.orderId,
      productId: orderItems.productId,
      productName: orderItems.productName,
      price: orderItems.price,
      quantity: orderItems.quantity,
      subtotal: orderItems.subtotal,
      notes: orderItems.notes,
      imageUrl: products.imageUrl,
    })
    .from(orderItems)
    .leftJoin(products, eq(orderItems.productId, products.id))
    .where(inArray(orderItems.orderId, rows.map((r) => r.id)))
    .orderBy(asc(orderItems.id));
  const byOrder = new Map<string, (ItemRow & { imageUrl: string | null })[]>();
  for (const i of items) {
    const list = byOrder.get(i.orderId) ?? [];
    list.push(i);
    byOrder.set(i.orderId, list);
  }
  const cashiers = await db
    .select({ id: users.id, name: users.name })
    .from(users);
  const nameOf = new Map(cashiers.map((c) => [c.id, c.name]));
  return rows.map((r) => {
    const dto = toDto(r, byOrder.get(r.id) ?? [], null);
    dto.cashierName = r.cashierId ? (nameOf.get(r.cashierId) ?? null) : null;
    return dto;
  });
}

export function startOfLocalDay(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

/* ---------- Nomor unik atomik ---------- */

async function nextNumber(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  prefix: "A" | "R",
): Promise<string> {
  const day = new Date();
  const ymd = `${day.getFullYear()}${String(day.getMonth() + 1).padStart(2, "0")}${String(day.getDate()).padStart(2, "0")}`;
  const seq =
    prefix === "A"
      ? await tx
          .select({
            max: sql<number>`COALESCE(MAX(NULLIF(REGEXP_REPLACE(${orders.orderNumber}, '\\D', '', 'g'), '')::int), 107)`,
          })
          .from(orders)
      : await tx
          .select({
            max: sql<number>`COALESCE(MAX(NULLIF(SPLIT_PART(COALESCE(${orders.receiptNumber}, ''), '-', 3), '')::int), 0)`,
          })
          .from(orders)
          .where(isNotNull(orders.receiptNumber));
  const n = (seq[0]?.max ?? (prefix === "A" ? 107 : 0)) + 1;
  return prefix === "A"
    ? `A-${String(n).padStart(3, "0")}`
    : `R-${ymd}-${String(n).padStart(3, "0")}`;
}

/* ---------- Buat pesanan ---------- */

export type CreateOrderInput = {
  source: "cashier" | "guest_qr";
  cashierId: string | null;
  orderType: "dine_in" | "takeaway";
  tableNumber: string | null;
  customerName: string | null;
  memberPhone: string | null;
  discount: number;
  items: { menuId: string; qty: number; note: string }[];
};

export async function createOrder(input: CreateOrderInput): Promise<OrderDto> {
  const { outlet, settings } = await outletSettings();
  if (!input.items.length) throw new HttpError(400, "Pesanan kosong.");

  if (input.items.some((i) => !i.menuId))
    throw new HttpError(400, "Ada item tanpa menu.");
  const ids = [...new Set(input.items.map((i) => i.menuId))];
  const rows = await db.select().from(products).where(inArray(products.id, ids));
  const byId = new Map(rows.map((r) => [r.id, r]));

  // Harga khusus member otomatis bila nomor HP terdaftar.
  let memberDiscount = false;
  if (input.memberPhone) {
    const [m] = await db
      .select({ id: members.id })
      .from(members)
      .where(and(eq(members.outletId, outlet.id), eq(members.phone, input.memberPhone)))
      .limit(1);
    memberDiscount = !!m;
  }
  const lines = input.items.map((l) => {
    const p = byId.get(l.menuId);
    if (!p) throw new HttpError(400, `Menu tidak dikenal: ${l.menuId}`);
    if (!p.isAvailable) throw new HttpError(400, `${p.name} sedang habis.`);
    const qty = Math.max(1, Math.min(50, Math.floor(l.qty)));
    const price = memberDiscount && p.memberPrice != null ? p.memberPrice : p.price;
    return {
      productId: p.id,
      productName: p.name,
      price,
      quantity: qty,
      subtotal: price * qty,
      notes: (l.note ?? "").trim().slice(0, 120),
    };
  });

  const discount = Math.max(0, Math.min(input.discount ?? 0, lines.reduce((n, l) => n + l.subtotal, 0)));
  const t = computeTotals(
    {
      items: lines.map((l) => ({ price: l.price, qty: l.quantity })),
      discount,
    },
    settings,
  );

  // Meja (dine-in)
  let tableId: string | null = null;
  let tableNumber: string | null = null;
  if (input.orderType === "dine_in" && input.tableNumber) {
    const [tb] = await db
      .select()
      .from(diningTables)
      .where(
        and(eq(diningTables.outletId, outlet.id), eq(diningTables.tableNumber, input.tableNumber)),
      )
      .limit(1);
    if (!tb) throw new HttpError(400, `Meja ${input.tableNumber} tidak ada.`);
    tableId = tb.id;
    tableNumber = tb.tableNumber;
  }

  // Shift aktif mana pun di outlet ini
  const [shift] = await db
    .select()
    .from(shifts)
    .where(and(eq(shifts.outletId, outlet.id), eq(shifts.status, "open")))
    .limit(1);

  // Nomor atomik: transaksi + unique constraint + 3 percobaan ulang.
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await db.transaction(async (tx) => {
        const orderNumber = await nextNumber(tx, "A");
        const [row] = await tx
          .insert(orders)
          .values({
            outletId: outlet.id,
            shiftId: shift?.id ?? null,
            tableId,
            cashierId: input.cashierId,
            orderNumber,
            source: input.source,
            orderType: input.orderType,
            status: "new",
            subtotal: t.subtotal,
            discount: t.discount,
            tax: t.tax,
            serviceCharge: t.serviceCharge,
            total: t.total,
            customerName: input.customerName,
            memberPhone: input.memberPhone,
          })
          .returning();
        await tx.insert(orderItems).values(lines.map((l) => ({ ...l, orderId: row.id })));
        // Member otomatis dari nomor HP tamu (Plan 5) bila belum terdaftar.
        if (input.memberPhone) {
          const [dup] = await tx
            .select({ id: members.id })
            .from(members)
            .where(and(eq(members.outletId, outlet.id), eq(members.phone, input.memberPhone)))
            .limit(1);
          if (!dup)
            await tx.insert(members).values({
              outletId: outlet.id,
              name: input.customerName ?? "Member " + input.memberPhone.slice(-4),
              phone: input.memberPhone,
              level: "Member",
              initialPoints: 0,
            });
        }
        const dto = toDto(row, [], tableNumber);
        dto.items = lines.map((l) => ({
          menuId: l.productId,
          name: l.productName,
          imageUrl: byId.get(l.productId)?.imageUrl ?? "🍽️",
          price: l.price,
          qty: l.quantity,
          note: l.notes,
        }));
        dto.paidAmount = null;
        dto.paymentMethod = null;
        dto.servedAt = null;
        return dto;
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      if (msg.includes("orders_order_number_key") && attempt < 2) continue;
      throw e;
    }
  }
  throw new HttpError(500, "Gagal membuat nomor pesanan.");
}

/* ---------- Ubah status ---------- */

async function getOrderRow(id: string) {
  const [row] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  if (!row) throw new HttpError(404, "Pesanan tidak ditemukan.");
  return row;
}

export async function advanceOrder(id: string): Promise<OrderDto> {
  const row = await getOrderRow(id);
  if (row.status === "paid") throw new HttpError(400, "Pesanan sudah lunas.");
  if (row.status === "cancelled") throw new HttpError(400, "Pesanan sudah dibatalkan.");
  const idx = ORDER_FLOW.indexOf(row.status as OrderStatus);
  const next = ORDER_FLOW[Math.min(idx + 1, ORDER_FLOW.length - 2)]; // maksimal served
  await db
    .update(orders)
    .set({
      status: next,
      servedAt: next === "served" ? new Date() : row.servedAt,
    })
    .where(eq(orders.id, id));
  return withItems(await getOrderRow(id));
}

export async function cancelOrder(id: string, reason: string): Promise<OrderDto> {
  const row = await getOrderRow(id);
  if (row.status === "paid")
    throw new HttpError(400, "Pesanan lunas tidak bisa dibatalkan.");
  if (row.status === "cancelled") throw new HttpError(400, "Sudah dibatalkan.");
  await db
    .update(orders)
    .set({ status: "cancelled", cancelReason: reason.trim().slice(0, 200) })
    .where(eq(orders.id, id));
  return withItems(await getOrderRow(id));
}

/* ---------- Pembayaran ---------- */

export async function payOrder(
  id: string,
  input: {
    method: PayMethod;
    received: number;
    reference?: string | null;
    selection: DiscountSelection;
    manualDiscount?: number;
  },
): Promise<OrderDto & { change: number }> {
  const row = await getOrderRow(id);
  if (row.status === "paid") throw new HttpError(400, "Pesanan sudah lunas.");
  if (row.status === "cancelled") throw new HttpError(400, "Pesanan dibatalkan.");
  if (row.status !== "served" && row.status !== "ready" && row.status !== "processing")
    throw new HttpError(400, "Pesanan belum diproses.");

  // Satu sumber potongan; total final dihitung server.
  const applied = await applyDiscount({
    outletId: row.outletId,
    orderId: id,
    subtotal: row.subtotal,
    memberPhone: row.memberPhone,
    selection:
      input.selection.kind === "none" && (input.manualDiscount ?? 0) > 0
        ? ({ kind: "none" } as const)
        : input.selection,
  });
  const discount =
    input.selection.kind === "none"
      ? Math.min(Math.max(0, Math.floor(input.manualDiscount ?? 0)), row.subtotal)
      : applied.discount;
  const base = row.subtotal - discount;
  const tax = Math.round((base * row.tax) / Math.max(1, row.subtotal - row.discount || 1));
  const serviceCharge = Math.round((base * row.serviceCharge) / Math.max(1, row.subtotal - row.discount || 1));
  const total = base + tax + serviceCharge;
  const received = Math.floor(input.received);
  if (input.method === "cash") {
    if (received < total)
      throw new HttpError(400, `Uang diterima kurang ${total - received}.`);
  } else {
    // QRIS manual: nominal = total setelah potongan.
    input.received = total;
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await db.transaction(async (tx) => {
        const receiptNumber = await nextNumber(tx, "R");
        const now = new Date();
        await tx
          .update(orders)
          .set({
            status: "paid",
            paidAt: now,
            receiptNumber,
            discount,
            discountSource: applied.promoId ? "promo" : applied.pointsRedeemed ? "points" : discount > 0 ? "manual" : null,
            promoId: applied.promoId,
            pointsRedeemed: applied.pointsRedeemed,
            tax,
            serviceCharge,
            total,
          })
          .where(and(eq(orders.id, id), ne(orders.status, "paid")));
        await tx.insert(payments).values({
          orderId: id,
          method: input.method,
          amount: input.method === "cash" ? received : total,
          changeAmount: input.method === "cash" ? received - total : 0,
          status: "paid",
          reference: input.reference?.slice(0, 120) ?? null,
          paidAt: now,
        });
        const freshRows = await tx.select().from(orders).where(eq(orders.id, id)).limit(1);
        const freshRow = freshRows[0]!;
        const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, id));

        // Stok sederhana: kurangi stok menu yang dilacak saat lunas.
        for (const it of items) {
          const [prod] = await tx.select().from(products).where(eq(products.id, it.productId));
          if (prod?.trackStock) {
            await tx
              .update(products)
              .set({ stockQty: Math.max(0, prod.stockQty - it.quantity) })
              .where(eq(products.id, it.productId));
            await tx.insert(stockMovements).values({
              productId: it.productId,
              orderId: id,
              type: "sale",
              quantity: it.quantity,
            });
          }
        }

        const dto = toDto(freshRow, items, null);
        dto.paymentMethod = input.method;
        dto.paidAmount = input.method === "cash" ? received : total;
        dto.servedAt = freshRow.servedAt?.toISOString() ?? null;
        return { ...dto, change: input.method === "cash" ? received - total : 0 };
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      if (msg.includes("orders_receipt_number_key") && attempt < 2) continue;
      throw e;
    }
  }
  throw new HttpError(500, "Gagal membuat nomor struk.");
}

/* ---------- Catat cetak ---------- */

export async function recordPrint(id: string): Promise<OrderDto> {
  const row = await getOrderRow(id);
  if (row.status !== "paid")
    throw new HttpError(400, "Struk hanya untuk pesanan lunas.");
  await db
    .update(orders)
    .set({ printCount: row.printCount + 1, receiptPrintedAt: new Date() })
    .where(eq(orders.id, id));
  return withItems(await getOrderRow(id));
}

/* ---------- Detail ---------- */

export async function getOrder(id: string): Promise<OrderDto> {
  return withItems(await getOrderRow(id));
}

export async function withItems(row: OrderRow): Promise<OrderDto> {
  const items = await db
    .select({
      id: orderItems.id,
      orderId: orderItems.orderId,
      productId: orderItems.productId,
      productName: orderItems.productName,
      price: orderItems.price,
      quantity: orderItems.quantity,
      subtotal: orderItems.subtotal,
      notes: orderItems.notes,
      imageUrl: products.imageUrl,
    })
    .from(orderItems)
    .leftJoin(products, eq(orderItems.productId, products.id))
    .where(eq(orderItems.orderId, row.id))
    .orderBy(asc(orderItems.id));
  const [tb] = row.tableId
    ? await db
        .select({ n: diningTables.tableNumber })
        .from(diningTables)
        .where(eq(diningTables.id, row.tableId))
    : [];
  const [cashier] = row.cashierId
    ? await db.select({ name: users.name }).from(users).where(eq(users.id, row.cashierId))
    : [];
  const dto = toDto(row, items, tb?.n ?? null);
  dto.cashierName = cashier?.name ?? null;
  const [pay] = await db
    .select()
    .from(payments)
    .where(eq(payments.orderId, row.id))
    .orderBy(desc(payments.paidAt))
    .limit(1);
  if (pay && row.status === "paid") {
    dto.paymentMethod = pay.method;
    dto.paidAmount = pay.amount;
  }
  return dto;
}
