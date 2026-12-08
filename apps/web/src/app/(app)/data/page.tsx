"use client";

import { useEffect, useState } from "react";
import { DataScreen } from "@/components/dataops/data-screen";

// Data dibaca dari localStorage (sisi klien); tunggu mount agar SSR konsisten.
export default function DataPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return <DataScreen />;
}
