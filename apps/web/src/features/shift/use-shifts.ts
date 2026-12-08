"use client";

// Shift dari API server: buka/tutup dengan kas harapan dihitung server.
import { useCallback, useEffect, useState } from "react";
import type { ShiftDto } from "./data";
export type { ShiftDto };

export type CloseResult = {
  id: string;
  cashSales: number;
  transactions: number;
  expectedCash: number;
};

export function useShifts() {
  const [shifts, setShifts] = useState<ShiftDto[]>([]);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/shifts", { cache: "no-store" });
      if (!res.ok) return;
      const d = (await res.json()) as { shifts: ShiftDto[] };
      setShifts(d.shifts);
      setLoaded(true);
    } catch {
      /* offline: pertahankan data terakhir */
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const open = useCallback(
    async (openingCash: number): Promise<ShiftDto | null> => {
      const res = await fetch("/api/shifts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ openingCash }),
      });
      const d = (await res.json().catch(() => ({}))) as { shift?: ShiftDto; message?: string };
      if (!res.ok || !d.shift) throw new Error(d.message ?? "Gagal membuka shift.");
      await refresh();
      return d.shift;
    },
    [refresh],
  );

  const close = useCallback(
    async (id: string, closingCash: number): Promise<CloseResult | null> => {
      const res = await fetch(`/api/shifts/${id}/close`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ closingCash }),
      });
      const d = (await res.json().catch(() => ({}))) as {
        shift?: CloseResult;
        message?: string;
      };
      if (!res.ok || !d.shift) throw new Error(d.message ?? "Gagal menutup shift.");
      await refresh();
      return d.shift;
    },
    [refresh],
  );

  return { shifts, loaded, refresh, open, close };
}
