"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSession } from "@/lib/session";

// Root: ada sesi stub → papan kasir; belum → halaman masuk.
export default function Home() {
  const router = useRouter();
  const [done, setDone] = useState(false);
  useEffect(() => {
    router.replace(getSession() ? "/kasir" : "/login");
    setDone(true);
  }, [router]);
  if (!done) return null;
  return null;
}
