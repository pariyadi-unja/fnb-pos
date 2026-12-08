"use client";

import { useEffect, useState } from "react";
import { KasirScreen } from "@/components/kasir/kasir-screen";

// Papan kasir hanya dirender di sisi klien: jam, statistik, dan data demo
// dibaca dari localStorage, jadi kita tunggu mount untuk menghindari
// hydration mismatch.
export default function KasirPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return <KasirScreen />;
}
