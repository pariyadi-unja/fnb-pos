// Aturan poin (Plan 5) — diatur owner; stub konstanta untuk sekarang.

/** 1 poin per Rp10.000 belanja lunas. */
export const POINTS_PER_RP = 10000;

/** Nilai tukar: 1 poin = Rp500 potongan. */
export const POINT_VALUE = 500;

export const pointsFor = (total: number) => Math.floor(total / POINTS_PER_RP);
