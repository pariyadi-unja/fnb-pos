// Member & poin (Plan 5, skema PRD §6 tabel member): dikenali lewat nomor HP
// unik. Poin dihitung dari transaksi lunas (aturan owner, stub) minus penukaran
// yang tercatat. Stub frontend; diganti database + API saat fase backend.

import {
  loadStore,
  type OrderDto,
} from "@/features/kasir/data";
import { computeTotals, isPaid, type CafeSettingsDto } from "@/features/kasir/data";

export type MemberLevel = "Member";

export type MemberDto = {
  id: string;
  name: string;
  /** Nomor HP unik — kunci identitas member. */
  phone: string;
  level: MemberLevel;
  /** Poin awal (bonus pendaftaran/diatur owner); poin transaksi dihitung. */
  initialPoints: number;
  createdAt: string;
};

export type RedemptionDto = {
  id: string;
  memberPhone: string;
  /** Poin yang ditukar jadi potongan. */
  points: number;
  orderNumber: string | null;
  at: string;
};

export type MemberStore = {
  v: 1;
  members: MemberDto[];
  redemptions: RedemptionDto[];
};

const KEY = "fnbpos:members:v1";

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

function seedMembers(): MemberStore {
  const now = new Date().toISOString();
  return {
    v: 1,
    members: [
      {
        id: "m-1",
        name: "Dewi Lestari",
        phone: "081234567801",
        level: "Member",
        initialPoints: 20,
        createdAt: now,
      },
      {
        id: "m-2",
        name: "Farhan Pratama",
        phone: "081234567802",
        level: "Member",
        initialPoints: 8,
        createdAt: now,
      },
      {
        id: "m-3",
        name: "Sinta Maharani",
        phone: "081234567803",
        level: "Member",
        initialPoints: 0,
        createdAt: now,
      },
    ],
    redemptions: [],
  };
}

export function loadMembers(): MemberStore {
  const s = ls.get(KEY) as MemberStore | null;
  if (!s || s.v !== 1 || !Array.isArray(s.members)) {
    const fresh = seedMembers();
    ls.set(KEY, fresh);
    return fresh;
  }
  return s;
}

export function saveMembers(s: MemberStore) {
  ls.set(KEY, s);
}

export function resetMembers() {
  ls.set(KEY, seedMembers());
  return seedMembers();
}

/* ---------- Aturan poin (diatur owner di task berikutnya) ---------- */

/** 1 poin per Rp10.000. */
export const POINTS_PER_RP = 10000;
/** Nilai tukar: 1 poin = Rp500 potongan. */
export const POINT_VALUE = 500;

export const pointsFor = (total: number) =>
  Math.floor(total / POINTS_PER_RP);

/* ---------- Query ---------- */

export const findMemberByPhone = (s: MemberStore, phone: string) =>
  s.members.find((m) => m.phone === phone) ?? null;

/** Transaksi lunas atas nama member (dari pesanan di store). */
export function paidOrdersFor(orders: OrderDto[], phone: string): OrderDto[] {
  return orders
    .filter((o) => isPaid(o) && o.memberPhone === phone)
    .sort((a, b) => Date.parse(b.paidAt ?? b.createdAt) - Date.parse(a.paidAt ?? a.createdAt));
}

export const earnedPoints = (orders: OrderDto[], phone: string, settings: CafeSettingsDto) =>
  paidOrdersFor(orders, phone).reduce(
    (n, o) => n + pointsFor(computeTotals(o, settings).total),
    0,
  );

export const redeemedPoints = (s: MemberStore, phone: string) =>
  s.redemptions
    .filter((r) => r.memberPhone === phone)
    .reduce((n, r) => n + r.points, 0);

/** Saldo poin member = poin awal + poin transaksi − penukaran. */
export const pointsBalance = (s: MemberStore, orders: OrderDto[], phone: string, settings: CafeSettingsDto) => {
  const m = findMemberByPhone(s, phone);
  if (!m) return 0;
  return Math.max(0, m.initialPoints + earnedPoints(orders, phone, settings) - redeemedPoints(s, phone));
};

/** Daftar member + saldo poin, urut nama. */
export function memberRows(s: MemberStore, orders: OrderDto[], settings: CafeSettingsDto) {
  return s.members
    .map((m) => ({
      member: m,
      points: pointsBalance(s, orders, m.phone, settings),
      visits: paidOrdersFor(orders, m.phone).length,
    }))
    .sort((a, b) => a.member.name.localeCompare(b.member.name, "id"));
}

/* ---------- Aksi ---------- */

let counter = 0;
const memberId = () =>
  `m-${Date.now().toString(36)}-${(++counter).toString(36)}`;

/** Daftarkan member baru (dari halaman kasir atau self-order). */
export function registerMember(
  s: MemberStore,
  name: string,
  phone: string,
): { ok: true; store: MemberStore; member: MemberDto } | { ok: false; reason: "duplicate" } {
  const p = phone.replace(/[^\d]/g, "");
  if (findMemberByPhone(s, p)) return { ok: false, reason: "duplicate" };
  const member: MemberDto = {
    id: memberId(),
    name: name.trim(),
    phone: p,
    level: "Member",
    initialPoints: 0,
    createdAt: new Date().toISOString(),
  };
  const store: MemberStore = { ...s, members: [...s.members, member] };
  saveMembers(store);
  return { ok: true, store, member };
}

/** Catat penukaran poin jadi potongan (dipakai alur bayar menyusul). */
export function redeemPoints(
  s: MemberStore,
  phone: string,
  points: number,
  orderNumber: string | null,
): MemberStore {
  const r: RedemptionDto = {
    id: `r-${Date.now().toString(36)}-${(++counter).toString(36)}`,
    memberPhone: phone,
    points,
    orderNumber,
    at: new Date().toISOString(),
  };
  const store: MemberStore = { ...s, redemptions: [...s.redemptions, r] };
  saveMembers(store);
  return store;
}
