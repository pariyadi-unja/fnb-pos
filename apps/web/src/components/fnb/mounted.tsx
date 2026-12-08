"use client";

import { useEffect, useState, type ReactNode } from "react";

/** Render children hanya setelah mount (data localStorage & jam klien). */
export function Mounted({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return <>{children}</>;
}
