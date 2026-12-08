"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Session } from "@/lib/session";

// Sesi dari server (Better Auth) dioper ke komponen klien lewat context —
// klien tidak lagi membaca localStorage.

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({
  session,
  children,
}: {
  session: Session;
  children: ReactNode;
}) {
  return (
    <SessionContext.Provider value={session}>
      {children}
    </SessionContext.Provider>
  );
}

/** Sesi pengguna yang sedang masuk (dari server). */
export function useSessionUser(): Session {
  const s = useContext(SessionContext);
  if (!s) throw new Error("useSessionUser di luar SessionProvider");
  return s;
}
