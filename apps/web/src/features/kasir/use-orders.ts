"use client";

// State pesanan demo Plan 2: satu array di localStorage, aksi mutate + simpan.
// Nanti diganti TanStack Query + API server dengan bentuk hook yang sama.

import { useCallback, useEffect, useState } from "react";
import {
  advanceStatus,
  isPaid,
  isActive,
  loadStore,
  makeSimulatedOrder,
  markPaid,
  markPrinted,
  nextReceiptNumber,
  resetStore,
  saveStore,
  type OrderDto,
  type PayMethod,
} from "./data";

export function useOrders() {
  const [store, setStore] = useState(() => loadStore());

  const mutate = useCallback((fn: (orders: OrderDto[]) => OrderDto[]) => {
    setStore((prev) => {
      const next = { ...prev, orders: fn(prev.orders) };
      saveStore(next);
      return next;
    });
  }, []);

  const advance = useCallback(
    (orderNumber: string) => {
      mutate((orders) =>
        orders.map((o) =>
          o.orderNumber === orderNumber ? advanceStatus(o) : o,
        ),
      );
    },
    [mutate],
  );

  /** Pembayaran dari halaman bayar: tandai lunas, buat nomor struk unik. */
  const pay = useCallback(
    (orderNumber: string, method: PayMethod, paidAmount: number): string | null => {
      let receipt: string | null = null;
      setStore((prev) => {
        const next = nextReceiptNumber(prev.paySeq);
        receipt = next.receiptNumber;
        const updated: typeof prev = {
          ...prev,
          paySeq: next.seq,
          orders: prev.orders.map((o) =>
            o.orderNumber === orderNumber
              ? markPaid(o, method, paidAmount, next.receiptNumber)
              : o,
          ),
        };
        saveStore(updated);
        return updated;
      });
      return receipt;
    },
    [],
  );

  /** Catat satu kali cetak struk (waktu terakhir + jumlah cetak). */
  const recordPrint = useCallback(
    (orderNumber: string) => {
      mutate((orders) =>
        orders.map((o) =>
          o.orderNumber === orderNumber ? markPrinted(o) : o,
        ),
      );
    },
    [mutate],
  );

  const cancel = useCallback(
    (orderNumber: string, reason: string) => {
      mutate((orders) =>
        orders.map((o) =>
          o.orderNumber === orderNumber
            ? {
                ...o,
                status: "cancelled",
                cancelReason: reason,
              }
            : o,
        ),
      );
    },
    [mutate],
  );

  const simulateQr = useCallback((): OrderDto | null => {
    const { order, seq: nextSeq } = makeSimulatedOrder(store.seq);
    setStore((prev) => {
      const next = {
        ...prev,
        orders: [...prev.orders, order],
        seq: nextSeq,
      };
      saveStore(next);
      return next;
    });
    return order;
  }, [store.seq]);

  const reset = useCallback(() => {
    setStore(resetStore());
  }, []);

  /** Baca ulang isi penyimpanan (pemilih polling ~10 detik menggantinya). */
  const refresh = useCallback(() => {
    setStore(loadStore());
  }, []);

  // Stub kanal push Plan 5: perubahan dari tab/jendela lain (mis. halaman tamu)
  // otomatis masuk ke papan. Nanti diganti SSE dari server.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === "fnbpos:orders:v2") setStore(loadStore());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return {
    orders: store.orders,
    advance,
    pay,
    recordPrint,
    cancel,
    simulateQr,
    reset,
    refresh,
  };
}

export { isActive, isPaid };
