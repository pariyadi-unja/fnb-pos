// Mesin promo & poin (Plan 5): validasi di server, satu sumber potongan per
// pesanan, setiap pemakaian tercatat.
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { members, pointRedemptions, promoUsages, promos } from "@/db/schema";
import { HttpError } from "./orders";
import { POINT_VALUE, pointsFor } from "@/lib/pricing-rules";

export type PromoRow = typeof promos.$inferSelect;

export async function listPromos(outletId: string) {
  return db
    .select()
    .from(promos)
    .where(eq(promos.outletId, outletId))
    .orderBy(desc(promos.createdAt));
}

export async function createPromo(
  outletId: string,
  input: {
    name: string;
    kind: "percent" | "fixed";
    value: number;
    minSpend: number;
    membersOnly: boolean;
    days: number[];
    start: string;
    end: string;
    code: string | null;
  },
) {
  const [row] = await db
    .insert(promos)
    .values({
      outletId,
      name: input.name.trim().slice(0, 60),
      kind: input.kind,
      value: Math.max(0, Math.floor(input.value)),
      minSpend: Math.max(0, Math.floor(input.minSpend)),
      membersOnly: input.membersOnly,
      days: input.days,
      start: input.start,
      end: input.end,
      code: input.code?.trim().toUpperCase() || null,
      isActive: true,
    })
    .returning();
  return row;
}

export async function setActivePromo(outletId: string, id: string, isActive: boolean) {
  await db
    .update(promos)
    .set({ isActive })
    .where(and(eq(promos.outletId, outletId), eq(promos.id, id)));
}

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};

/** Validasi promo pada momen bayar; lempar HttpError dengan alasan jelas. */
export async function validatePromo(
  outletId: string,
  promoId: string,
  subtotal: number,
  memberPhone: string | null,
  now = new Date(),
): Promise<number> {
  const [p] = await db
    .select()
    .from(promos)
    .where(and(eq(promos.outletId, outletId), eq(promos.id, promoId)))
    .limit(1);
  if (!p || !p.isActive) throw new HttpError(400, "Promo tidak aktif.");
  if (p.membersOnly && !memberPhone)
    throw new HttpError(400, "Promo ini khusus member — isi nomor HP member dulu.");
  const day = now.getDay();
  if (p.days.length && !p.days.includes(day))
    throw new HttpError(400, `Promo hanya berlaku pada hari terjadwal.`);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  if (toMin(p.start) > nowMin || toMin(p.end) <= nowMin)
    throw new HttpError(400, `Promo hanya berlaku ${p.start}–${p.end}.`);
  if (subtotal < p.minSpend)
    throw new HttpError(400, `Minimal belanja ${p.minSpend} untuk promo ini.`);
  const discount =
    p.kind === "percent"
      ? Math.round((subtotal * Math.min(100, p.value)) / 100)
      : Math.min(p.value, subtotal);
  return discount;
}

export type DiscountSelection =
  | { kind: "none" }
  | { kind: "promo"; promoId: string }
  | { kind: "points"; points: number };

/**
 * Terapkan satu sumber potongan pada momen pembayaran. Mengembalikan
 * {discount, pointsRedeemed, promoId} dan mencatat pemakaiannya.
 */
export async function applyDiscount(opts: {
  outletId: string;
  orderId: string;
  subtotal: number;
  memberPhone: string | null;
  selection: DiscountSelection;
}): Promise<{ discount: number; pointsRedeemed: number; promoId: string | null }> {
  const { kind } = opts.selection;
  if (kind === "none") return { discount: 0, pointsRedeemed: 0, promoId: null };

  if (kind === "promo") {
    const discount = await validatePromo(
      opts.outletId,
      opts.selection.promoId,
      opts.subtotal,
      opts.memberPhone,
    );
    await db.insert(promoUsages).values({
      promoId: opts.selection.promoId,
      orderId: opts.orderId,
      discount,
    });
    return { discount, pointsRedeemed: 0, promoId: opts.selection.promoId };
  }

  // Tukar poin: wajib member, saldo cukup, tidak melebihi subtotal.
  if (!opts.memberPhone)
    throw new HttpError(400, "Tukar poin hanya untuk member.");
  const points = Math.floor(opts.selection.points);
  if (points <= 0) throw new HttpError(400, "Jumlah poin tidak valid.");
  const balance = await memberPointsBalance(opts.outletId, opts.memberPhone);
  if (balance < points)
    throw new HttpError(400, `Saldo poin hanya ${balance}.`);
  const discount = Math.min(points * POINT_VALUE, opts.subtotal);
  const used = Math.ceil(discount / POINT_VALUE);
  await db.insert(pointRedemptions).values({
    outletId: opts.outletId,
    memberId: (await memberIdByPhone(opts.outletId, opts.memberPhone))!,
    points: used,
    orderId: opts.orderId,
  });
  return { discount, pointsRedeemed: used, promoId: null };
}

export async function memberPointsBalance(outletId: string, phone: string) {
  const [m] = await db
    .select()
    .from(members)
    .where(and(eq(members.outletId, outletId), eq(members.phone, phone)))
    .limit(1);
  if (!m) throw new HttpError(400, "Member tidak ditemukan.");
  const [earned] = await db.$client`
    SELECT COALESCE(SUM(o.total), 0) AS total
    FROM orders o
    WHERE o.outlet_id = ${outletId} AND o.status = 'paid' AND o.member_phone = ${phone}`;
  const [used] = await db.$client`
    SELECT COALESCE(SUM(r.points), 0) AS points
    FROM point_redemptions r
    WHERE r.member_id = ${m.id}`;
  const totalSpent = Number(earned?.total ?? 0);
  return Math.max(0, m.initialPoints + Math.floor(totalSpent / 10000) - Number(used?.points ?? 0));
}

async function memberIdByPhone(outletId: string, phone: string) {
  const [m] = await db
    .select({ id: members.id })
    .from(members)
    .where(and(eq(members.outletId, outletId), eq(members.phone, phone)))
    .limit(1);
  return m?.id ?? null;
}
