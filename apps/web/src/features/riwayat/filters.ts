// Filter & agregasi murni untuk halaman Riwayat Transaksi (Plan 2).
// Model data mengikuti skema PRD §6: status paid/cancelled, metode cash/qris,
// sumber guest_qr/cashier.

import {
  hhmm,
  ORDER_STATUS,
  rp,
  tgl,
  tglPanjang,
} from "@/lib/domain";
import type { CafeSettingsDto, OrderDto, OrderType, PayMethod } from "@/features/kasir/data";
import type { OrderStatus } from "@/lib/domain";
import { computeTotals, isPaid } from "@/features/kasir/data";

export const PAGE = 30;

export type RangeKey = "today" | "yesterday" | "7d" | "30d";
export type FilterKey = "method" | "source" | "status" | "cashier";

export type RiwayatFilters = {
  range: RangeKey;
  q: string;
  method: "" | PayMethod;
  source: "" | OrderType;
  status: "" | OrderStatus;
  cashier: string;
};

export const DEFAULT_FILTERS: RiwayatFilters = {
  range: "today",
  q: "",
  method: "",
  source: "",
  status: "",
  cashier: "",
};

export const RANGE_BUTTONS: [RangeKey, string][] = [
  ["today", "Hari ini"],
  ["yesterday", "Kemarin"],
  ["7d", "7 hari"],
  ["30d", "30 hari"],
];

export const FILTER_KEYS: FilterKey[] = [
  "method",
  "source",
  "status",
  "cashier",
];

export const FILTER_LABEL: Record<FilterKey, string> = {
  method: "Metode",
  source: "Sumber",
  status: "Status",
  cashier: "Kasir",
};

export const SOURCE_LABEL: Record<OrderType, string> = {
  dine_in: "Dine-in",
  takeaway: "Takeaway",
};

export const METHOD_LABEL: Record<PayMethod, string> = {
  cash: "Tunai",
  qris: "QRIS",
};

export function valueLabel(k: FilterKey, v: string) {
  if (k === "method") return METHOD_LABEL[v as PayMethod] ?? v;
  if (k === "source") return SOURCE_LABEL[v as OrderType] ?? v;
  if (k === "status")
    return ORDER_STATUS[v as OrderStatus]?.label ?? v;
  return v;
}

/* ---------- Tanggal ---------- */

export const sod = (d: string | number | Date) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x.getTime();
};

export const addDays = (d: number | Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

export function bounds(key: RangeKey, now: number) {
  const today = sod(now);
  if (key === "yesterday")
    return { start: addDays(today, -1).getTime(), end: today - 1 };
  const days = key === "7d" ? 7 : key === "30d" ? 30 : 1;
  return { start: addDays(today, -(days - 1)).getTime(), end: now };
}

export function periodText(key: RangeKey, now: number) {
  const b = bounds(key, now);
  const s = new Date(b.start);
  const e = new Date(b.end);
  if (key === "today" || key === "yesterday") return tglPanjang(s);
  return (
    (s.getFullYear() === e.getFullYear()
      ? tgl(s, { day: "numeric", month: "short" })
      : tgl(s)) +
    " – " +
    tgl(e)
  );
}

/* ---------- Label ---------- */

export const whereLabel = (t: Pick<OrderDto, "tableNumber">) =>
  t.tableNumber ? "Meja " + t.tableNumber : "Bawa pulang";

export const itemCount = (t: Pick<OrderDto, "items">) =>
  t.items.reduce((a, i) => a + i.qty, 0);

/* ---------- Filtering ---------- */

/** "meja 7" → hanya meja; "7"/"007" → meja 07 atau nomor A-007; lainnya teks. */
export function matcher(raw: string): ((t: OrderDto) => boolean) | null {
  const q = raw.trim().toLowerCase();
  if (!q) return null;
  const meja = /^meja\s*0*(\d{1,2})$/.exec(q);
  const numQ = /^(\d{1,3})$/.exec(q);
  if (meja) return (t) => !!t.tableNumber && +t.tableNumber === +meja[1]!;
  if (numQ)
    return (t) =>
      (!!t.tableNumber && +t.tableNumber === +numQ[1]!) ||
      +t.orderNumber.replace(/\D/g, "") === +numQ[1]!;
  return (t) =>
    t.orderNumber.toLowerCase().includes(q) ||
    (t.tableNumber ? ("meja " + t.tableNumber).includes(q) : "bawa pulang".includes(q)) ||
    t.items.some((i) => i.name.toLowerCase().includes(q)) ||
    (t.customerName ?? "").toLowerCase().includes(q);
}

/** Menyempitkan rentang yang dimuat dengan filter lainnya. */
export function filterTransactions(all: OrderDto[], f: RiwayatFilters) {
  const m = matcher(f.q);
  return all.filter(
    (t) =>
      (!f.method || t.paymentMethod === f.method) &&
      (!f.source || t.orderType === f.source) &&
      (!f.status || t.status === f.status) &&
      (!f.cashier || t.cashierName === f.cashier) &&
      (!m || m(t)),
  );
}

export const activeKeys = (f: RiwayatFilters) =>
  FILTER_KEYS.filter((k) => f[k]);

export const isDirty = (f: RiwayatFilters) =>
  f.range !== DEFAULT_FILTERS.range || !!f.q.trim() || activeKeys(f).length > 0;

export function cashierNames(all: OrderDto[]) {
  return [
    ...new Set(all.map((t) => t.cashierName).filter((n): n is string => !!n)),
  ].sort((a, b) => a.localeCompare(b, "id"));
}

/* ---------- Agregasi ---------- */

export function metrics(list: OrderDto[], settings: CafeSettingsDto) {
  const done = list.filter(isPaid);
  const revOf = (t: OrderDto) => computeTotals(t, settings).total;
  const rev = done.reduce((a, t) => a + revOf(t), 0);
  const part = (m: PayMethod) => {
    const a = done.filter((t) => t.paymentMethod === m);
    return { n: a.length, amt: a.reduce((s, t) => s + revOf(t), 0) };
  };
  return {
    done: done.length,
    voids: list.length - done.length,
    rev,
    cash: part("cash"),
    qris: part("qris"),
    avg: done.length ? rev / done.length : 0,
  };
}

export type DayTotals = { n: number; rev: number; voids: number };

/** Total per hari untuk seluruh daftar hasil filter (bukan hanya baris tampil). */
export function dayTotals(list: OrderDto[], settings: CafeSettingsDto) {
  const days = new Map<number, DayTotals>();
  for (const t of list) {
    const k = sod(t.createdAt);
    const o = days.get(k) ?? { n: 0, rev: 0, voids: 0 };
    if (isPaid(t)) {
      o.n++;
      o.rev += computeTotals(t, settings).total;
    } else o.voids++;
    days.set(k, o);
  }
  return days;
}

/** Kelompok baris berurutan dengan hari sama (daftar terbaru dulu). */
export function groupByDay(rows: OrderDto[]) {
  const groups: { k: number; rows: OrderDto[] }[] = [];
  for (const t of rows) {
    const k = sod(t.createdAt);
    const last = groups[groups.length - 1];
    if (last && last.k === k) last.rows.push(t);
    else groups.push({ k, rows: [t] });
  }
  return groups;
}

/** Kepala kelompok hari: bagian tebal + sisanya. */
export function dayLabel(dayStart: number, now: number): [string, string] {
  const today = sod(now);
  const d = new Date(dayStart);
  if (dayStart === today) return ["Hari ini", tglPanjang(d)];
  if (dayStart === addDays(today, -1).getTime()) return ["Kemarin", tglPanjang(d)];
  return [
    tgl(d, { weekday: "long" }),
    tgl(d, { day: "numeric", month: "long", year: "numeric" }),
  ];
}

/* ---------- Detail baris ---------- */

export function payDetail(t: OrderDto, settings: CafeSettingsDto, withMethod = true) {
  const total = computeTotals(t, settings).total;
  const amt = t.paidAmount || total;
  if (t.paymentMethod === "cash")
    return (
      (withMethod ? "Tunai · " : "") +
      (amt > total
        ? `diterima ${rp(amt)}, kembali ${rp(amt - total)}`
        : `uang pas ${rp(amt)}`)
    );
  return withMethod
    ? `QRIS · ${rp(total)}`
    : `${rp(total)} lewat QRIS`;
}

export const hhmmOf = (d: string | number | Date) => hhmm(d);
