import type { ReactNode } from "react";
import { ToastProvider } from "@/components/fnb/dialog";
import { PrintProvider } from "@/components/fnb/receipt";
import { SessionProvider } from "@/components/fnb/session-context";
import { StafRail } from "@/components/fnb/shell";
import { requireSession } from "@/lib/auth-server";

// Grup (app): sesi wajib — divalidasi di server (Better Auth), bukan
// localStorage. Peran ditentukan halaman per halaman (requireOwner untuk
// halaman owner).

export default async function AppLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await requireSession();
  return (
    <ToastProvider>
      <PrintProvider>
        <SessionProvider session={session}>
          <div className="l-staf">
            <StafRail />
            <div className="l-staf-main">{children}</div>
          </div>
        </SessionProvider>
      </PrintProvider>
    </ToastProvider>
  );
}
