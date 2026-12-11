"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, ChevronRight } from "lucide-react";
import { hhmm, ORDER_STATUS, rp, rpShort, sameDay, tglPanjang } from "@/lib/domain";
import { useToast } from "@/components/fnb/dialog";
import { StafPage } from "@/components/fnb/shell";
import { useOrders } from "@/features/kasir/use-orders";
import { useNow } from "@/lib/use-now";
import { useOnline } from "@/lib/use-online";
import { computeTotals, isPaid, isActive, type OrderDto } from "@/features/kasir/data";
import { useSettings } from "@/features/kasir/use-settings";
import {
  activeShift,
  loadShifts,
  type ShiftDto,
} from "@/features/shift/data";
import { shiftTotals } from "@/features/shift/totals";
import { metrics, sod, synthHistory } from "@/features/sales/aggregate";
import { useSessionUser } from "@/components/fnb/session-context";
import type { CafeSettingsDto } from "@/features/kasir/data";

const TITLE = "Hari ini";

/** Tampilan "Hari ini" untuk owner (Plan 3): pesanan, omzet, shift aktif. */
export function HariIniScreen() {
  const toast = useToast();
  const router = useRouter();
  const now = useNow(30_000) ?? Date.now();
  const online = useOnline();
  const { orders, refresh } = useOrders();
  const cashierName = useSessionUser().name;
  const SETTINGS = useSettings();
  const [lastSync, setLastSync] = useState<Date | null>(null);

  // Polling ringan 10 detik — owner melihat data yang sama dengan layar kasir.
  useEffect(() => {
    if (!online) return;
    setLastSync(new Date());
    const t = setInterval(() => {
      refresh();
      setLastSync(new Date());
    }, 10_000);
    return () => clearInterval(t);
  }, [online, refresh]);

  // Riwayat tiruan (termasuk hari ini) + pesanan live papan kasir.
  const all = useMemo(() => {
    void now;
    return [...orders, ...synthHistory(1, Date.now())];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders, sod(now)]);

  const today = useMemo(
    () =>
      all.filter(
        (o) =>
          sameDay(o.createdAt, now) ||
          (o.paidAt && sameDay(o.paidAt, now)),
      ),
    [all, now],
  );
  const m = useMemo(() => metrics(today), [today]);
  const paidToday = useMemo(() => today.filter(isPaid), [today]);
  const latest = useMemo(
    () =>
      today
        .slice()
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
        .slice(0, 12),
    [today],
  );

  const shift = useMemo(() => activeShift(loadShifts().shifts), [lastSync]);
  const st = useMemo(
    () => (shift ? shiftTotals(orders, shift, now, SETTINGS) : null),
    [shift, orders, now],
  );

  const qris = m.pay.qris;
  const cash = m.pay.cash;

  return (
    <StafPage
      id="today"
      title={TITLE}
    >
      <main aria-label={TITLE} className="p-today">
        {!online ? (
          <div className="l-staf-alert" data-tone="warning" role="alert">
            <strong>Terputus.</strong> Menampilkan data terakhir di perangkat
            ini.
            <button
              type="button"
              className="l-staf-btn"
              data-size="sm"
              onClick={() => {
                refresh();
                setLastSync(new Date());
                toast("Mencoba menyambung ulang…");
              }}
            >
              Coba lagi
            </button>
          </div>
        ) : null}

        <div className="k-context">
          <span>
            <CalendarDays aria-hidden="true" />
            {tglPanjang(now)} · {hhmm(now)}
          </span>
          {online ? (
            <span className="l-staf-chip" data-tone="positive">
              Tersambung · diperbarui {lastSync ? hhmm(lastSync) : "—"}
            </span>
          ) : (
            <span className="l-staf-chip" data-tone="danger">
              Terputus
            </span>
          )}
        </div>

        <section className="t-cards" aria-label="Ringkasan hari ini">
          <div className="l-staf-metric">
            <span>Pesanan hari ini</span>
            <strong>{m.cnt}</strong>
            <small>
              <b>{today.filter((o) => isActive(o)).length}</b> masih berjalan
            </small>
          </div>
          <div className="l-staf-metric">
            <span>Omzet hari ini</span>
            <strong>{rpShort(m.rev)}</strong>
            <small>{rp(m.rev)}</small>
          </div>
          <div className="l-staf-metric">
            <span>Tunai / QRIS</span>
            <strong>{cash.n} / {qris.n}</strong>
            <small>
              {rpShort(cash.amt)} · {rpShort(qris.amt)}
            </small>
          </div>
          <div className="l-staf-metric">
            <span>Rata-rata / pesanan</span>
            <strong>{rp(m.avg)}</strong>
            <small>diperbarui tiap 10 detik</small>
          </div>
        </section>

        <div className="t-grid">
          <section className="l-staf-card" aria-label="Pesanan terbaru">
            <div className="l-staf-card-head">
              <div>
                <h2>Pesanan terbaru</h2>
                <p>Data yang sama dengan layar kasir.</p>
              </div>
              <span className="l-staf-chip" data-tone="plain">
                {paidToday.length} lunas
              </span>
            </div>
            <div className="l-staf-card-body l-staf-table-wrap">
              <table className="l-staf-table">
                <thead>
                  <tr>
                    <th>Jam</th>
                    <th>Pesanan</th>
                    <th className="l-staf-num">Total</th>
                    <th>Status</th>
                    <th>Kasir</th>
                    <th aria-hidden="true" />
                  </tr>
                </thead>
                <tbody>
                  {latest.map((o) => (
                    <LatestRow
                      settings={SETTINGS}
                      key={o.id}
                      order={o}
                      onOpen={() => router.push(`/kasir/bayar?order=${o.orderNumber}`)}
                    />
                  ))}
                  {!latest.length ? (
                    <tr>
                      <td colSpan={6} style={{ color: "var(--color-text-muted)" }}>
                        Belum ada pesanan hari ini.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </section>

          <section className="l-staf-card" aria-label="Shift aktif">
            <div className="l-staf-card-head">
              <div>
                <h2>Shift aktif</h2>
                <p>Terlihat sama dengan layar kasir.</p>
              </div>
              <span
                className="l-staf-chip"
                data-tone={shift ? "accent" : "plain"}
              >
                {shift ? "Berjalan" : "Tutup"}
              </span>
            </div>
            <div className="l-staf-card-body">
              {shift && st ? (
                <div className="t-shift-rows">
                  <div>
                    <span>Shift</span>
                    <strong>{shift.id}</strong>
                  </div>
                  <div>
                    <span>Dibuka</span>
                    <strong>{hhmm(shift.openedAt)}</strong>
                  </div>
                  <div>
                    <span>Kas awal</span>
                    <strong>{rp(shift.openingCash)}</strong>
                  </div>
                  <div>
                    <span>Penjualan tunai</span>
                    <strong>{rp(st.cashSales)}</strong>
                  </div>
                  <div>
                    <span>Kas harapan</span>
                    <strong>{rp(st.expectedCash)}</strong>
                  </div>
                  <div>
                    <span>Transaksi shift</span>
                    <strong>{st.transactions}</strong>
                  </div>
                </div>
              ) : (
                <p className="l-staf-hint">
                  Belum ada shift aktif — kasir belum membuka shift hari ini.
                </p>
              )}
            </div>
          </section>
        </div>
      </main>
    </StafPage>
  );
}

function LatestRow({
  order: o,
  onOpen,
  settings: SETTINGS,
}: {
  order: OrderDto;
  onOpen: () => void;
  settings: CafeSettingsDto;
}) {
  const t = computeTotals(o, SETTINGS);
  const s = ORDER_STATUS[o.status];
  return (
    <tr
      className="r-tx"
      tabIndex={0}
      aria-label={`Detail ${o.orderNumber}`}
      onClick={onOpen}
      onKeyDown={(e) => e.key === "Enter" && onOpen()}
    >
      <td style={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
        {hhmm(o.createdAt)}
      </td>
      <td>
        {o.orderNumber}
        <span className="t-paid">
          {" · "}
          {o.tableNumber ? `Meja ${o.tableNumber}` : "Bawa pulang"}
        </span>
      </td>
      <td className="l-staf-num">{rp(t.total)}</td>
      <td>
        <span className="l-staf-chip" data-tone={s.tone}>
          {s.label}
        </span>
      </td>
      <td>{o.cashierName ?? (o.source === "guest_qr" ? "QR tamu" : "—")}</td>
      <td aria-hidden="true" style={{ color: "var(--color-text-faint)" }}>
        <ChevronRight style={{ fontSize: 16 }} />
      </td>
    </tr>
  );
}
