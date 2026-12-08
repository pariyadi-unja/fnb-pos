"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { StafRail } from "@/components/fnb/shell";
import { getSession } from "@/lib/session";

// Layout grup aplikasi staf: rail navigasi + area konten, dengan penjaga
// sesi stub (tanpa sesi → kembali ke /login). JWT API Go menyusul.
export default function AppLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!getSession()) {
      router.replace("/login");
      return;
    }
    setReady(true);
  }, [router]);
  if (!ready) return null;
  return (
    <div className="l-staf">
      <StafRail />
      <div className="l-staf-main">{children}</div>
    </div>
  );
}
