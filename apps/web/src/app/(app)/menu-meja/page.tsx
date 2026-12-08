"use client";

import { useEffect, useState } from "react";
import { MenuMejaScreen } from "@/components/menu/menu-meja-screen";

// Halaman owner; sesi (stub) dibaca setelah mount, jadi tunggu mount agar
// penjaga peran konsisten antara SSR dan client.
export default function MenuMejaPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return <MenuMejaScreen />;
}
