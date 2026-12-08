"use client";

// Draf pesanan manual (autosave) + pembuatan pesanan di store lokal.
// Saat API server aktif, createManualOrder mengirim ke POST /api/orders.

import {
  CASHIER_NAME,
  MENU_BY_ID,
  computeTotals,
  isActive,
  loadStore,
  nextOrderNumber,
  saveStore,
  type MenuItemLine,
  type OrderDto,
  type OrderType,
} from "@/features/kasir/data";
import { SETTINGS } from "@/features/kasir/settings";
import { getSession } from "@/lib/session";

export type ManualDraft = {
  dine: OrderType;
  tableNumber: string;
  customer: string;
  discount: string;
  lines: { menuId: string; qty: number; note: string }[];
};

export const emptyDraft = (): ManualDraft => ({
  dine: "dine_in",
  tableNumber: "",
  customer: "",
  discount: "",
  lines: [],
});

export const isBlankDraft = (d: ManualDraft) =>
  !d.lines.length && !d.customer.trim() && !d.discount && !d.tableNumber;

const KEY = "fnbpos:manual-draft:v1";

const ls = {
  get(): ManualDraft | null {
    try {
      return JSON.parse(localStorage.getItem(KEY) ?? "null");
    } catch {
      return null;
    }
  },
  set(v: ManualDraft | null) {
    try {
      if (v) localStorage.setItem(KEY, JSON.stringify(v));
      else localStorage.removeItem(KEY);
    } catch {
      /* abaikan */
    }
  },
};

export function loadDraft(): ManualDraft {
  return ls.get() ?? emptyDraft();
}

export function saveDraft(d: ManualDraft | null) {
  ls.set(d);
}

let counter = 0;
const orderId = () =>
  `ord-${Date.now().toString(36)}-${(++counter).toString(36)}`;

/** Buat pesanan baru di store lokal; kembalikan pesanan lengkap + nomornya. */
export function createManualOrder(draft: ManualDraft): OrderDto {
  const store = loadStore();
  const next = nextOrderNumber(store.seq);
  const order: OrderDto = {
    id: orderId(),
    orderNumber: next.orderNumber,
    source: "cashier",
    orderType: draft.dine,
    tableNumber:
      draft.dine === "dine_in" && draft.tableNumber ? draft.tableNumber : null,
    customerName: draft.customer.trim() || null,
    memberPhone: null,
    items: draft.lines.map((l) => {
      const m = MENU_BY_ID[l.menuId];
      return {
        menuId: l.menuId,
        name: m?.name ?? l.menuId,
        imageUrl: m?.imageUrl ?? "🍽️",
        price: m?.price ?? 0,
        qty: l.qty,
        note: l.note.trim(),
      };
    }),
    status: "new",
    discount: Number(draft.discount) || 0,
    paymentMethod: null,
    paidAmount: null,
    receiptNumber: null,
    printCount: 0,
    cashierName: getSession()?.name ?? CASHIER_NAME,
    notes: null,
    createdAt: new Date().toISOString(),
    paidAt: null,
    servedAt: null,
    receiptPrintedAt: null,
    cancelReason: null,
  };
  saveStore({ ...store, orders: [...store.orders, order], seq: next.seq });
  return order;
}

export { computeTotals, isActive, SETTINGS };
