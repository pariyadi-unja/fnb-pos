// Data tiruan Plan 2 mengikuti skema PRD §6 (orders, order_items, payments,
// products, dining_tables). Tersimpan di localStorage agar demo tidak hilang
// saat browser ditutup; diganti API server (Drizzle) di fase berikutnya.

import { ORDER_FLOW, type OrderStatus } from "@/lib/domain";

export type { OrderStatus };
import type { CafeSettingsDto } from "./settings";

export type { CafeSettingsDto };

export type Source = "cashier" | "guest_qr";
export type OrderType = "dine_in" | "takeaway";
export type PayMethod = "cash" | "qris";

export type MenuItem = {
  id: string;
  categoryId: "makanan" | "minuman" | "lainnya";
  name: string;
  price: number;
  imageUrl: string; // emoji pada data contoh; URL foto nanti
  description: string;
  stockQty: number;
  trackStock: boolean;
  isAvailable: boolean;
};

export type MenuItemLine = {
  menuId: string;
  name: string;
  imageUrl: string;
  price: number;
  qty: number;
  note: string;
};

export type OrderDto = {
  id: string;
  orderNumber: string;
  source: Source;
  orderType: OrderType;
  tableNumber: string | null;
  customerName: string | null;
  /** Nomor HP member yang terhubung ke pesanan (self-order/kasir). */
  memberPhone: string | null;
  items: MenuItemLine[];
  status: OrderStatus;
  discount: number;
  paymentMethod: PayMethod | null;
  paidAmount: number | null;
  /** Nomor struk unik per outlet per hari (dibuat saat pembayaran). */
  receiptNumber: string | null;
  /** Jumlah kali struk dicetak (cetak ulang tercatat). */
  printCount: number;
  cashierName: string | null;
  notes: string | null;
  createdAt: string;
  paidAt: string | null;
  servedAt: string | null;
  receiptPrintedAt: string | null;
  cancelReason: string | null;
};

export type OrderTotals = {
  subtotal: number;
  discount: number;
  tax: number;
  serviceCharge: number;
  total: number;
  count: number;
};

/** Hitung subtotal − diskon + pajak + service charge sesuai pengaturan outlet. */
export function computeTotals(
  o: { items: { price: number; qty: number }[]; discount: number },
  settings: CafeSettingsDto,
): OrderTotals {
  const subtotal = o.items.reduce((n, i) => n + i.price * i.qty, 0);
  const discount = Math.min(o.discount ?? 0, subtotal);
  const base = subtotal - discount;
  const tax = Math.round((base * settings.taxPercent) / 100);
  const serviceCharge = Math.round((base * settings.servicePercent) / 100);
  return {
    subtotal,
    discount,
    tax,
    serviceCharge,
    total: base + tax + serviceCharge,
    count: o.items.reduce((n, i) => n + i.qty, 0),
  };
}

export const orderTotal = (items: MenuItemLine[]) =>
  items.reduce((n, i) => n + i.price * i.qty, 0);

export const isPaid = (o: OrderDto) => o.status === "paid";
export const isActive = (o: OrderDto) =>
  o.status !== "paid" && o.status !== "cancelled";

/** Naikkan status pesanan satu langkah di alur papan kasir. */
export function advanceStatus(o: OrderDto): OrderDto {
  const idx = ORDER_FLOW.indexOf(o.status);
  const next = ORDER_FLOW[Math.min(idx + 1, ORDER_FLOW.length - 1)];
  return { ...o, status: next, servedAt: next === "served" ? new Date().toISOString() : o.servedAt };
}

/** Tandai pesanan lunas (panggilan dari halaman pembayaran). */
export function markPaid(
  o: OrderDto,
  method: PayMethod,
  paidAmount: number,
  receiptNumber: string,
): OrderDto {
  return {
    ...o,
    status: "paid",
    paymentMethod: method,
    paidAmount,
    receiptNumber,
    paidAt: new Date().toISOString(),
  };
}

/* ---------- Nomor struk (unik per outlet per hari, stub) ---------- */

const pad2 = (n: number) => String(n).padStart(2, "0");

export const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`;
};

export function nextReceiptNumber(seq: number) {
  const n = Math.max(seq, 0) + 1;
  return { receiptNumber: `R-${todayKey()}-${String(n).padStart(3, "0")}`, seq: n };
}

/** Catat satu kali cetak struk (waktu terakhir + jumlah cetak). */
export function markPrinted(o: OrderDto): OrderDto {
  return {
    ...o,
    receiptPrintedAt: new Date().toISOString(),
    printCount: (o.printCount ?? 0) + 1,
  };
}

/* ---------- Data contoh: menu, meja, pengguna ---------- */

const MENU_RAW: [
  string,
  MenuItem["categoryId"],
  string,
  number,
  string,
  boolean,
  number,
][] = [
  ["m1", "makanan", "Nasi Goreng Kampung", 32000, "🍳", true, 40],
  ["m2", "makanan", "Ayam Geprek Sambal Matah", 35000, "🍗", true, 25],
  ["m3", "makanan", "Mie Goreng Jawa", 30000, "🍜", true, 30],
  ["m4", "makanan", "Rice Bowl Chicken Teriyaki", 36000, "🍱", true, 20],
  ["m5", "makanan", "Nasi Ayam Bakar Madu", 38000, "🍖", false, 0],
  ["d1", "minuman", "Kopi Susu Gula Aren", 22000, "☕", true, 100],
  ["d2", "minuman", "Es Americano", 20000, "🧊", true, 80],
  ["d3", "minuman", "Matcha Latte", 28000, "🍵", true, 60],
  ["d4", "minuman", "Es Teh Manis", 10000, "🥤", true, 120],
  ["d5", "minuman", "Lemon Tea", 15000, "🍋", true, 90],
  ["d6", "minuman", "Jus Alpukat", 25000, "🥑", false, 0],
  ["s1", "lainnya", "Kentang Goreng", 20000, "🍟", true, 35],
  ["s2", "lainnya", "Pisang Goreng Keju", 18000, "🍌", true, 25],
  ["s3", "lainnya", "Roti Bakar Cokelat Keju", 22000, "🍞", true, 15],
  ["s4", "lainnya", "Croissant Butter", 24000, "🥐", true, 12],
  ["s5", "lainnya", "Air Mineral", 8000, "💧", true, 150],
];

export const MENUS: MenuItem[] = MENU_RAW.map(
  ([id, categoryId, name, price, imageUrl, isAvailable, stockQty]) => ({
    id,
    categoryId,
    name,
    price,
    imageUrl,
    isAvailable,
    stockQty,
    trackStock: true,
    description: "",
  }),
);

export const MENU_BY_ID: Record<string, MenuItem> = Object.fromEntries(
  MENUS.map((m) => [m.id, m]),
);

export const MENU_WEIGHT: Record<string, number> = {
  m1: 9,
  m2: 7,
  m3: 5,
  m4: 5,
  m5: 3,
  d1: 12,
  d2: 6,
  d3: 5,
  d4: 8,
  d5: 4,
  d6: 2,
  s1: 8,
  s2: 4,
  s3: 4,
  s4: 3,
  s5: 4,
};

export const TABLES = Array.from({ length: 12 }, (_, i) => ({
  tableNumber: String(i + 1).padStart(2, "0"),
  isActive: i !== 11,
  area: i < 8 ? "Dalam" : "Teras",
}));

export const CASHIER_NAME = "Rina Kartika";

/* ---------- Penyimpanan (localStorage, prototipe Plan 2) ---------- */

export type OrderStore = {
  v: 2;
  orders: OrderDto[];
  seq: number;
  /** Penomoran struk harian. */
  paySeq: number;
};

const KEY = "fnbpos:orders:v2";
const SEQ_BASE = 107;

const ls = {
  get(k: string) {
    try {
      return JSON.parse(localStorage.getItem(k) ?? "null");
    } catch {
      return null;
    }
  },
  set(k: string, v: unknown) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {
      /* storage penuh/diblokir: abaikan */
    }
  },
};

export function nextOrderNumber(seq: number) {
  const n = Math.max(seq, SEQ_BASE) + 1;
  return { orderNumber: "A-" + String(n).padStart(3, "0"), seq: n };
}

const line = (menuId: string, qty: number, note = ""): MenuItemLine => {
  const m = MENU_BY_ID[menuId];
  return {
    menuId,
    name: m.name,
    imageUrl: m.imageUrl,
    price: m.price,
    qty,
    note,
  };
};

const baseOrder = (): Omit<
  OrderDto,
  "id" | "orderNumber" | "source" | "orderType" | "tableNumber" | "items" | "status" | "createdAt"
> => ({
  customerName: null,
  memberPhone: null,
  discount: 0,
  paymentMethod: null,
  paidAmount: null,
  receiptNumber: null,
  printCount: 0,
  cashierName: null,
  notes: null,
  paidAt: null,
  servedAt: null,
  receiptPrintedAt: null,
  cancelReason: null,
});

let counter = 0;
const orderId = () => `ord-${Date.now().toString(36)}-${(++counter).toString(36)}`;

function seedOrders(): OrderDto[] {
  const ago = (m: number) => new Date(Date.now() - m * 60000).toISOString();
  return [
    {
      ...baseOrder(),
      id: orderId(),
      orderNumber: "A-101",
      source: "guest_qr",
      orderType: "dine_in",
      tableNumber: "05",
      items: [line("m3", 1), line("d2", 1), line("s5", 1)],
      status: "served",
      createdAt: ago(38),
    },
    {
      ...baseOrder(),
      id: orderId(),
      orderNumber: "A-102",
      source: "guest_qr",
      orderType: "dine_in",
      tableNumber: "02",
      items: [line("m4", 2), line("d5", 2)],
      status: "served",
      createdAt: ago(31),
    },
    {
      ...baseOrder(),
      id: orderId(),
      orderNumber: "A-103",
      source: "guest_qr",
      orderType: "dine_in",
      tableNumber: "09",
      items: [line("d1", 2, "1 panas, 1 dingin"), line("s1", 1)],
      status: "ready",
      createdAt: ago(19),
    },
    {
      ...baseOrder(),
      id: orderId(),
      orderNumber: "A-104",
      source: "cashier",
      orderType: "takeaway",
      tableNumber: null,
      customerName: "Budi",
      items: [line("m1", 1, "Dibungkus"), line("d4", 1)],
      status: "paid",
      paymentMethod: "qris",
      paidAmount: 50600,
      cashierName: CASHIER_NAME,
      paidAt: ago(13),
      createdAt: ago(14),
    } as OrderDto,
    {
      ...baseOrder(),
      id: orderId(),
      orderNumber: "A-105",
      source: "guest_qr",
      orderType: "dine_in",
      tableNumber: "07",
      items: [line("m2", 1, "Ekstra pedas"), line("d4", 2)],
      status: "processing",
      createdAt: ago(17),
    },
    {
      ...baseOrder(),
      id: orderId(),
      orderNumber: "A-106",
      source: "guest_qr",
      orderType: "dine_in",
      tableNumber: "03",
      items: [line("m1", 2, "Tidak pedas"), line("d3", 1), line("s2", 1)],
      status: "new",
      createdAt: ago(3),
    },
    {
      ...baseOrder(),
      id: orderId(),
      orderNumber: "A-107",
      source: "guest_qr",
      orderType: "dine_in",
      tableNumber: "10",
      items: [line("d1", 1, "Es sedikit"), line("s4", 1)],
      status: "new",
      createdAt: ago(1),
    },
    // Transaksi lunas pagi ini, untuk statistik shift & penjualan.
    {
      ...baseOrder(),
      id: orderId(),
      orderNumber: "A-099",
      source: "cashier",
      orderType: "takeaway",
      tableNumber: null,
      customerName: "Sari",
      items: [line("d1", 2), line("s4", 1)],
      status: "paid",
      paymentMethod: "cash",
      paidAmount: 82500,
      cashierName: CASHIER_NAME,
      paidAt: ago(95),
      createdAt: ago(112),
    } as OrderDto,
    {
      ...baseOrder(),
      id: orderId(),
      orderNumber: "A-100",
      source: "guest_qr",
      orderType: "dine_in",
      tableNumber: "01",
      items: [line("m1", 1), line("d2", 1)],
      status: "paid",
      paymentMethod: "qris",
      paidAmount: 63800,
      cashierName: CASHIER_NAME,
      paidAt: ago(62),
      createdAt: ago(84),
    } as OrderDto,
  ];
}

export function loadStore(): OrderStore {
  const s = ls.get(KEY) as (OrderStore & { paySeq?: number }) | null;
  if (s && s.v === 2 && typeof s.paySeq !== "number") s.paySeq = 0;
  if (!s || s.v !== 2 || Date.now() - Date.parse(s.orders[0]?.createdAt ?? "") > 12 * 3600e3) {
    const fresh: OrderStore = {
      v: 2,
      orders: seedOrders(),
      seq: SEQ_BASE,
      paySeq: 0,
    };
    ls.set(KEY, fresh);
    return fresh;
  }
  return s;
}

export function saveStore(s: OrderStore) {
  ls.set(KEY, s);
}

export function resetStore() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* abaikan */
  }
  return loadStore();
}

/** Simulasi pesanan QR tamu tiruan masuk (tombol demo di papan kasir). */
export function makeSimulatedOrder(seq: number): {
  order: OrderDto;
  seq: number;
} {
  const r = Math.random;
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const avail = MENUS.filter((m) => m.isAvailable).sort(() => r() - 0.5);
  // Kadang tamu QR mengisi nama & nomor HP (member stub Plan 5).
  const asMember = r() < 0.35;
  const member = asMember
    ? {
        customerName: pick(["Dewi", "Farhan", "Sinta", "Bagas"]),
        memberPhone: `08${Math.floor(r() * 1e10).toString().padStart(10, "0").slice(0, 10)}`,
      }
    : { customerName: null, memberPhone: null };
  const NOTES: Record<string, string[]> = {
    makanan: ["Tidak pedas", "Ekstra pedas"],
    minuman: ["Es sedikit", "Tanpa gula", "Gula sedikit"],
    lainnya: ["Saus terpisah"],
  };
  const busy = new Set(loadStore().orders.filter(isActive).map((o) => o.tableNumber));
  const free = TABLES.filter((t) => t.isActive && !busy.has(t.tableNumber));
  const table = pick(free.length ? free : TABLES.filter((t) => t.isActive));
  const next = nextOrderNumber(seq);
  return {
    order: {
      ...baseOrder(),
      ...member,
      id: orderId(),
      orderNumber: next.orderNumber,
      source: "guest_qr",
      orderType: "dine_in",
      tableNumber: table.tableNumber,
      items: avail
        .slice(0, 1 + Math.floor(r() * 3))
        .map((m) =>
          line(m.id, r() < 0.75 ? 1 : 2, r() < 0.4 ? pick(NOTES[m.categoryId]) : ""),
        ),
      status: "new",
      createdAt: new Date().toISOString(),
    },
    seq: next.seq,
  };
}
