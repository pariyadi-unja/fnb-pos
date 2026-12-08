"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LoginScreen } from "@/components/auth/login-screen";
import { getSession } from "@/lib/session";

// Sudah login (sesi stub ada)? Langsung ke papan kasir.
export default function LoginPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (getSession()) {
      router.replace("/kasir");
      return;
    }
    setReady(true);
  }, [router]);
  if (!ready) return null;
  return <LoginScreen />;
}
