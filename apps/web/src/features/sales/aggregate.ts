// Agregasi ringkas untuk halaman Penjualan (stub frontend). Pesanan live
// (papan kasir) digabung dengan riwayat tiruan deterministik 30 hari agar
// ringkasan 7/30 hari terasa nyata. Nanti diganti query laporan API Go.

import {
  orderTotal,
  MENU_BY_ID,
  MENU_WEIGHT,
  TABLES,
  type MenuItemLine,
  type OrderDto,
} from "@/features/kasir/data";

export type RangeKey = "today" | "7d" | "30d";

export const RANGE: Record<RangeKey, { days: number; label: string }> = {
  today: { days: 1, label: "Hari ini" },
  "7d": { days: 7, label: "7 hari terakhir" },
  "30d": { days: 30, label: "30 hari terakhir" },
};

export const sod = (d: number | Date) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x.getTime();
};
export const addDays = (d: number | Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
const pad = (n: number) => String(n).padStart(2, "0");
export const ymd = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/* ---------- Riwayat tiruan deterministik ---------- */

/** PRNG mulberry32: hasil sama untuk tanggal yang sama. */
function mulberry32(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MENU_POOL = Object.values(MENU_BY_ID).flatMap((m) =>
  Array<MenuItemLine["menuId"]>(MENU_WEIGHT[m.id] ?? 1).fill(m.id),
);
const HOUR_POOL = [
  0, 0, 0, 0, 0, 0, 0, 0, 3, 4, 5, 7, 10, 9, 6, 5, 6, 8, 10, 9, 7, 5, 3, 0,
].flatMap((w, h) => Array<number>(w).fill(h));

/** Pesanan lunas tiruan untuk N hari terakhir termasuk hari ini (tidak disimpan). */
export function synthHistory(days: number, now: number): OrderDto[] {
  const out: OrderDto[] = [];
  for (let d = days - 1; d >= 0; d--) {
    const day = addDays(sod(now), -d);
    const r = mulberry32(Math.floor(day.getTime() / 86400e3));
    const weekend = new Date(day).getDay() === 0 || new Date(day).getDay() === 6;
    const n = Math.round(
      (weekend ? 58 : 40) * (0.85 + r() * 0.3),
    );
    for (let i = 0; i < n; i++) {
      const at = new Date(day);
      at.setHours(
        HOUR_POOL[Math.floor(r() * HOUR_POOL.length)],
        Math.floor(r() * 60),
        Math.floor(r() * 60),
      );
      // Hari ini: jangan buat pesanan "masa depan".
      if (at.getTime() > now) continue;
      const lines: MenuItemLine[] = [];
      const k = 1 + Math.floor(r() * r() * 4);
      for (let j = 0; j < k; j++) {
        const m = MENU_BY_ID[MENU_POOL[Math.floor(r() * MENU_POOL.length)]];
        const qty = r() < 0.8 ? 1 : 2;
        lines.push({
          menuId: m.id,
          name: m.name,
          imageUrl: m.imageUrl,
          price: m.price,
          qty,
          note: "",
        });
      }
      const cash = r() < 0.45;
      const qr = r() < 0.7;
      out.push({
        id: `hist-${ymd(new Date(day))}-${pad(i + 1)}`,
        orderNumber:
          "H-" + ymd(new Date(day)).replaceAll("-", "") + "-" + pad(i + 1),
        source: qr ? "guest_qr" : "cashier",
        orderType: qr ? "dine_in" : "takeaway",
        tableNumber: qr
          ? TABLES[Math.floor(r() * TABLES.length)].tableNumber
          : null,
        customerName: null,
        memberPhone: null,
        items: lines,
        discount: 0,
        status: "paid",
        paymentMethod: cash ? "cash" : "qris",
        paidAmount: orderTotal(lines),
        receiptNumber: null,
        printCount: 0,
        cashierName: "Rina Kartika",
        notes: null,
        createdAt: at.toISOString(),
        paidAt: at.toISOString(),
        servedAt: at.toISOString(),
        receiptPrintedAt: null,
        cancelReason: null,
      });
    }
  }
  return out;
}

/* ---------- Ringkasan ---------- */

export type TopMenu = {
  id: string;
  name: string;
  emoji: string;
  qty: number;
  rev: number;
};

export type PayPart = { n: number; amt: number };

export type Metrics = {
  rev: number;
  cnt: number;
  avg: number;
  top: TopMenu[];
  qtyAll: number;
  pay: { cash: PayPart; qris: PayPart };
  src: { guestQr: PayPart; cashier: PayPart };
};

const isDone = (o: OrderDto) => o.status === "paid";

/** Agregasi pesanan selesai: omzet, jumlah, rata-rata, menu terlaris, bayar. */
export function metrics(list: OrderDto[]): Metrics {
  const done = list.filter(isDone);
  const revOf = (o: OrderDto) => orderTotal(o.items);
  const rev = done.reduce((n, o) => n + revOf(o), 0);
  const items = new Map<string, TopMenu>();
  for (const o of done)
    for (const i of o.items) {
      let m = items.get(i.menuId);
      if (!m) {
        m = { id: i.menuId, name: i.name, emoji: i.imageUrl, qty: 0, rev: 0 };
        items.set(i.menuId, m);
      }
      m.qty += i.qty;
      m.rev += i.price * i.qty;
    }
  const top = [...items.values()].sort((a, b) => b.qty - a.qty || b.rev - a.rev);
  const part = (f: (o: OrderDto) => boolean): PayPart => {
    const a = done.filter(f);
    return { n: a.length, amt: a.reduce((n, o) => n + revOf(o), 0) };
  };
  return {
    rev,
    cnt: done.length,
    avg: done.length ? rev / done.length : 0,
    top,
    qtyAll: top.reduce((n, m) => n + m.qty, 0),
    pay: {
      cash: part((o) => o.paymentMethod === "cash"),
      qris: part((o) => o.paymentMethod === "qris"),
    },
    src: {
      guestQr: part((o) => o.source === "guest_qr"),
      cashier: part((o) => o.source === "cashier"),
    },
  };
}

/** Rentang [start, end] untuk kunci rentang; prev = periode sepanjang sama. */
export function period(key: RangeKey, now: number) {
  const today = sod(now);
  const start =
    key === "today" ? today : addDays(today, -(RANGE[key].days - 1)).getTime();
  const shift = key === "today" ? 7 : RANGE[key].days;
  return {
    start,
    end: now,
    prev: {
      start: addDays(start, -shift).getTime(),
      end: addDays(now, -shift).getTime(),
    },
  };
}

export const inRange = (o: OrderDto, s: number, e: number) => {
  const at = Date.parse(o.createdAt);
  return at >= s && at <= e;
};

/** Perubahan persen dibanding periode sebelumnya; null bila tak ada pembanding. */
export function percentChange(cur: number, prev: number): string | null {
  if (!prev) return null;
  const pct = ((cur - prev) / prev) * 100;
  if (Math.abs(pct) < 0.05) return "0%";
  const dir = pct > 0 ? "naik" : "turun";
  const abs = Math.abs(pct);
  return `${dir} ${abs.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`;
}

export type Bucket = {
  label: string;
  title: string;
  rev: number;
  cnt: number;
  current: boolean;
  future: boolean;
};

/** Batang grafik: per jam untuk "Hari ini", per hari untuk rentang lain. */
export function chartBuckets(list: OrderDto[], key: RangeKey, now: number): Bucket[] {
  const done = list.filter(isDone);
  if (key === "today") {
    const nowH = new Date(now).getHours();
    return Array.from({ length: 15 }, (_, k) => {
      const h = 8 + k;
      const a = done.filter((o) => new Date(o.createdAt).getHours() === h);
      return {
        label: pad(h),
        title: `Pukul ${pad(h)}.00–${pad(h)}.59`,
        rev: a.reduce((n, o) => n + orderTotal(o.items), 0),
        cnt: a.length,
        current: h === nowH,
        future: h > nowH,
      };
    });
  }
  const n = RANGE[key].days;
  const today = sod(now);
  return Array.from({ length: n }, (_, k) => {
    const d = addDays(today, k - n + 1);
    const a = done.filter((o) => sod(Date.parse(o.createdAt)) === d.getTime());
    const cur = k === n - 1;
    return {
      label:
        n <= 7
          ? cur
            ? "Hari ini"
            : new Date(d).toLocaleDateString("id-ID", { weekday: "short" })
          : `${pad(new Date(d).getDate())}/${pad(new Date(d).getMonth() + 1)}`,
      title: new Date(d).toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "short",
      }),
      rev: a.reduce((nn, o) => nn + orderTotal(o.items), 0),
      cnt: a.length,
      current: cur,
      future: false,
    };
  });
}

/* ---------- Laporan owner lebih dalam (Plan 4) ---------- */

export type HourBucket = { h: number; rev: number; cnt: number };

/** Distribusi pesanan & omzet per jam (akumulasi seluruh rentang terpilih). */
export function hourDistribution(list: OrderDto[]): HourBucket[] {
  const done = list.filter(isDone);
  return Array.from({ length: 24 }, (_, h) => {
    const a = done.filter((o) => new Date(o.createdAt).getHours() === h);
    return {
      h,
      rev: a.reduce((n, o) => n + orderTotal(o.items), 0),
      cnt: a.length,
    };
  });
}

export const busiestHour = (hours: HourBucket[]): HourBucket | null =>
  hours.reduce<HourBucket | null>(
    (a, b) => (a == null || (b.cnt > a.cnt || (b.cnt === a.cnt && b.rev > a.rev)) && b.cnt > 0 ? b : a),
    null,
  );

/** Rentang tanggal kustom (PRD: filter periode + rentang tanggal). */
export function customBounds(from: string, to: string, now: number) {
  const start = from ? sod(Date.parse(`${from}T00:00:00`)) : 0;
  const end = to ? sod(Date.parse(`${to}T00:00:00`)) + 86400e3 - 1 : now;
  return { start, end: Math.min(end, now) };
}

/** Bucket harian untuk rentang kustom. */
export function customDayBuckets(
  list: OrderDto[],
  from: string,
  to: string,
  now: number,
): Bucket[] {
  const done = list.filter(isDone);
  const b = customBounds(from, to, now);
  const days = Math.max(1, Math.round((b.end - b.start) / 86400e3));
  return Array.from({ length: Math.min(days, 60) }, (_, k) => {
    const d = b.start + k * 86400e3;
    const a = done.filter((o) => sod(Date.parse(o.createdAt)) === d);
    return {
      label: `${pad(new Date(d).getDate())}/${pad(new Date(d).getMonth() + 1)}`,
      title: new Date(d).toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "short",
      }),
      rev: a.reduce((nn, o) => nn + orderTotal(o.items), 0),
      cnt: a.length,
      current: false,
      future: false,
    };
  });
}
