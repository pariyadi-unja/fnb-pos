import { NextResponse } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { auth } from "@/lib/auth";
import { rawSession } from "@/lib/auth-server";
import { randomBytes } from "node:crypto";

/** Guard: hanya owner yang boleh mengelola akun. */
async function requireOwnerApi() {
  const s = await rawSession();
  if (!s) return { error: NextResponse.json({ message: "Belum masuk." }, { status: 401 }) };
  if (s.user.role !== "owner")
    return { error: NextResponse.json({ message: "Khusus Pemilik." }, { status: 403 }) };
  return { user: s.user };
}

/** Daftar akun kasir (tanpa owner) di outlet owner. */
export async function GET() {
  const guard = await requireOwnerApi();
  if (guard.error) return guard.error;
  const list = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      isActive: users.isActive,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(and(eq(users.role, "cashier"), ne(users.id, guard.user!.id)));
  return NextResponse.json({ users: list });
}

/** Buat akun kasir baru (nama + email + password). */
export async function POST(req: Request) {
  const guard = await requireOwnerApi();
  if (guard.error) return guard.error;
  const body = (await req.json().catch(() => null)) as {
    name?: string;
    email?: string;
    password?: string;
  } | null;
  const name = body?.name?.trim() ?? "";
  const email = body?.email?.trim().toLowerCase() ?? "";
  const password = body?.password ?? "";
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return NextResponse.json({ message: "Nama dan email wajib benar." }, { status: 400 });
  if (password.length < 8)
    return NextResponse.json({ message: "Password minimal 8 karakter." }, { status: 400 });

  const [dup] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  if (dup)
    return NextResponse.json({ message: "Email sudah terdaftar." }, { status: 409 });

  const id = `usr-${randomBytes(12).toString("hex")}`;
  const ctx = await auth.$context;
  const hash = await ctx.password.hash(password);
  await db.insert(users).values({
    id,
    name,
    email,
    role: "cashier",
    isActive: true,
    outletId: guard.user!.outletId,
  });
  await db.$client.unsafe(
    `INSERT INTO accounts (id, user_id, account_id, provider_id, password, created_at, updated_at)
     VALUES ($1, $2, $2, 'credential', $3, now(), now())`,
    [`acc-${randomBytes(8).toString("hex")}`, id, hash],
  );
  return NextResponse.json({
    user: { id, name, email, isActive: true },
  });
}
