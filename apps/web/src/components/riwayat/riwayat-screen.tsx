"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  Download,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { rp, sameDay, tgl } from "@/lib/domain";
import { useToast } from "@/components/fnb/dialog";
import { Dialog } from "@/components/fnb/dialog";
import { StafPage } from "@/components/fnb/shell";
import { useOrders } from "@/features/kasir/use-orders";
import { ReceiptPaper, usePrint } from "@/components/fnb/receipt";
import { useNow } from "@/lib/use-now";
import {
  computeTotals,
  isPaid,
  type OrderDto,
} from "@/features/kasir/data";
import type { CafeSettingsDto } from "@/features/kasir/data";
import { synthHistory } from "@/features/sales/aggregate";
import { sod } from "@/features/sales/aggregate";
import { useSettings } from "@/features/kasir/use-settings";
import {
  bounds,
  cashierNames,
  dayLabel,
  dayTotals,
  DEFAULT_FILTERS,
  FILTER_KEYS,
  FILTER_LABEL,
  filterTransactions,
  groupByDay,
  isDirty,
  metrics,
  payDetail,
  periodText,
  RANGE_BUTTONS,
  valueLabel,
  type FilterKey,
  type RiwayatFilters,
} from "@/features/riwayat/filters";
import { ORDER_STATUS } from "@/lib/domain";

const TITLE = "Riwayat Transaksi";

/** Ekspor daftar transaksi hasil filter sebagai berkas CSV. */
function exportCsv(list: OrderDto[], SETTINGS: CafeSettingsDto) {
  const esc = (v: string | number) =>
    /[",\n;]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : String(v);
  const rows = [
    ["Tanggal", "Jam", "No. Pesanan", "Sumber", "Meja", "Item", "Total", "Metode", "Kasir", "Status"],
    ...list
      .slice()
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .map((t) => [
        tgl(t.createdAt),
        new Date(t.createdAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }),
        t.orderNumber,
        t.source === "guest_qr" ? "QR Tamu" : "Kasir",
        t.tableNumber ? `Meja ${t.tableNumber}` : "Bawa pulang",
        t.items.map((i) => `${i.qty}x ${i.name}`).join("; "),
        String(computeTotals(t, SETTINGS).total),
        t.paymentMethod === "cash" ? "Tunai" : t.paymentMethod === "qris" ? "QRIS" : "-",
        t.cashierName ?? "-",
        ORDER_STATUS[t.status].label,
      ]),
  ];
  const csv = "\ufeff" + rows.map((r) => r.map(esc).join(";")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `riwayat-transaksi-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Halaman riwayat transaksi (Plan 2, data tiruan sampai API server siap). */
export function RiwayatScreen() {
  const toast = useToast();
  const print = usePrint();
  const now = useNow(30_000) ?? Date.now();
  const { orders, recordPrint } = useOrders();
  const SETTINGS = useSettings();
  const [f, setF] = useState<RiwayatFilters>(DEFAULT_FILTERS);
  const [detail, setDetail] = useState<OrderDto | null>(null);

  const patch = (p: Partial<RiwayatFilters>) => setF((prev) => ({ ...prev, ...p }));

  // Riwayat tiruan 30 hari deterministik + pesanan live (papan kasir).
  const all = useMemo(() => {
    void now;
    return [...orders, ...synthHistory(30, Date.now())];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders, sod(now)]);

  const b = bounds(f.range, now);
  const inRange = all.filter((t) => {
    const at = Date.parse(t.createdAt);
    return at >= b.start && at <= b.end;
  });
  const list = filterTransactions(inRange, f);
  const listNewest = list
    .slice()
    .sort((a, c) => Date.parse(c.createdAt) - Date.parse(a.createdAt));
  const m = metrics(list, SETTINGS);
  const totals = dayTotals(list, SETTINGS);
  const cashiers = useMemo(
    () => cashierNames(all),
    [all],
  );

  const groupList = groupByDay(listNewest.slice(0, 60));
  const shown = groupList.reduce((n, g) => n + g.rows.length, 0);

  const activeTags = FILTER_KEYS.filter((k) => f[k as keyof RiwayatFilters]);

  return (
    <StafPage id="riwayat" title={TITLE}>
      <main aria-label={TITLE} className="p-riwayat">
        <div className="r-context">
          <span>
            <CalendarDays aria-hidden="true" />
            {periodText(f.range, now)}
          </span>
        </div>

        {/* Filter */}
        <div className="r-filters">
          <div className="r-frow">
            <label className="l-staf-search">
              <Search aria-hidden="true" />
              <input
                type="search"
                placeholder="Cari no. pesanan, meja, menu, atau pelanggan"
                aria-label="Cari transaksi"
                autoComplete="off"
                value={f.q}
                onChange={(e) => patch({ q: e.target.value })}
              />
            </label>
            <div className="l-staf-seg r-range" role="group" aria-label="Rentang waktu">
              {RANGE_BUTTONS.map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={f.range === k}
                  onClick={() => patch({ range: k })}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="r-frow">
              {(["method", "source", "status", "cashier"] as FilterKey[]).map(
                (k) => (
                  <label key={k} className="r-pick" data-on={f[k] ? "" : undefined}>
                    <span className="r-pick-label">{FILTER_LABEL[k]}</span>
                    <select
                      aria-label={`Filter ${FILTER_LABEL[k]}`}
                      value={f[k as keyof RiwayatFilters] as string}
                      onChange={(e) => patch({ [k]: e.target.value } as Partial<RiwayatFilters>)}
                    >
                      <option value="">Semua</option>
                      {optionsFor(k, cashiers).map(([v, label]) => (
                        <option key={v} value={v}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                ),
              )}
            </div>
          </div>
          <div className="r-summary">
            <span>
              Menampilkan <b>{shown}</b> dari <b>{list.length}</b> transaksi
            </span>
            <span className="r-tags">
              {activeTags.map((k) => {
                const v = f[k as keyof RiwayatFilters] as string;
                return (
                  <button
                    key={k}
                    type="button"
                    className="r-tag"
                    onClick={() => patch({ [k]: "" } as Partial<RiwayatFilters>)}
                  >
                    {FILTER_LABEL[k]}: {valueLabel(k, v)}
                    <X aria-hidden="true" style={{ fontSize: 14 }} />
                  </button>
                );
              })}
              {isDirty(f) ? (
                <button
                  type="button"
                  className="l-staf-btn"
                  onClick={() => setF(DEFAULT_FILTERS)}
                >
                  <RotateCcw aria-hidden="true" style={{ fontSize: 14 }} />
                  Reset
                </button>
              ) : null}
            </span>
          </div>
        </div>

        {/* KPI */}
        <section className="r-kpis" aria-label="Ringkasan rentang ini">
          <div className="l-staf-metric">
            <span>Transaksi</span>
            <strong>{m.done}</strong>
            <small>
              <b>{m.voids}</b> dibatalkan
            </small>
          </div>
          <div className="l-staf-metric">
            <span>Penjualan</span>
            <strong>{rp(m.rev)}</strong>
            <small>
              Tunai <b>{rp(m.cash.amt)}</b> · QRIS <b>{rp(m.qris.amt)}</b>
            </small>
          </div>
          <div className="l-staf-metric">
            <span>Rata-rata / transaksi</span>
            <strong>{rp(m.avg)}</strong>
            <small>
              Tunai {m.cash.n} · QRIS {m.qris.n} transaksi
            </small>
          </div>
          <div className="l-staf-metric">
            <span>Hari berbeda</span>
            <strong>{totals.size}</strong>
            <small>dalam rentang terpilih</small>
          </div>
        </section>

        {/* Buku transaksi */}
        <section className="r-ledger" aria-label="Daftar transaksi">
          <div className="l-staf-card">
            <div className="l-staf-card-head">
              <div>
                <h2>Buku transaksi</h2>
                <p>Klik baris untuk melihat detail pesanan.</p>
              </div>
              <button
                type="button"
                className="l-staf-btn"
                data-size="sm"
                onClick={() => exportCsv(list, SETTINGS)}
              >
                <Download aria-hidden="true" style={{ fontSize: 16 }} />
                Ekspor CSV
              </button>
            </div>
            <div className="l-staf-card-body l-staf-table-wrap">
              <table className="l-staf-table r-table">
                <thead>
                  <tr>
                    <th className="c-jam">Jam</th>
                    <th className="c-code">No. Pesanan</th>
                    <th className="c-src">Sumber</th>
                    <th className="c-meja">Meja</th>
                    <th className="c-pm">Metode</th>
                    <th className="l-staf-num c-total">Total</th>
                    <th className="c-kasir">Kasir</th>
                    <th className="c-st">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {groupList.map(({ k, rows }) => {
                    const dt = totals.get(k) ?? { n: 0, rev: 0, voids: 0 };
                    const [bold, rest] = dayLabel(k, now);
                    return (
                      <DayGroup
                        key={k}
                        bold={bold}
                        rest={rest}
                        rows={rows}
                        totals={dt}
                        sameToday={sameDay(k, now)}
                        onOpen={setDetail}
                        settings={SETTINGS}
                      />
                    );
                  })}
                  {!groupList.length ? (
                    <tr>
                      <td colSpan={8} style={{ color: "var(--color-text-muted)" }}>
                        Tidak ada transaksi pada rentang/filter ini.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <TxDrawer
          order={detail}
          onClose={() => setDetail(null)}
          settings={SETTINGS}
          onPrint={(o) => {
            print(
              <ReceiptPaper
                order={o}
                settings={SETTINGS}
                cashierFallback={o.cashierName ?? ""}
              />,
            );
            recordPrint(o.orderNumber);
            toast(
              o.printCount
                ? `Struk ${o.orderNumber} dicetak ulang (ke-${o.printCount + 1})`
                : `Struk ${o.orderNumber} dikirim ke cetak`,
            );
          }}
        />
      </main>
    </StafPage>
  );
}

function optionsFor(k: FilterKey, cashiers: string[]): [string, string][] {
  if (k === "method") return [["cash", "Tunai"], ["qris", "QRIS"]];
  if (k === "source") return [["dine_in", "Dine-in"], ["takeaway", "Takeaway"]];
  if (k === "status")
    return [
      ["paid", "Lunas"],
      ["cancelled", "Dibatalkan"],
    ];
  return cashiers.map((c) => [c, c]);
}

/** Kepala kelompok hari (baris penuh) + baris transaksinya. */
function DayGroup({
  bold,
  rest,
  rows,
  totals,
  onOpen,
  settings: SETTINGS,
}: {
  bold: string;
  rest: string;
  rows: OrderDto[];
  totals: { n: number; rev: number; voids: number };
  sameToday: boolean;
  onOpen: (o: OrderDto) => void;
  settings: CafeSettingsDto;
}) {
  return (
    <>
      <tr className="r-day">
        <th colSpan={8}>
          <span className="r-day-in">
            <span>
              <b>{bold}</b> · {rest}
            </span>
            <span className="r-day-sum">
              {totals.n} transaksi · {rp(totals.rev)}
              {totals.voids ? ` · ${totals.voids} batal` : ""}
            </span>
          </span>
        </th>
      </tr>
      {rows.map((t) => (
        <TxRow key={t.id} order={t} onOpen={onOpen} settings={SETTINGS} />
      ))}
    </>
  );
}

function TxRow({
  order: t,
  onOpen,
  settings: SETTINGS,
}: {
  order: OrderDto;
  onOpen: (o: OrderDto) => void;
  settings: CafeSettingsDto;
}) {
  const total = computeTotals(t, SETTINGS).total;
  const st = ORDER_STATUS[t.status];
  return (
    <tr
      className="r-tx"
      tabIndex={0}
      aria-label={`Detail ${t.orderNumber}`}
      onClick={() => onOpen(t)}
      onKeyDown={(e) => e.key === "Enter" && onOpen(t)}
    >
      <td className="c-jam">
        {new Date(t.createdAt).toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        })}
      </td>
      <td>{t.orderNumber}</td>
      <td>{t.source === "guest_qr" ? "QR tamu" : "Kasir"}</td>
      <td>{t.tableNumber ? "Meja " + t.tableNumber : "Bawa pulang"}</td>
      <td className="c-pm">
        {t.paymentMethod === "cash" ? "Tunai" : t.paymentMethod === "qris" ? "QRIS" : "—"}
      </td>
      <td className="l-staf-num c-total">{rp(total)}</td>
      <td className="c-kasir">{t.cashierName ?? "—"}</td>
      <td>
        <span className="l-staf-chip" data-tone={st.tone}>
          {st.label}
        </span>
      </td>
    </tr>
  );
}

/** Drawer detail transaksi ringkas (tugas cetak/struk menyusul). */
function TxDrawer({
  order,
  onClose,
  onPrint,
  settings: SETTINGS,
}: {
  order: OrderDto | null;
  onClose: () => void;
  onPrint: (o: OrderDto) => void;
  settings: CafeSettingsDto;
}) {
  return (
    <Dialog
      open={!!order}
      onClose={onClose}
      kind="drawer"
      labelledBy="riwayat-d-title"
    >
      {order ? (
        <TxDetail order={order} onClose={onClose} onPrint={onPrint} settings={SETTINGS} />
      ) : null}
    </Dialog>
  );
}

function TxDetail({
  order: t,
  onClose,
  onPrint,
  settings: SETTINGS,
}: {
  order: OrderDto;
  onClose: () => void;
  onPrint: (o: OrderDto) => void;
  settings: CafeSettingsDto;
}) {
  const tt = computeTotals(t, SETTINGS);
  const st = ORDER_STATUS[t.status];
  return (
    <>
      <div className="l-staf-dialog-head">
        <div>
          <div className="k-d-title">
            <h2 id="riwayat-d-title">{t.orderNumber}</h2>
            <span className="l-staf-chip" data-tone={st.tone}>
              {st.label}
            </span>
          </div>
          <p>
            {`${t.source === "guest_qr" ? "Pesanan QR tamu" : "Dicatat kasir"} · ${t.tableNumber ? "Meja " + t.tableNumber : "Bawa pulang"}`}
          </p>
        </div>
        <button
          className="l-staf-iconbtn"
          type="button"
          aria-label="Tutup detail"
          onClick={onClose}
        >
          <X aria-hidden="true" />
        </button>
      </div>
      <div className="l-staf-dialog-body">
        <h3 className="k-sec">Item pesanan · {tt.count}</h3>
        <ul className="k-d-items">
          {t.items.map((i, idx) => (
            <li key={`${i.menuId}-${idx}`} className="k-d-item">
              <span className="l-staf-thumb" aria-hidden="true">
                {i.imageUrl}
              </span>
              <div>
                <strong>{i.name}</strong>
                <small>
                  {i.qty} × {rp(i.price)}
                </small>
                {i.note ? <small className="r-muted"> · {i.note}</small> : null}
              </div>
              <span className="l-staf-num" style={{ fontWeight: 600 }}>
                {rp(i.price * i.qty)}
              </span>
            </li>
          ))}
        </ul>
        <div className="k-sum">
          <div>
            <span>Subtotal</span>
            <span>{rp(tt.subtotal)}</span>
          </div>
          {tt.discount > 0 ? (
            <div>
              <span>Diskon</span>
              <span>−{rp(tt.discount)}</span>
            </div>
          ) : null}
          <div>
            <span>Pajak {SETTINGS.taxPercent}%</span>
            <span>{rp(tt.tax)}</span>
          </div>
          <div className="k-sum-total">
            <span>Total</span>
            <span>{rp(tt.total)}</span>
          </div>
        </div>
        <div className="k-paybox" data-paid={isPaid(t) ? "" : undefined}>
          <div>
            <strong>{isPaid(t) ? "Lunas" : "Belum dibayar"}</strong>
            <small>{isPaid(t) ? payDetail(t, SETTINGS) : "Menunggu pembayaran kasir."}</small>
          </div>
        </div>
        {t.cashierName ? (
          <p className="r-muted" style={{ marginTop: "var(--space-3)" }}>
            Kasir: {t.cashierName}
          </p>
        ) : null}
        {t.cancelReason ? (
          <p className="r-muted" style={{ marginTop: "var(--space-3)" }}>
            Alasan batal: {t.cancelReason}
          </p>
        ) : null}
      </div>
      <div className="l-staf-dialog-foot">
        <button className="l-staf-btn" type="button" onClick={onClose}>
          Tutup
        </button>
        <button
          className="l-staf-btn"
          data-variant="primary"
          type="button"
          disabled={!isPaid(t)}
          onClick={() => onPrint(t)}
          title="Kirim struk ke cetak (thermal via driver sistem, atau PDF)"
        >
          {t.printCount
            ? `Cetak ulang (ke-${t.printCount + 1})`
            : "Cetak struk"}
        </button>
      </div>
    </>
  );
}
