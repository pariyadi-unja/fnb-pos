// Data tiruan kelola menu, kategori, meja & QR (Plan 2, skema PRD §6:
// categories, products, dining_tables). Stub frontend — CRUD dari database
// server menyusul di fase berikutnya.

export type CategoryDto = {
  id: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
};

export type MenuDto = {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string; // emoji pada data contoh; URL foto nanti
  stockQty: number;
  trackStock: boolean;
  isAvailable: boolean;
};

export type TableDto = {
  id: string;
  tableNumber: string;
  area: "Dalam" | "Teras";
  qrToken: string;
  isActive: boolean;
  createdAt: string;
};

export const CATEGORIES: CategoryDto[] = [
  { id: "c1", name: "Makanan", sortOrder: 1, isActive: true },
  { id: "c2", name: "Minuman", sortOrder: 2, isActive: true },
  { id: "c3", name: "Lainnya", sortOrder: 3, isActive: true },
];

export const MENUS: MenuDto[] = [
  ["m1", "c1", "Nasi Goreng Kampung", "Nasi goreng bumbu kampung dengan telur mata sapi.", 32000, "🍳", true, 40],
  ["m2", "c1", "Ayam Geprek Sambal Matah", "Ayam crispy geprek dengan sambal matah segar.", 35000, "🍗", true, 25],
  ["m3", "c1", "Mie Goreng Jawa", "Mie goreng manis gurih khas Jawa.", 30000, "🍜", true, 30],
  ["m4", "c1", "Rice Bowl Chicken Teriyaki", "Nasi dengan ayam saus teriyaki dan sayuran.", 36000, "🍱", true, 20],
  ["m5", "c1", "Nasi Ayam Bakar Madu", "Ayam bakar bumbu madu, nasi, dan lalapan.", 38000, "🍖", false, 0],
  ["d1", "c2", "Kopi Susu Gula Aren", "Espresso, susu segar, dan gula aren asli.", 22000, "☕", true, 100],
  ["d2", "c2", "Es Americano", "Espresso dan air, disajikan dingin.", 20000, "🧊", true, 80],
  ["d3", "c2", "Matcha Latte", "Matcha premium dengan susu.", 28000, "🍵", true, 60],
  ["d4", "c2", "Es Teh Manis", "Teh tubruk dingin dengan gula.", 10000, "🥤", true, 120],
  ["d5", "c2", "Lemon Tea", "Teh hitam dengan perasan lemon.", 15000, "🍋", true, 90],
  ["d6", "c2", "Jus Alpukat", "Alpukat kocor dengan susu cokelat.", 25000, "🥑", false, 0],
  ["s1", "c3", "Kentang Goreng", "Kentang goreng renyah dengan saus sambal & mayones.", 20000, "🍟", true, 35],
  ["s2", "c3", "Pisang Goreng Keju", "Pisang goreng crispy dengan keju dan susu.", 18000, "🍌", true, 25],
  ["s3", "c3", "Roti Bakar Cokelat Keju", "Roti bakar isi cokelat dan keju parut.", 22000, "🍞", true, 15],
  ["s4", "c3", "Croissant Butter", "Croissant renyah butter premium.", 24000, "🥐", true, 12],
  ["s5", "c3", "Air Mineral", "Air mineral botol 600 ml.", 8000, "💧", true, 150],
].map(([id, categoryId, name, description, price, imageUrl, isAvailable, stockQty]) => ({
  id: id as string,
  categoryId: categoryId as string,
  name: name as string,
  description: description as string,
  price: price as number,
  imageUrl: imageUrl as string,
  isAvailable: isAvailable as boolean,
  stockQty: stockQty as number,
  trackStock: true,
}));

/** Token QR meja contoh: menyerupai acak namun deterministik (stub; server yang membuat token asli). */
const qrToken = (n: string, i: number) =>
  `tb-${n}-${((i + 7) * 48271) % 99991}${((i + 3) * 7919) % 8999}`;

export const TABLES: TableDto[] = Array.from({ length: 12 }, (_, i) => {
  const n = String(i + 1).padStart(2, "0");
  return {
    id: `t${i + 1}`,
    tableNumber: n,
    area: i < 8 ? "Dalam" : "Teras",
    qrToken: qrToken(n, i),
    isActive: i !== 11,
    createdAt: new Date(Date.now() - (40 - i) * 86400e3).toISOString(),
  };
});
