// Pesanan self-order tamu (Plan 5): dibuat dari halaman publik /t/<token>,
// tanpa login. Harga & total dihitung dari data menu lokal (stub) — server
// yang memvalidasi di fase backend. Pesanan masuk papan kasir lewat
// listener storage (stub kanal push).

import {
  MENU_BY_ID,
  isActive,
  loadStore,
  nextOrderNumber,
  saveStore,
  type MenuItemLine,
  type OrderDto,
} from "@/features/kasir/data";
import { TABLES } from "@/features/menu/data";

export type GuestLine = { menuId: string; qty: number; note: string };

export type GuestOrderInput = {
  token: string;
  lines: GuestLine[];
  customerName: string;
  phone: string;
};

/** Cari meja berdasarkan token QR; null bila tidak valid. */
export const tableByToken = (token: string) =>
  TABLES.find((t) => t.qrToken === token) ?? null;

export const tableActiveOrder = (tableNumber: string) =>
  loadStore()
    .orders.filter(isActive)
    .find(
      (o) => o.tableNumber === tableNumber && o.source === "guest_qr",
    ) ?? null;

export const guestTotal = (lines: GuestLine[]) =>
  lines.reduce((n, l) => n + (MENU_BY_ID[l.menuId]?.price ?? 0) * l.qty, 0);

/** Batas sederhana anti-banjir pesanan per meja (stub pembatasan laju). */
const SEND_COOLDOWN_MS = 8_000;
let lastSentAt = 0;
export const canSendNow = () => Date.now() - lastSentAt > SEND_COOLDOWN_MS;

let counter = 0;
const orderId = () =>
  `ord-${Date.now().toString(36)}-${(++counter).toString(36)}`;

/** Kirim pesanan tamu: simpan ke store sehingga muncul di papan kasir. */
export function submitGuestOrder(input: GuestOrderInput): OrderDto {
  const table = tableByToken(input.token);
  const store = loadStore();
  const next = nextOrderNumber(store.seq);
  const items: MenuItemLine[] = input.lines.map((l) => {
    const m = MENU_BY_ID[l.menuId];
    return {
      menuId: l.menuId,
      name: m?.name ?? l.menuId,
      imageUrl: m?.imageUrl ?? "🍽️",
      price: m?.price ?? 0,
      qty: l.qty,
      note: l.note.trim(),
    };
  });
  const order: OrderDto = {
    id: orderId(),
    orderNumber: next.orderNumber,
    source: "guest_qr",
    orderType: "dine_in",
    tableNumber: table?.tableNumber ?? null,
    customerName: input.customerName.trim() || null,
    memberPhone: input.phone.replace(/[^\d]/g, "") || null,
    items,
    status: "new",
    discount: 0,
    paymentMethod: null,
    paidAmount: null,
    receiptNumber: null,
    printCount: 0,
    cashierName: null,
    notes: null,
    createdAt: new Date().toISOString(),
    paidAt: null,
    servedAt: null,
    receiptPrintedAt: null,
    cancelReason: null,
  };
  saveStore({ ...store, orders: [...store.orders, order], seq: next.seq });
  lastSentAt = Date.now();
  return order;
}
