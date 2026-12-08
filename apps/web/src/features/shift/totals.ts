// Hitungan ringkas satu shift dari data pesanan (stub frontend): penjualan
// tunai & QRIS pada jendela waktu shift, kas harapan, dan selisih.

import type { OrderDto } from "@/features/kasir/data";
import { computeTotals, isPaid } from "@/features/kasir/data";
import { SETTINGS } from "@/features/kasir/settings";
import type { ShiftDto } from "./data";

export type ShiftTotals = {
  transactions: number;
  cashSales: number;
  qrisSales: number;
  unpaidCount: number;
  expectedCash: number;
};

const inShift = (t: string | null, shift: ShiftDto, now: number) => {
  if (!t) return false;
  const at = Date.parse(t);
  const end =
    shift.status === "open"
      ? now
      : Date.parse(shift.closedAt ?? new Date(now).toISOString());
  return at >= Date.parse(shift.openedAt) && at <= end;
};

/** Ringkasan shift dari pesanan yang dibayar di dalam jendela shift. */
export function shiftTotals(
  orders: OrderDto[],
  shift: ShiftDto,
  now: number,
): ShiftTotals {
  let cash = 0;
  let qris = 0;
  let transactions = 0;
  let unpaid = 0;
  for (const o of orders) {
    if (isPaid(o) && inShift(o.paidAt, shift, now)) {
      const total = computeTotals(o, SETTINGS).total;
      if (o.paymentMethod === "cash") cash += total;
      else qris += total;
      transactions += 1;
    }
    if (o.status === "cancelled") continue;
    if (!isPaid(o) && inShift(o.createdAt, shift, now)) unpaid += 1;
  }
  return {
    transactions,
    cashSales: cash,
    qrisSales: qris,
    unpaidCount: unpaid,
    expectedCash: shift.openingCash + cash,
  };
}
