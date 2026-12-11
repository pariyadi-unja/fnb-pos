"use client";

// State pesanan dari API server (sumber kebenaran). Bentuk hook sama dengan
// versi localStorage sehingga komponen tidak berubah. Polling dilakukan oleh
// papan (refresh). Fase berikutnya: kanal push SSE.

import { useCallback, useEffect, useRef, useState } from "react";
import {
  advanceStatus,
  isActive,
  isPaid,
  type OrderDto,
  type PayMethod,
} from "./data";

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

  // Kanal push SSE (Plan 5): refresh hanya saat jumlah pesanan berubah.
  const lastCount = useRef<number | null>(null);
  useEffect(() => {
    const es = new EventSource("/api/stream/orders");
    es.onmessage = (ev) => {
      try {
        const d = JSON.parse(ev.data) as { count?: number };
        if (typeof d.count === "number") {
          if (lastCount.current !== null && d.count !== lastCount.current) {
            void refresh();
          }
          lastCount.current = d.count;
        }
      } catch {
        /* abaikan */
      }
    };
    es.onerror = () => es.close(); // fallback: polling berkala
    return () => es.close();
  }, [refresh]);

  // Cadangan PRD: polling berkala walau SSE mati.
  useEffect(() => {
    const t = setInterval(() => void refresh(), 30_000);
    return () => clearInterval(t);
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

  /** Pembayaran: tandai lunas + potongan (server memvalidasi & mencatat). */
  const pay = useCallback(
    async (
      orderNumber: string,
      method: PayMethod,
      paidAmount: number,
      selection?:
        | { kind: "none" }
        | { kind: "promo"; promoId: string }
        | { kind: "points"; points: number },
      manualDiscount?: number,
    ): Promise<string | null> => {
      const o = byNumber(orderNumber);
      if (!o) return null;
      const d = await api.post<{ order: OrderDto }>(
        `/api/orders/${o.id}/payments`,
        {
          method,
          received: method === "cash" ? paidAmount : undefined,
          selection,
          // Diskon manual diteruskan sebagai selection none + field khusus
          manualDiscount: manualDiscount ?? 0,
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
      const tables = await api.get<{ tables: { qrToken: string }[] }>(
        "/api/public/tables",
      );
      const token = tables.tables[Math.floor(Math.random() * tables.tables.length)]?.qrToken;
      if (!token) return null;
      const menu = await api.get<{ products: { id: string; isAvailable: boolean }[] }>(
        `/api/public/menu?token=${encodeURIComponent(token)}`,
      );
      const pool = menu.products.filter((p) => p.isAvailable).map((p) => p.id);
      const items = pool
        .sort(() => Math.random() - 0.5)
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
