"use client";

import { useEffect, useState } from "react";
import { HariIniScreen } from "@/components/owner/hari-ini-screen";

// Data dibaca dari localStorage (sisi klien); tunggu mount agar SSR konsisten.
export default function HariIniPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return <HariIniScreen />;
}
