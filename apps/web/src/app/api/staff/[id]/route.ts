import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { auth } from "@/lib/auth";
import { rawSession } from "@/lib/auth-server";
import { randomBytes } from "node:crypto";

/** Guard: hanya owner yang boleh mengelola akun. */
async function requireOwnerApi() {
  const s = await rawSession();
  if (!s)
    return { error: NextResponse.json({ message: "Belum masuk." }, { status: 401 }) };
  if (s.user.role !== "owner")
    return { error: NextResponse.json({ message: "Khusus Pemilik." }, { status: 403 }) };
  return { user: s.user };
}

type Body = { password?: string; isActive?: boolean };

/** Patch akun kasir: ganti password dan/atau aktif/nonaktif. */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const guard = await requireOwnerApi();
  if (guard.error) return guard.error;
  const { id } = await params;
  const body = (await req.json().catch(() => null)) as Body | null;

  const [target] = await db
    .select()
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  if (!target || target.role !== "cashier")
    return NextResponse.json({ message: "Akun kasir tidak ditemukan." }, { status: 404 });

  const patch: Partial<typeof users.$inferInsert> = { updatedAt: new Date() };
  if (typeof body?.isActive === "boolean") patch.isActive = body.isActive;

  if (Object.keys(patch).length) {
    await db.update(users).set(patch).where(eq(users.id, id));
  }

  // Menonaktifkan akun: cabut semua sesinya sekarang.
  if (body?.isActive === false) {
    await db.delete(sessions).where(eq(sessions.userId, id));
  }

  // Ganti password: tulis ulang baris account credential + cabut sesi.
  if (body?.password) {
    if (body.password.length < 8)
      return NextResponse.json({ message: "Password minimal 8 karakter." }, { status: 400 });
    const ctx = await auth.$context;
    const hash = await ctx.password.hash(body.password);
    await db.$client.unsafe(
      `UPDATE accounts SET password = $1, updated_at = now() WHERE user_id = $2 AND provider_id = 'credential'`,
      [hash, id],
    );
    await db.delete(sessions).where(eq(sessions.userId, id));
  }

  return NextResponse.json({
    user: {
      id: target.id,
      name: target.name,
      email: target.email,
      isActive: patch.isActive ?? target.isActive,
    },
  });
}
