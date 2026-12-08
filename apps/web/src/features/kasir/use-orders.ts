"use client";

// State pesanan dari API server (sumber kebenaran). Bentuk hook sama dengan
// versi localStorage sehingga komponen tidak berubah. Polling dilakukan oleh
// papan (refresh). Fase berikutnya: kanal push SSE.

import { useCallback, useEffect, useState } from "react";
import {
  MENU_WEIGHT,
  advanceStatus,
  isActive,
  isPaid,
  type OrderDto,
  type PayMethod,
} from "./data";
import { TABLES } from "@/features/menu/data";

const api = {
  async get<T>(url: string): Promise<T> {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) {
      const d = (await res.json().catch(() => ({}))) as { message?: string };
      throw new Error(d.message ?? "Terjadi kesalahan.");
    }
    return (await res.json()) as T;
  },
  async post<T>(url: string, body?: unknown): Promise<T> {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const d = (await res.json().catch(() => ({}))) as { message?: string };
      throw new Error(d.message ?? "Terjadi kesalahan.");
    }
    return (await res.json()) as T;
  },
};

export const ordersApi = api;

export function useOrders() {
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const d = await api.get<{ orders: OrderDto[] }>("/api/orders");
      setOrders(d.orders);
      setLoaded(true);
    } catch {
      /* offline: pertahankan data terakhir; banner koneksi menangani */
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const byNumber = (n: string) => orders.find((o) => o.orderNumber === n);

  const advance = useCallback(
    async (orderNumber: string) => {
      const o = byNumber(orderNumber);
      if (!o) return;
      await api.post(`/api/orders/${o.id}/advance`);
      await refresh();
    },
    [orders, refresh],
  );

  /** Pembayaran: tandai lunas; nomor struk dibuat server. */
  const pay = useCallback(
    async (
      orderNumber: string,
      method: PayMethod,
      paidAmount: number,
    ): Promise<string | null> => {
      const o = byNumber(orderNumber);
      if (!o) return null;
      const d = await api.post<{ order: OrderDto }>(
        `/api/orders/${o.id}/payments`,
        {
          method,
          received: method === "cash" ? paidAmount : undefined,
        },
      );
      await refresh();
      return d.order.receiptNumber;
    },
    [orders, refresh],
  );

  /** Catat satu kali cetak struk (waktu + jumlah). */
  const recordPrint = useCallback(async (orderNumber: string) => {
    const o = byNumber(orderNumber);
    if (!o) return;
    await api.post(`/api/orders/${o.id}/prints`);
  }, [orders]);

  const cancel = useCallback(
    async (orderNumber: string, reason: string) => {
      const o = byNumber(orderNumber);
      if (!o) return;
      await api.post(`/api/orders/${o.id}/cancel`, { reason });
      await refresh();
    },
    [orders, refresh],
  );

  /** Demo: kirim pesanan QR tamu tiruan lewat endpoint publik server. */
  const simulateQr = useCallback(async (): Promise<OrderDto | null> => {
    try {
      const token = TABLES.filter((t) => t.isActive)[0]?.qrToken ?? "";
      // Katalog dari server menu dipakai bila tersedia; fallback konstanta.
      const pool = Object.entries(MENU_WEIGHT)
        .flatMap(([id, w]) => Array<string>(w).fill(id))
        .filter((id) => MENU_WEIGHT[id]);
      const items = pool
        .slice(0, 1 + Math.floor(Math.random() * 3))
        .map((menuId) => ({ menuId, qty: Math.random() < 0.75 ? 1 : 2, note: "" }));
      const d = await api.post<{ order: OrderDto }>("/api/public/orders", {
        token,
        items,
      });
      await refresh();
      return d.order;
    } catch {
      return null;
    }
  }, [refresh]);

  /** Di mode server data tidak lagi direset lokal (no-op untuk antarmuka). */
  const reset = useCallback(() => undefined, []);

  return { orders, loaded, advance, pay, recordPrint, cancel, simulateQr, reset, refresh };
}

export { isActive, isPaid };
