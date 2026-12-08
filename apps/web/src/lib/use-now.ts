"use client";

import { useEffect, useState } from "react";

/** Jam yang menyala setiap `interval` ms; mulai dari sisi klien saja. */
export function useNow(interval = 20_000) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(t);
  }, [interval]);
  return now;
}
