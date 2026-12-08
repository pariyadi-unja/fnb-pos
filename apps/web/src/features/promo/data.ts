// Promo sederhana (Plan 5, skema PRD §6): dibuat owner, dipakai pesanan.
// Stub frontend dengan data contoh + pemakaian tiruan; database & API menyusul.

export type PromoKind = "percent" | "fixed";

export type PromoDto = {
  id: string;
  name: string;
  kind: PromoKind;
  /** Persen (kind percent) atau nominal Rp (kind fixed). */
  value: number;
  /** Minimal belanja (Rp) agar promo berlaku. */
  minSpend: number;
  /** Khusus member? */
  membersOnly: boolean;
  /** Hari aktif (0=Minggu … 6=Sabtu). */
  days: number[];
  /** Rentang jam "HH:MM". */
  start: string;
  end: string;
  /** Kode promo opsional yang diisi kasir. */
  code: string | null;
  isActive: boolean;
  createdAt: string;
};

export type PromoUsageDto = {
  id: string;
  promoId: string;
  orderNumber: string;
  /** Potongan yang benar-benar diberikan. */
  discount: number;
  at: string;
  memberPhone: string | null;
};

export type PromoStore = { v: 1; promos: PromoDto[]; usages: PromoUsageDto[] };

const KEY = "fnbpos:promos:v1";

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
      /* abaikan */
    }
  },
};

function seedPromos(): PromoStore {
  const daysAgo = (d: number, h: number) =>
    new Date(Date.now() - d * 86400e3 - h * 3600e3).toISOString();
  return {
    v: 1,
    promos: [
      {
        id: "p-1",
        name: "Promo Jam Sepi Senin–Kamis",
        kind: "percent",
        value: 15,
        minSpend: 30000,
        membersOnly: false,
        days: [1, 2, 3, 4],
        start: "14:00",
        end: "17:00",
        code: null,
        isActive: true,
        createdAt: daysAgo(20, 0),
      },
      {
        id: "p-2",
        name: "Kode MEMBER10",
        kind: "percent",
        value: 10,
        minSpend: 0,
        membersOnly: true,
        days: [0, 1, 2, 3, 4, 5, 6],
        start: "00:00",
        end: "23:59",
        code: "MEMBER10",
        isActive: true,
        createdAt: daysAgo(10, 0),
      },
    ],
    usages: [
      { id: "pu-1", promoId: "p-1", orderNumber: "A-088", discount: 10800, at: daysAgo(4, 3), memberPhone: null },
      { id: "pu-2", promoId: "p-1", orderNumber: "A-091", discount: 7200, at: daysAgo(3, 2), memberPhone: "081234567801" },
      { id: "pu-3", promoId: "p-2", orderNumber: "A-096", discount: 3500, at: daysAgo(2, 5), memberPhone: "081234567802" },
      { id: "pu-4", promoId: "p-1", orderNumber: "A-098", discount: 9300, at: daysAgo(1, 4), memberPhone: null },
      { id: "pu-5", promoId: "p-2", orderNumber: "A-101", discount: 2400, at: daysAgo(0, 2), memberPhone: "081234567801" },
    ],
  };
}

export function loadPromos(): PromoStore {
  const s = ls.get(KEY) as PromoStore | null;
  if (!s || s.v !== 1 || !Array.isArray(s.promos)) {
    const fresh = seedPromos();
    ls.set(KEY, fresh);
    return fresh;
  }
  return s;
}

export function savePromos(s: PromoStore) {
  ls.set(KEY, s);
}

/* ---------- Ringkasan untuk laporan ---------- */

export type PromoSummary = {
  /** Promo terpakai pada rentang (id → jumlah pemakaian). */
  used: { promo: PromoDto; count: number; totalDiscount: number }[];
  /** Total potongan semua promo pada rentang. */
  totalDiscount: number;
  /** Jumlah pemakaian pada rentang. */
  count: number;
};

/** Ringkasan pemakaian promo pada [start, end]. */
export function promoSummary(
  store: PromoStore,
  start: number,
  end: number,
): PromoSummary {
  const usages = store.usages.filter((u) => {
    const at = Date.parse(u.at);
    return at >= start && at <= end;
  });
  const byPromo = new Map<string, { count: number; totalDiscount: number }>();
  for (const u of usages) {
    const cur = byPromo.get(u.promoId) ?? { count: 0, totalDiscount: 0 };
    cur.count++;
    cur.totalDiscount += u.discount;
    byPromo.set(u.promoId, cur);
  }
  const used = [...byPromo.entries()]
    .map(([promoId, v]) => ({
      promo:
        store.promos.find((p) => p.id === promoId) ??
        ({
          id: promoId,
          name: "Promo dihapus",
          kind: "fixed",
          value: 0,
          minSpend: 0,
          membersOnly: false,
          days: [],
          start: "",
          end: "",
          code: null,
          isActive: false,
          createdAt: "",
        } as PromoDto),
      count: v.count,
      totalDiscount: v.totalDiscount,
    }))
    .sort((a, b) => b.count - a.count);
  return {
    used,
    totalDiscount: usages.reduce((n, u) => n + u.discount, 0),
    count: usages.length,
  };
}

export const promoLabel = (p: PromoDto) =>
  `${p.name}${p.code ? ` (${p.code})` : ""}`;
