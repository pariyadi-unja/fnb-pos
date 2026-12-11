"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarClock,
  CircleAlert,
  Lock,
  Wallet,
} from "lucide-react";
import { hhmm, rp, tglPanjang } from "@/lib/domain";
import { type OrderDto } from "@/features/kasir/data";
import { useToast } from "@/components/fnb/dialog";
import { useSettings } from "@/features/kasir/use-settings";
import { Dialog } from "@/components/fnb/dialog";
import { StafPage } from "@/components/fnb/shell";
import { useNow } from "@/lib/use-now";
import type { CafeSettingsDto } from "@/features/kasir/data";
import { activeShift } from "@/features/shift/data";
import {
  useShifts,
  type ShiftDto,
} from "@/features/shift/use-shifts";
import { shiftTotals } from "@/features/shift/totals";

/** Halaman utama shift kasir: status shift, buka/tutup, dan riwayat. */
export function ShiftScreen({ orders }: { orders: OrderDto[] }) {
  const toast = useToast();
  const now = useNow(20_000) ?? Date.now();
  const { shifts: storeShifts, refresh: refreshShifts, open: openShiftApi, close: closeShiftApi } =
    useShifts();
  const [openingCash, setOpeningCash] = useState("500000");
  const [closingCash, setClosingCash] = useState("");
  const [closing, setClosing] = useState(false);

  const SETTINGS = useSettings();
  const shift = activeShift(storeShifts);
  const totals = useMemo(
    () => (shift ? shiftTotals(orders, shift, now, SETTINGS) : null),
    [orders, shift, now],
  );

  async function doOpen() {
    const cash = Number(openingCash);
    if (!Number.isFinite(cash) || cash < 0) {
      toast("Isi kas awal dengan angka yang valid.");
      return;
    }
    try {
      await openShiftApi(cash);
      setOpeningCash("500000");
      toast(`Shift dibuka — kas awal ${rp(cash)}`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal membuka shift.");
    }
  }

  async function doClose() {
    if (!shift) return;
    const cash = Number(closingCash);
    if (!Number.isFinite(cash) || cash < 0) {
      toast("Isi kas akhir dengan angka yang valid.");
      return;
    }
    try {
      const result = await closeShiftApi(shift.id, cash);
      if (!result) return;
      setClosing(false);
      setClosingCash("");
      const selisih = result.expectedCash - cash;
      toast(
        selisih === 0
          ? `Shift ditutup — kas cocok (${rp(cash)})`
          : `Shift ditutup — kas ${selisih > 0 ? "kurang" : "lebih"} ${rp(Math.abs(selisih))}`,
      );
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal menutup shift.");
    }
  }



  return (
    <StafPage id="shift" title="Shift Kasir">
      <main aria-label="Shift kasir" className="p-shift">
        {shift && totals ? (
          <>
            <section className="s-cards" aria-label="Shift aktif">
              <div className="l-staf-card">
                <div className="l-staf-card-head">
                  <div>
                    <h2>Shift aktif · {shift.id}</h2>
                    <p>{`Dibuka ${tglPanjang(shift.openedAt)} · ${hhmm(shift.openedAt)}`}</p>
                  </div>
                  <span className="l-staf-chip" data-tone="accent">
                    Berjalan
                  </span>
                </div>
                <div className="l-staf-card-body">
                  <div className="s-sum">
                    <div>
                      <span>Kas awal</span>
                      <span>{rp(shift.openingCash)}</span>
                    </div>
                    <div>
                      <span>Penjualan tunai</span>
                      <span>{rp(totals.cashSales)}</span>
                    </div>
                    <div>
                      <span>Penjualan QRIS</span>
                      <span>{rp(totals.qrisSales)}</span>
                    </div>
                    <div className="s-total">
                      <span>Kas di laci (harapan)</span>
                      <span>{rp(totals.expectedCash)}</span>
                    </div>
                  </div>
                  <div style={{ marginTop: "var(--space-4)" }}>
                    <button
                      type="button"
                      className="l-staf-btn"
                      data-variant="primary"
                      data-block=""
                      onClick={() => setClosing(true)}
                    >
                      <Lock aria-hidden="true" />
                      Tutup shift
                    </button>
                  </div>
                </div>
              </div>
              <div className="l-staf-metric">
                <span>Transaksi shift ini</span>
                <strong>{totals.transactions}</strong>
                <small>
                  {totals.unpaidCount
                    ? `${totals.unpaidCount} pesanan masih belum dibayar`
                    : "Semua pesanan shift ini lunas"}
                </small>
              </div>
            </section>
          </>
        ) : (
          <section className="l-staf-card" aria-label="Buka shift">
            <div className="l-staf-card-head">
              <div>
                <h2>Belum ada shift aktif</h2>
                <p>
                  Buka shift dulu sebelum melayani transaksi. Isi kas awal yang
                  ada di laci.
                </p>
              </div>
              <span className="l-staf-chip" data-tone="plain">
                Tutup
              </span>
            </div>
            <div className="l-staf-card-body">
              <div className="s-open-grid">
                <label className="l-staf-field">
                  <span className="l-staf-label-text">Kas awal</span>
                  <div className="l-staf-affix">
                    <span>Rp</span>
                    <input
                      inputMode="numeric"
                      value={openingCash}
                      onChange={(e) =>
                        setOpeningCash(e.target.value.replace(/[^\d]/g, ""))
                      }
                      placeholder="0"
                      aria-label="Kas awal"
                    />
                  </div>
                  <p className="l-staf-hint">
                    Uang kembalian yang disiapkan di laci saat mulai.
                  </p>
                </label>
                <button
                  type="button"
                  className="l-staf-btn"
                  data-variant="primary"
                  onClick={doOpen}
                >
                  <ArrowRight aria-hidden="true" />
                  Buka shift
                </button>
              </div>
            </div>
          </section>
        )}

        <section className="l-staf-card" aria-label="Riwayat shift">
          <div className="l-staf-card-head">
            <div>
              <h2>Riwayat shift</h2>
              <p>Shift yang sudah ditutup beserta kas akhirnya.</p>
            </div>
          </div>
          <div className="l-staf-card-body l-staf-table-wrap">
            <table className="l-staf-table">
              <thead>
                <tr>
                  <th>Shift</th>
                  <th>Dibuka</th>
                  <th>Ditutup</th>
                  <th className="l-staf-num">Kas awal</th>
                  <th className="l-staf-num">Kas akhir</th>
                  <th className="l-staf-num">Selisih</th>
                </tr>
              </thead>
              <tbody>
                {storeShifts
                  .filter((s) => s.status === "closed")
                  .map((s) => (
                    <ShiftRow key={s.id} shift={s} orders={orders} now={now} settings={SETTINGS} />
                  ))}
                {storeShifts.every((s) => s.status !== "closed") ? (
                  <tr>
                    <td colSpan={6} style={{ color: "var(--color-text-muted)" }}>
                      Belum ada shift yang ditutup.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>

        <CloseShiftDialog
          open={closing}
          shift={shift}
          totals={totals}
          value={closingCash}
          onChange={setClosingCash}
          onClose={() => setClosing(false)}
          onConfirm={doClose}
        />
      </main>
    </StafPage>
  );
}

function ShiftRow({
  shift,
  orders,
  now,
  settings: SETTINGS,
}: {
  shift: ShiftDto;
  orders: OrderDto[];
  now: number;
  settings: CafeSettingsDto;
}) {
  const t = shiftTotals(orders, shift, now, SETTINGS);
  const diff = (shift.closingCash ?? 0) - t.expectedCash;
  const diffState =
    diff === 0 ? "cocok" : diff > 0 ? "lebih" : "kurang";
  return (
    <tr>
      <td>{shift.id}</td>
      <td>
        {tglPanjang(shift.openedAt).split(",")[0]} · {hhmm(shift.openedAt)}
      </td>
      <td>{shift.closedAt ? hhmm(shift.closedAt) : "—"}</td>
      <td className="l-staf-num">{rp(shift.openingCash)}</td>
      <td className="l-staf-num">{rp(shift.closingCash ?? 0)}</td>
      <td className={`l-staf-num s-diff`} data-diff={diffState}>
        {diff === 0 ? "Cocok" : `${diff > 0 ? "+" : ""}${rp(diff)}`}
      </td>
    </tr>
  );
}

function CloseShiftDialog({
  open,
  shift,
  totals,
  value,
  onChange,
  onClose,
  onConfirm,
}: {
  open: boolean;
  shift: ShiftDto | null;
  totals: ReturnType<typeof shiftTotals> | null;
  value: string;
  onChange: (v: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}) {
  if (!shift || !totals) return null;
  const cash = Number(value) || 0;
  const diff = cash - totals.expectedCash;
  return (
    <Dialog open={open} onClose={onClose} size="sm" labelledBy="shift-cx-title">
      <div className="l-staf-dialog-head">
        <div>
          <h2 id="shift-cx-title">Tutup shift {shift.id}?</h2>
          <p>{`Dibuka ${hhmm(shift.openedAt)} · transaksi ${totals.transactions}`}</p>
        </div>
      </div>
      <div className="l-staf-dialog-body">
        <p className="l-staf-hint">
          Hitung uang di laci, lalu isi kas akhir. Sistem membandingkannya
          dengan kas harapan.
        </p>
        <div className="s-sum">
          <div>
            <span>Kas awal</span>
            <span>{rp(shift.openingCash)}</span>
          </div>
          <div>
            <span>Penjualan tunai</span>
            <span>{rp(totals.cashSales)}</span>
          </div>
          <div className="s-total">
            <span>Kas harapan</span>
            <span>{rp(totals.expectedCash)}</span>
          </div>
        </div>
        <label className="l-staf-field" style={{ marginTop: "var(--space-4)" }}>
          <span className="l-staf-label-text">Kas akhir (dihitung manual)</span>
          <div className="l-staf-affix">
            <span>Rp</span>
            <input
              inputMode="numeric"
              value={value}
              onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ""))}
              placeholder="0"
              aria-label="Kas akhir"
            />
          </div>
        </label>
        <div
          className="s-sum s-diff"
          data-diff={diff === 0 ? "cocok" : diff > 0 ? "lebih" : "kurang"}
        >
          <div>
            <span>Selisih</span>
            <span>
              {diff === 0 ? "Cocok" : `${diff > 0 ? "+" : ""}${rp(diff)}`}
            </span>
          </div>
        </div>
        {diff !== 0 && value ? (
          <p className="l-staf-error" style={{ marginTop: "var(--space-3)" }}>
            <CircleAlert aria-hidden="true" />
            Kas tidak sesuai — pastikan hitungan laci sudah benar.
          </p>
        ) : null}
      </div>
      <div className="l-staf-dialog-foot">
        <button className="l-staf-btn" type="button" onClick={onClose}>
          Kembali
        </button>
        <button
          className="l-staf-btn"
          data-variant="primary"
          type="button"
          disabled={!value}
          onClick={onConfirm}
        >
          <Wallet aria-hidden="true" />
          Ya, tutup shift
        </button>
      </div>
    </Dialog>
  );
}
