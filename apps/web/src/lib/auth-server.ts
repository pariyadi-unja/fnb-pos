import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import type { Session, StaffRole } from "@/lib/session";

/** Sesi di server untuk komponen server & guard halaman. */
export async function serverSession(): Promise<Session | null> {
  const s = await auth.api.getSession({ headers: await headers() });
  if (!s || !s.user.isActive) return null;
  return {
    role: s.user.role as StaffRole,
    name: s.user.name,
    email: s.user.email,
  };
}

export async function requireSession(): Promise<Session> {
  const s = await serverSession();
  if (!s) redirect("/login");
  return s;
}

export async function requireOwner(): Promise<Session> {
  const s = await requireSession();
  if (s.role !== "owner") redirect("/kasir");
  return s;
}

/** Sesi mentah (dengan id) untuk pemanggilan API server-side. */
export async function rawSession() {
  return auth.api.getSession({ headers: await headers() });
}
