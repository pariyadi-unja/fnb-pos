import {
  boolean,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

// Skema FnB POS mengikuti PRD §6. Uang disimpan integer rupiah (IDR tanpa
// sen) agar perhitungan JS/SQL tidak melibatkan pecahan float.

/* ---------- Enum ---------- */

export const userRole = pgEnum("user_role", ["owner", "cashier"]);
export const orderSource = pgEnum("order_source", ["cashier", "guest_qr"]);
export const orderType = pgEnum("order_type", ["dine_in", "takeaway"]);
export const orderStatus = pgEnum("order_status", [
  "new",
  "processing",
  "ready",
  "served",
  "paid",
  "cancelled",
]);
export const payMethod = pgEnum("pay_method", ["cash", "qris"]);
export const promoKind = pgEnum("promo_kind", ["percent", "fixed"]);

/* ---------- Outlet ---------- */

export const outlets = pgTable("outlets", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  address: text("address").notNull().default(""),
  phone: text("phone").notNull().default(""),
  taxPercent: integer("tax_percent").notNull().default(0),
  serviceChargePercent: integer("service_charge_percent").notNull().default(0),
  taxInclusive: boolean("tax_inclusive").notNull().default(false),
  /** Lebar kertas struk termal kasir: 58 atau 80 mm. */
  receiptPaperMm: integer("receipt_paper_mm").notNull().default(80),
  receiptFooter: text("receipt_footer").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/* ---------- Pengguna & sesi (dikelola Better Auth) ---------- */

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  outletId: uuid("outlet_id").references(() => outlets.id),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  role: userRole("role").notNull().default("cashier"),
  /** Akun dinonaktifkan tidak bisa login; pesanan lama tetap tercatat. */
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const accounts = pgTable("accounts", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", {
    withTimezone: true,
  }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
    withTimezone: true,
  }),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/* ---------- Kategori & menu ---------- */

export const categories = pgTable("categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  outletId: uuid("outlet_id")
    .notNull()
    .references(() => outlets.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
});

export const products = pgTable("products", {
  id: uuid("id").primaryKey().defaultRandom(),
  outletId: uuid("outlet_id")
    .notNull()
    .references(() => outlets.id, { onDelete: "cascade" }),
  categoryId: uuid("category_id")
    .notNull()
    .references(() => categories.id, { onDelete: "restrict" }),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  price: integer("price").notNull(),
  /** Harga khusus member; null = pakai harga normal. */
  memberPrice: integer("member_price"),
  imageUrl: text("image_url").notNull().default(""),
  stockQty: integer("stock_qty").notNull().default(0),
  trackStock: boolean("track_stock").notNull().default(false),
  isAvailable: boolean("is_available").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/* ---------- Meja & QR ---------- */

export const diningTables = pgTable(
  "dining_tables",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    outletId: uuid("outlet_id")
      .notNull()
      .references(() => outlets.id, { onDelete: "cascade" }),
    tableNumber: text("table_number").notNull(),
    area: text("area").notNull().default("Dalam"),
    /** Token unik yang menempel di QR meja → /t/<qrToken>. */
    qrToken: text("qr_token").notNull(),
    selfOrderActive: boolean("self_order_active").notNull().default(true),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [unique("dining_tables_qr_token_key").on(t.qrToken)],
);

/* ---------- Shift ---------- */

export const shifts = pgTable("shifts", {
  id: uuid("id").primaryKey().defaultRandom(),
  outletId: uuid("outlet_id")
    .notNull()
    .references(() => outlets.id, { onDelete: "cascade" }),
  cashierId: text("cashier_id")
    .notNull()
    .references(() => users.id),
  openedAt: timestamp("opened_at", { withTimezone: true }).notNull().defaultNow(),
  closedAt: timestamp("closed_at", { withTimezone: true }),
  openingCash: integer("opening_cash").notNull().default(0),
  closingCash: integer("closing_cash"),
  status: text("status").notNull().default("open"), // open | closed
});

/* ---------- Promo ---------- */

export const promos = pgTable(
  "promos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    outletId: uuid("outlet_id")
      .notNull()
      .references(() => outlets.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    kind: promoKind("kind").notNull(),
    value: integer("value").notNull(),
    minSpend: integer("min_spend").notNull().default(0),
    membersOnly: boolean("members_only").notNull().default(false),
    /** Hari aktif 0=Minggu … 6=Sabtu. */
    days: integer("days").array().notNull().default([]),
    start: text("start").notNull().default("00:00"),
    end: text("end").notNull().default("23:59"),
    code: text("code"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [unique("promos_code_key").on(t.outletId, t.code)],
);

/* ---------- Pesanan ---------- */

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    outletId: uuid("outlet_id")
      .notNull()
      .references(() => outlets.id, { onDelete: "cascade" }),
    shiftId: uuid("shift_id").references(() => shifts.id),
    tableId: uuid("table_id").references(() => diningTables.id),
    cashierId: text("cashier_id").references(() => users.id),
    /** Unik per outlet: A-108, dst. Dibuat di server dalam transaksi. */
    orderNumber: text("order_number").notNull(),
    source: orderSource("source").notNull(),
    orderType: orderType("order_type").notNull(),
    status: orderStatus("status").notNull().default("new"),
    subtotal: integer("subtotal").notNull().default(0),
    discount: integer("discount").notNull().default(0),
    /** Sumber potongan: promo | points | manual (satu saja per pesanan). */
    discountSource: text("discount_source"),
    promoId: uuid("promo_id").references(() => promos.id),
    pointsRedeemed: integer("points_redeemed").notNull().default(0),
    tax: integer("tax").notNull().default(0),
    serviceCharge: integer("service_charge").notNull().default(0),
    total: integer("total").notNull().default(0),
    customerName: text("customer_name"),
    memberPhone: text("member_phone"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    servedAt: timestamp("served_at", { withTimezone: true }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    /** Nomor struk unik per outlet per hari: R-YYYYMMDD-001. */
    receiptNumber: text("receipt_number"),
    receiptPrintedAt: timestamp("receipt_printed_at", {
      withTimezone: true,
    }),
    printCount: integer("print_count").notNull().default(0),
    cancelReason: text("cancel_reason"),
  },
  (t) => [
    unique("orders_order_number_key").on(t.outletId, t.orderNumber),
    unique("orders_receipt_number_key").on(t.outletId, t.receiptNumber),
  ],
);

export const orderItems = pgTable("order_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  productId: uuid("product_id")
    .notNull()
    .references(() => products.id),
  productName: text("product_name").notNull(),
  price: integer("price").notNull(),
  quantity: integer("quantity").notNull(),
  subtotal: integer("subtotal").notNull(),
  notes: text("notes").notNull().default(""),
});

export const payments = pgTable("payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  method: payMethod("method").notNull(),
  amount: integer("amount").notNull(),
  changeAmount: integer("change_amount").notNull().default(0),
  status: text("status").notNull().default("paid"), // paid | pending
  reference: text("reference"),
  paidAt: timestamp("paid_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ---------- Verifikasi (Better Auth, mis. reset password) ---------- */

export const verifications = pgTable("verifications", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const promoUsages = pgTable("promo_usages", {
  id: uuid("id").primaryKey().defaultRandom(),
  promoId: uuid("promo_id")
    .notNull()
    .references(() => promos.id),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  discount: integer("discount").notNull(),
  at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
});

/* ---------- Stok sederhana ---------- */

export const stockMovements = pgTable("stock_movements", {
  id: uuid("id").primaryKey().defaultRandom(),
  productId: uuid("product_id")
    .notNull()
    .references(() => products.id),
  orderId: uuid("order_id").references(() => orders.id, {
    onDelete: "set null",
  }),
  type: text("type").notNull(), // sale | adjustment | restock
  quantity: integer("quantity").notNull(),
  note: text("note").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/* ---------- Member & poin ---------- */

export const members = pgTable(
  "members",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    outletId: uuid("outlet_id")
      .notNull()
      .references(() => outlets.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    /** Nomor HP unik — kunci identitas member. */
    phone: text("phone").notNull(),
    level: text("level").notNull().default("Member"),
    /** Poin awal; poin transaksi dihitung dari riwayat pembayaran. */
    initialPoints: integer("initial_points").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [unique("members_phone_key").on(t.outletId, t.phone)],
);

export const pointRedemptions = pgTable("point_redemptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  outletId: uuid("outlet_id")
    .notNull()
    .references(() => outlets.id, { onDelete: "cascade" }),
  memberId: uuid("member_id")
    .notNull()
    .references(() => members.id, { onDelete: "cascade" }),
  points: integer("points").notNull(),
  orderId: uuid("order_id").references(() => orders.id, {
    onDelete: "set null",
  }),
  at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
});
