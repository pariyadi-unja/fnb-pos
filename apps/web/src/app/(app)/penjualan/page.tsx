"use client";

import { useEffect, useState } from "react";
import { SalesScreen } from "@/components/sales/sales-screen";

// Data tiruan & jam "sekarang" hanya berlaku di sisi klien; tunggu mount
// agar SSR dan client konsisten.
export default function PenjualanPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return <SalesScreen />;
}
