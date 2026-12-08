"use client";

import { useEffect, useState } from "react";
import { Check, CircleAlert, Clock, RefreshCw } from "lucide-react";

// Halaman status pesanan tamu (Plan 5): tautan unik per pesanan, tanpa data
// keuangan. Status di-refresh tiap 15 detik.

type StatusDto = {
  orderNumber: string;
  tableNumber: string | null;
  status: "new" | "processing" | "ready" | "served" | "paid" | "cancelled";
  createdAt: string;
};

const STEPS: [StatusDto["status"] | null, string][] = [
  [null, "Menunggu kasir"],
  ["processing", "Diproses di dapur"],
  ["ready", "Siap diantar"],
  ["served", "Sudah diantar"],
];

const LABEL: Record<StatusDto["status"], string> = {
  new: "Menunggu kasir",
  processing: "Diproses",
  ready: "Siap",
  served: "Selesai",
  paid: "Selesai",
  cancelled: "Dibatalkan",
};

export function GuestStatusScreen({ orderId }: { orderId: string }) {
  const [data, setData] = useState<StatusDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallbackSafe(orderId, setData, setError);
  useEffect(() => {
    void load();
    const t = setInterval(() => void load(), 15_000);
    return () => clearInterval(t);
  }, [load]);

  if (error) {
    return (
      <main className="pl-app" data-page="guest-status">
        <div className="pl-body g-done">
          <span className="g-done-icon g-off-icon" aria-hidden="true">
            <CircleAlert />
          </span>
          <h1>Pesanan tidak ditemukan</h1>
          <p className="g-muted">{error}</p>
        </div>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="pl-app" data-page="guest-status">
        <div className="pl-body g-done">
          <p className="g-muted">Memuat status…</p>
        </div>
      </main>
    );
  }

  const idx = STEPS.findIndex(([key]) => key === data.status);
  const stepIdx = data.status === "new" ? 0 : idx < 0 ? STEPS.length - 1 : idx;

  return (
    <main className="pl-app" data-page="guest-status">
      <header className="pl-bar">
        <span className="pl-bar-title">Status pesanan</span>
        <span className="pl-bar-table">
          {data.tableNumber ? `Meja ${data.tableNumber}` : "Bawa pulang"}
        </span>
        <span />
      </header>
      <div className="pl-body g-done">
        <h1>{data.orderNumber}</h1>
        <p className="g-muted">
          Dibuat{" "}
          {new Date(data.createdAt).toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
        {data.status === "cancelled" ? (
          <span className="g-done-icon g-off-icon" aria-hidden="true">
            <CircleAlert />
          </span>
        ) : null}
        <ol className="g-steps">
          {STEPS.map(([key, label], i) => {
            const state =
              data.status === "cancelled"
                ? "todo"
                : i < stepIdx
                  ? "done"
                  : i === stepIdx
                    ? "current"
                    : "todo";
            return (
              <li key={label} className="g-step" data-state={state}>
                <i aria-hidden="true">{i < stepIdx ? <Check /> : null}</i>
                {label}
              </li>
            );
          })}
        </ol>
        <p className="g-muted">
          <Clock aria-hidden="true" style={{ fontSize: 13 }} />{" "}
          Status: <b>{LABEL[data.status]}</b> — diperbarui otomatis
        </p>
        <button
          type="button"
          className="pl-btn"
          onClick={() => void load()}
        >
          <RefreshCw aria-hidden="true" />
          Segarkan
        </button>
      </div>
    </main>
  );
}

// loader dengan dependensi orderId yang stabil
function useCallbackSafe(
  orderId: string,
  setData: (d: StatusDto | null) => void,
  setError: (e: string | null) => void,
) {
  const load = () => {
    void fetch(`/api/public/orders/${orderId}/status`, { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) {
          const d = (await r.json().catch(() => ({}))) as { message?: string };
          setError(d.message ?? "Tautan tidak valid.");
          setData(null);
          return;
        }
        setError(null);
        setData((await r.json()) as StatusDto);
      })
      .catch(() => setError("Koneksi bermasalah. Coba lagi."));
  };
  return load;
}
