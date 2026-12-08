// Pure business rules and formatting shared across screens. No browser- or
// Node-only code here. Ported from iul-fnb/packages/shared/src/fnb/domain.ts.

export type OrderStatus =
  | "new"
  | "processing"
  | "ready"
  | "served"
  | "paid"
  | "cancelled";

/** Status label dan data-tone .l-staf-chip (Plan 2: new/processing/ready/served/paid). */
export const ORDER_STATUS: Record<
  OrderStatus,
  { label: string; tone: "accent" | "plain" | "positive" | "danger" }
> = {
  new: { label: "Baru", tone: "accent" },
  processing: { label: "Diproses", tone: "plain" },
  ready: { label: "Siap", tone: "positive" },
  served: { label: "Diantar", tone: "plain" },
  paid: { label: "Lunas", tone: "positive" },
  cancelled: { label: "Dibatalkan", tone: "danger" },
};

/** Alur papan kasir; served → paid lewat pembayaran kasir. */
export const ORDER_FLOW: OrderStatus[] = [
  "new",
  "processing",
  "ready",
  "served",
  "paid",
];

/* ---------- Formatting (id-ID) ---------- */

export const rp = (n: number) => "Rp " + Math.round(n).toLocaleString("id-ID");

export const rpShort = (n: number) =>
  n >= 1e6
    ? "Rp " +
      (n / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1 }) +
      " jt"
    : n >= 1e3
      ? "Rp " + Math.round(n / 1e3) + " rb"
      : rp(n);

export const hhmm = (d: string | number | Date) =>
  new Date(d).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });

export const tgl = (
  d: string | number | Date,
  opt: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    year: "numeric",
  },
) => new Date(d).toLocaleDateString("id-ID", opt);

export const tglPanjang = (d: string | number | Date) =>
  new Date(d).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

export const minsSince = (d: string | number | Date, now = Date.now()) =>
  Math.max(0, Math.floor((now - new Date(d).getTime()) / 60000));

export const ago = (d: string | number | Date, now = Date.now()) => {
  const m = minsSince(d, now);
  if (m < 1) return "baru saja";
  if (m < 60) return m + " mnt lalu";
  if (m < 1440) return Math.floor(m / 60) + " jam lalu";
  return Math.floor(m / 1440) + " hari lalu";
};

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

export const sameDay = (a: string | number | Date, b: string | number | Date) =>
  new Date(a).toDateString() === new Date(b).toDateString();
