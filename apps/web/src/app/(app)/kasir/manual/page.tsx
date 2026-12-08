"use client";

import { useEffect, useState } from "react";
import { ManualScreen } from "@/components/manual/manual-screen";

// Data menu & draf dibaca dari localStorage (sisi klien); tunggu mount.
export default function ManualPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return <ManualScreen />;
}
