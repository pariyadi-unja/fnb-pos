import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { outlets } from "@/db/schema";
import { rawSession } from "@/lib/auth-server";
import { HttpError } from "./orders";

export type ApiUser = {
  id: string;
  role: "owner" | "cashier";
  outletId: string | null;
};

/** Sesi wajib untuk semua endpoint operasional. */
export async function requireUser(): Promise<ApiUser> {
  const s = await rawSession();
  if (!s) throw new HttpError(401, "Belum masuk.");
  if (!s.user.isActive) throw new HttpError(403, "Akun dinonaktifkan.");
  return {
    id: s.user.id,
    role: s.user.role as "owner" | "cashier",
    outletId: s.user.outletId ?? null,
  };
}

/** Endpoint khusus owner. */
export async function requireOwner(): Promise<ApiUser> {
  const u = await requireUser();
  if (u.role !== "owner") throw new HttpError(403, "Khusus Pemilik.");
  return u;
}

/** OutletId pengguna; fallback outlet pertama (satu-outlet). */
export async function outletIdOf(u: ApiUser): Promise<string> {
  if (u.outletId) return u.outletId;
  const [o] = await db.select({ id: outlets.id }).from(outlets).limit(1);
  if (!o) throw new HttpError(500, "Outlet belum di-seed.");
  return o.id;
}

/** Ubah error service menjadi respons JSON rapi. */
export function jsonError(e: unknown) {
  if (e instanceof HttpError)
    return NextResponse.json({ message: e.message }, { status: e.status });
  console.error("[api]", e);
  return NextResponse.json(
    { message: "Terjadi kesalahan. Coba lagi." },
    { status: 500 },
  );
}

export { eq, db, outlets };
