"use client";

import { useEffect, useState } from "react";
import { RiwayatScreen } from "@/components/riwayat/riwayat-screen";

// Data tiruan & jam dibaca di sisi klien; tunggu mount agar SSR konsisten.
export default function RiwayatPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return <RiwayatScreen />;
}
