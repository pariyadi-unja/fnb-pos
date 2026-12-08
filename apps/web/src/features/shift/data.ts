// Data tiruan shift kasir (stub fase frontend), mengikuti skema PRD §6 tabel
// shifts: kas awal, kas akhir, waktu buka, waktu tutup, status.
// Disimpan di localStorage sendiri; diganti API Go nanti.

export type ShiftDto = {
  id: string;
  openedAt: string;
  closedAt: string | null;
  openingCash: number;
  closingCash: number | null;
  status: "open" | "closed";
};

export type ShiftStore = { v: 1; shifts: ShiftDto[]; seq: number };

const KEY = "fnbpos:shifts:v1";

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
  del(k: string) {
    try {
      localStorage.removeItem(k);
    } catch {
      /* abaikan */
    }
  },
};

function seedShifts(): ShiftDto[] {
  const hoursAgo = (h: number) =>
    new Date(Date.now() - h * 3600e3).toISOString();
  return [
    {
      id: "S-002",
      openedAt: hoursAgo(30),
      closedAt: hoursAgo(22),
      openingCash: 500000,
      closingCash: 1427500,
      status: "closed",
    },
    {
      id: "S-001",
      openedAt: hoursAgo(54),
      closedAt: hoursAgo(46),
      openingCash: 500000,
      closingCash: 1186000,
      status: "closed",
    },
  ];
}

export function loadShifts(): ShiftStore {
  const s = ls.get(KEY) as ShiftStore | null;
  if (!s || s.v !== 1) {
    const fresh: ShiftStore = { v: 1, shifts: seedShifts(), seq: 2 };
    ls.set(KEY, fresh);
    return fresh;
  }
  return s;
}

export function saveShifts(s: ShiftStore) {
  ls.set(KEY, s);
}

export function resetShiftStore() {
  ls.del(KEY);
  return loadShifts();
}

export const activeShift = (shifts: ShiftDto[]) =>
  shifts.find((s) => s.status === "open") ?? null;

/** Buka shift baru (satu shift aktif pada satu waktu). */
export function openShift(openingCash: number, seq: number): {
  shift: ShiftDto;
  store: ShiftStore;
} {
  const id = "S-" + String(seq + 1).padStart(3, "0");
  const shift: ShiftDto = {
    id,
    openedAt: new Date().toISOString(),
    closedAt: null,
    openingCash,
    closingCash: null,
    status: "open",
  };
  return { shift, store: { v: 1, seq: seq + 1, shifts: [shift, ...loadShifts().shifts] } };
}

/** Tutup shift aktif dengan kas akhir yang dihitung kasir. */
export function closeShift(
  shift: ShiftDto,
  closingCash: number,
): ShiftDto {
  return {
    ...shift,
    status: "closed",
    closedAt: new Date().toISOString(),
    closingCash,
  };
}
