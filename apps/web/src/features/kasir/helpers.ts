// Aturan papan kasir & label (Plan 2: status new/processing/ready/served,
// sumber cashier/guest_qr).

import { minsSince, ORDER_STATUS, type OrderStatus } from "@/lib/domain";
import type { CafeSettingsDto } from "./settings";
import type { OrderDto, Source } from "./data";
import { computeTotals } from "./data";

export type BoardLane = {
  key: Extract<OrderStatus, "new" | "processing" | "ready" | "served">;
  title: string;
  empty: string;
};

export const LANES: BoardLane[] = [
  { key: "new", title: "Baru masuk", empty: "Belum ada pesanan baru" },
  {
    key: "processing",
    title: "Diproses",
    empty: "Tidak ada yang sedang dibuat",
  },
  { key: "ready", title: "Siap diantar", empty: "Belum ada pesanan siap" },
  {
    key: "served",
    title: "Diantar · belum bayar",
    empty: "Semua pesanan sudah lunas",
  },
];

export const STEP_LABEL = ["Baru", "Diproses", "Siap", "Diantar", "Lunas"];

export const CANCEL_REASONS = [
  "Pelanggan batal",
  "Menu habis",
  "Pesanan ganda",
  "Salah input",
];

export type SourceFilter = "ALL" | Source;

export const SOURCE_TABS: [SourceFilter, string][] = [
  ["ALL", "Semua"],
  ["guest_qr", "QR tamu"],
  ["cashier", "Kasir"],
];

export const whereLabel = (o: OrderDto) =>
  o.orderType === "dine_in" && o.tableNumber
    ? "Meja " + o.tableNumber
    : "Bawa pulang";

export const srcLabel = (o: OrderDto) =>
  o.source === "guest_qr"
    ? "Pesanan QR"
    : "Kasir" + (o.customerName ? " · a.n. " + o.customerName : "");

export const isLate = (o: OrderDto, now: number) =>
  (o.status === "new" && minsSince(o.createdAt, now) >= 5) ||
  (o.status === "processing" && minsSince(o.createdAt, now) >= 15);

export const shortAgo = (d: string, now: number) => {
  const m = minsSince(d, now);
  if (m < 1) return "Baru";
  if (m < 60) return m + " mnt";
  return Math.floor(m / 60) + " j " + (m % 60) + " m";
};

export type NextAction = { label: string; act: "advance" | "pay" };

export function nextAction(o: OrderDto): NextAction | null {
  if (o.status === "new") return { label: "Terima & proses", act: "advance" };
  if (o.status === "processing") return { label: "Tandai siap", act: "advance" };
  if (o.status === "ready")
    return {
      label: o.orderType === "dine_in" && o.tableNumber
        ? `Antar ke Meja ${o.tableNumber}`
        : "Serahkan ke pelanggan",
      act: "advance",
    };
  if (o.status === "served") return { label: "Terima pembayaran", act: "pay" };
  return null;
}

/** Toast setelah satu langkah papan (pesanan hasil advance). */
export function advanceMessage(o: OrderDto) {
  switch (o.status) {
    case "processing":
      return `${o.orderNumber} diterima — mulai dibuat`;
    case "ready":
      return `${o.orderNumber} siap — antar ke ${whereLabel(o).toLowerCase()}`;
    case "served":
      return `${o.orderNumber} sudah diantar — menunggu pembayaran`;
    case "paid":
      return `${o.orderNumber} lunas`;
    default:
      return "";
  }
}

/** Cari berdasarkan nomor, "meja 07"/"bawa pulang", pelanggan, dan nama menu. */
export function matchesQuery(o: OrderDto, q: string) {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  return [
    o.orderNumber,
    o.orderType === "dine_in" && o.tableNumber ? "meja " + o.tableNumber : "bawa pulang",
    o.customerName,
    ...o.items.map((i) => i.name),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .includes(needle);
}

export const statusOf = (s: OrderStatus) => ORDER_STATUS[s];

export const totalOf = (o: OrderDto, settings: CafeSettingsDto) =>
  computeTotals(o, settings).total;

type WindowWithWebkitAudio = Window & {
  webkitAudioContext?: typeof AudioContext;
};

/** Bunyi dua nada untuk pesanan baru (Web Audio, tanpa aset). */
export function playChime(ctx: { current: AudioContext | null }) {
  try {
    const Ctor =
      window.AudioContext ??
      (window as WindowWithWebkitAudio).webkitAudioContext;
    if (!Ctor) return;
    const actx = (ctx.current ??= new Ctor());
    if (actx.state === "suspended") void actx.resume();
    [880, 1318].forEach((f, i) => {
      const osc = actx.createOscillator();
      const g = actx.createGain();
      const t = actx.currentTime + i * 0.16;
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
      osc.connect(g).connect(actx.destination);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  } catch {
    /* audio diblokir atau tidak didukung */
  }
}
