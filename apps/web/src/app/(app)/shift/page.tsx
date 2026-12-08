"use client";

import { useEffect, useState } from "react";
import { ShiftScreen } from "@/components/shift/shift-screen";
import { loadStore, type OrderDto } from "@/features/kasir/data";

// Data demo dibaca dari localStorage; tunggu mount agar SSR dan client
// tidak berbeda (jam & hitungan shift bergantung waktu sekarang).
export default function ShiftPage() {
  const [mounted, setMounted] = useState(false);
  const [orders, setOrders] = useState<OrderDto[]>([]);
  useEffect(() => {
    setOrders(loadStore().orders);
    setMounted(true);
  }, []);
  if (!mounted) return null;
  return <ShiftScreen orders={orders} />;
}
