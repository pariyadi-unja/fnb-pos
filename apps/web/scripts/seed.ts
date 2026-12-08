// Seed data awal (idempotent): outlet, kategori, 16 menu, 12 meja dengan
// token QR server, dan akun owner pertama (password dari SEED_OWNER_PASSWORD
// atau acak — dicetak sekali ke terminal).
// Jalankan: npx tsx scripts/seed.ts  (dari apps/web)

import "./env"; // WAJIB paling awal: muat .env.local sebelum import db

import { randomBytes } from "node:crypto";
import postgres from "postgres";
import { eq } from "drizzle-orm";
import { db } from "../src/db";
import {
  categories,
  diningTables,
  outlets,
  products,
  users,
} from "../src/db/schema";
import { auth } from "../src/lib/auth";

const OWNER_EMAIL = "owner@kedaisenja.id";
const OWNER_PASSWORD =
  process.env.SEED_OWNER_PASSWORD ?? `fnb-${randomBytes(4).toString("hex")}`;

const MENU_RAW: [
  string, // categoryId: makanan|minuman|lainnya
  string,
  string,
  number,
  string,
  boolean,
  number,
][] = [
  ["makanan", "Nasi Goreng Kampung", "Nasi goreng bumbu kampung dengan telur mata sapi.", 32000, "🍳", true, 40],
  ["makanan", "Ayam Geprek Sambal Matah", "Ayam crispy geprek dengan sambal matah segar.", 35000, "🍗", true, 25],
  ["makanan", "Mie Goreng Jawa", "Mie goreng manis gurih khas Jawa.", 30000, "🍜", true, 30],
  ["makanan", "Rice Bowl Chicken Teriyaki", "Nasi dengan ayam saus teriyaki dan sayuran.", 36000, "🍱", true, 20],
  ["makanan", "Nasi Ayam Bakar Madu", "Ayam bakar bumbu madu, nasi, dan lalapan.", 38000, "🍖", false, 0],
  ["minuman", "Kopi Susu Gula Aren", "Espresso, susu segar, dan gula aren asli.", 22000, "☕", true, 100],
  ["minuman", "Es Americano", "Espresso dan air, disajikan dingin.", 20000, "🧊", true, 80],
  ["minuman", "Matcha Latte", "Matcha premium dengan susu.", 28000, "🍵", true, 60],
  ["minuman", "Es Teh Manis", "Teh tubruk dingin dengan gula.", 10000, "🥤", true, 120],
  ["minuman", "Lemon Tea", "Teh hitam dengan perasan lemon.", 15000, "🍋", true, 90],
  ["minuman", "Jus Alpukat", "Alpukat kocor dengan susu cokelat.", 25000, "🥑", false, 0],
  ["lainnya", "Kentang Goreng", "Kentang goreng renyah dengan saus sambal & mayones.", 20000, "🍟", true, 35],
  ["lainnya", "Pisang Goreng Keju", "Pisang goreng crispy dengan keju dan susu.", 18000, "🍌", true, 25],
  ["lainnya", "Roti Bakar Cokelat Keju", "Roti bakar isi cokelat dan keju parut.", 22000, "🍞", true, 15],
  ["lainnya", "Croissant Butter", "Croissant renyah butter premium.", 24000, "🥐", true, 12],
  ["lainnya", "Air Mineral", "Air mineral botol 600 ml.", 8000, "💧", true, 150],
];

async function main() {
  // Outlet
  let [outlet] = await db.select().from(outlets).limit(1);
  if (!outlet) {
    [outlet] = await db
      .insert(outlets)
      .values({
        name: "Kedai Senja",
        address: "Jl. Kaliurang Km 5, Yogyakarta",
        phone: "0812-2700-1234",
        taxPercent: 10,
        serviceChargePercent: 0,
        receiptPaperMm: 80,
        receiptFooter: "Terima kasih, sampai jumpa lagi!",
      })
      .returning();
    console.log(`✓ Outlet dibuat: ${outlet.name}`);
  } else {
    console.log(`= Outlet sudah ada: ${outlet.name}`);
  }

  // Owner pertama
  const [owner] = await db
    .select()
    .from(users)
    .where(eq(users.email, OWNER_EMAIL))
    .limit(1);
  if (!owner) {
    const ctx = await auth.$context;
    const passwordHash = await ctx.password.hash(OWNER_PASSWORD);
    const ownerId = `usr-${randomBytes(12).toString("hex")}`;
    await db.insert(users).values({
      id: ownerId,
      name: "Iul Rahman",
      email: OWNER_EMAIL,
      role: "owner",
      isActive: true,
      outletId: outlet.id,
    });
    await db.$client.unsafe(
      `INSERT INTO accounts (id, user_id, account_id, provider_id, password, created_at, updated_at)
       VALUES ($1, $2, $2, 'credential', $3, now(), now())`,
      [`acc-${randomBytes(8).toString("hex")}`, ownerId, passwordHash],
    );
    console.log(`✓ Owner dibuat: ${OWNER_EMAIL}`);
    console.log(`  Password : ${OWNER_PASSWORD}`);
    console.log("  → Simpan ke password manager; tidak dicetak lagi.");
  } else {
    console.log(`= Owner sudah ada: ${OWNER_EMAIL}`);
    // Bila owner ada tapi belum punya baris account (seed terputus), buatkan.
    const acc = await db.$client`SELECT 1 FROM accounts WHERE user_id = ${owner.id} AND provider_id = 'credential' LIMIT 1`;
    if (acc.length === 0) {
      const ctx = await auth.$context;
      const passwordHash = await ctx.password.hash(OWNER_PASSWORD);
      await db.$client.unsafe(
        `INSERT INTO accounts (id, user_id, account_id, provider_id, password, created_at, updated_at)
         VALUES ($1, $2, $2, 'credential', $3, now(), now())`,
        [`acc-${randomBytes(8).toString("hex")}`, owner.id, passwordHash],
      );
      console.log(`✓ Password owner dibuat: ${OWNER_PASSWORD}`);
      console.log("  → Simpan ke password manager; tidak dicetak lagi.");
    }
  }

  // Kategori
  const existingCats = await db.select().from(categories);
  if (!existingCats.length) {
    await db.insert(categories).values(
      ["Makanan", "Minuman", "Lainnya"].map((name, i) => ({
        outletId: outlet.id,
        name,
        sortOrder: i + 1,
      })),
    );
    console.log("✓ 3 kategori dibuat");
  } else {
    console.log(`= Kategori sudah ada (${existingCats.length})`);
  }
  const cats = await db.select().from(categories);
  const catId = (key: string) =>
    cats.find((c) => c.name.toLowerCase() === key)!.id;

  // Menu
  const existingProducts = await db.select().from(products);
  if (!existingProducts.length) {
    await db.insert(products).values(
      MENU_RAW.map(([cat, name, description, price, emoji, avail, qty], i) => ({
        outletId: outlet.id,
        categoryId: catId(cat),
        name,
        description,
        price,
        imageUrl: emoji,
        isAvailable: avail,
        stockQty: qty,
        trackStock: true,
        sortOrder: i + 1,
      })),
    );
    console.log(`✓ ${MENU_RAW.length} menu dibuat`);
  } else {
    console.log(`= Menu sudah ada (${existingProducts.length})`);
  }

  // Meja + QR
  const existingTables = await db.select().from(diningTables);
  if (!existingTables.length) {
    await db.insert(diningTables).values(
      Array.from({ length: 12 }, (_, i) => {
        const n = String(i + 1).padStart(2, "0");
        return {
          outletId: outlet.id,
          tableNumber: n,
          area: i < 8 ? "Dalam" : "Teras",
          qrToken: `tb-${n}-${randomBytes(6).toString("hex")}`,
          isActive: i !== 11,
        };
      }),
    );
    console.log("✓ 12 meja + token QR dibuat");
  } else {
    console.log(`= Meja sudah ada (${existingTables.length})`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
