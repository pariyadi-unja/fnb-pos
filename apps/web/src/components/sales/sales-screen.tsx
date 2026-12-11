"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarRange, TrendingDown, TrendingUp } from "lucide-react";
import { rp, rpShort } from "@/lib/domain";
import { StafPage } from "@/components/fnb/shell";
import { useOrders } from "@/features/kasir/use-orders";
import { useNow } from "@/lib/use-now";
import {
  busiestHour,
  chartBuckets,
  customBounds,
  customDayBuckets,
  hourDistribution,
  metrics,
  percentChange,
  period,
  RANGE,
  sod,
  synthHistory,
  type Bucket,
} from "@/features/sales/aggregate";

type RangeKey = "today" | "7d" | "30d" | "custom";
type ChartMetric = "rev" | "cnt";
type TopSort = "qty" | "rev";

const RANGE_TABS: [Exclude<RangeKey, "custom">, string][] = [
  ["today", "Hari ini"],
  ["7d", "7 hari"],
  ["30d", "30 hari"],
];

/** Laporan owner (Plan 4): menu terlaris, jam tersibuk, perbandingan antarhari. */
export function SalesScreen() {
  const now = useNow(60_000) ?? Date.now();
  const { orders } = useOrders();
  const [range, setRange] = useState<RangeKey>("today");
  const [metric, setMetric] = useState<ChartMetric>("rev");
  const [topSort, setTopSort] = useState<TopSort>("qty");
  const [from, setFrom] = useState(() => isoDate(Date.now() - 6 * 86400e3));
  const [to, setTo] = useState(() => isoDate(Date.now()));

  const history = useMemo(
    () => synthHistory(30, sod(now)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sod(now)],
  );
  const all = useMemo(() => [...orders, ...history], [orders, history]);

  const { cur, prev, label } = useMemo(() => {
    if (range === "custom") {
      const b = customBounds(from, to, now);
      const sel = all.filter((o) => {
        const at = Date.parse(o.createdAt);
        return at >= b.start && at <= b.end;
      });
      return {
        cur: sel,
        prev: null,
        label: `${from || "…"} s.d. ${to || "…"}`,
      };
    }
    const p = period(range, now);
    const sel = all.filter((o) => {
      const at = Date.parse(o.createdAt);
      return at >= p.start && at <= p.end;
    });
    const before = all.filter((o) => {
      const at = Date.parse(o.createdAt);
      return at >= p.prev.start && at <= p.prev.end;
    });
    return {
      cur: sel,
      prev: before,
      label: range === "today" ? "Hari ini" : RANGE[range].label,
    };
  }, [all, range, now, from, to]);

  // Batas rentang untuk ringkasan promo/member.
  const { rangeStart, rangeEnd } = useMemo(() => {
    if (range === "custom") {
      const b = customBounds(from, to, now);
      return { rangeStart: b.start, rangeEnd: b.end };
    }
    const p = period(range, now);
    return { rangeStart: p.start, rangeEnd: p.end };
  }, [range, now, from, to]);

  const m = useMemo(() => metrics(cur), [cur]);
  const mPrev = useMemo(() => (prev ? metrics(prev) : null), [prev]);
  const hours = useMemo(() => hourDistribution(cur), [cur]);
  const busy = busiestHour(hours);
  const buckets = useMemo(
    () =>
      range === "custom"
        ? customDayBuckets(all, from, to, now)
        : chartBuckets(all, range, now),
    [all, range, now, from, to],
  );

  const delta = (curV: number, prevV: number) => {
    const text = percentChange(curV, prevV);
    const pct = prevV ? ((curV - prevV) / prevV) * 100 : 0;
    return { text, dir: text === null ? "" : pct > 0 ? "up" : pct < 0 ? "down" : "flat" };
  };
  const revDelta = mPrev ? delta(m.rev, mPrev.rev) : null;
  const cntDelta = mPrev ? delta(m.cnt, mPrev.cnt) : null;
  const avgDelta = mPrev ? delta(m.avg, mPrev.cnt ? m.avg : m.avg) : null;

  const payTotal = m.pay.cash.amt + m.pay.qris.amt;
  const cashPct = payTotal ? Math.round((m.pay.cash.amt / payTotal) * 100) : 0;
  const srcTotal = m.src.guestQr.n + m.src.cashier.n;
  const srcQrPct = srcTotal ? Math.round((m.src.guestQr.n / srcTotal) * 100) : 0;
  const top = [...m.top].sort((a, b) => b[topSort] - a[topSort]).slice(0, 8);

  // Ringkasan promo & member baru dari database (rentang terpilih).
  const [ps, setPs] = useState<{
    used: { promo: { id: string; name: string; code: string | null; minSpend: number }; count: number; totalDiscount: number }[];
    count: number;
    totalDiscount: number;
    newMembers: number;
  }>({ used: [], count: 0, totalDiscount: 0, newMembers: 0 });
  useEffect(() => {
    let alive = true;
    void fetch(
      `/api/promos/usage?from=${new Date(rangeStart).toISOString()}&to=${new Date(rangeEnd).toISOString()}`,
      { cache: "no-store" },
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (alive && d) setPs(d);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [rangeStart, rangeEnd]);

  return (
    <StafPage id="sales" title="Laporan Penjualan">
      <main aria-label="Laporan penjualan" className="p-sales">
        {/* Filter periode */}
        <div className="l-staf-seg" role="tablist" aria-label="Periode laporan">
          {RANGE_TABS.map(([k, l]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={range === k}
              onClick={() => setRange(k)}
            >
              {l}
            </button>
          ))}
          <button
            type="button"
            role="tab"
            aria-selected={range === "custom"}
            onClick={() => setRange("custom")}
          >
            Rentang tanggal
          </button>
        </div>
        {range === "custom" ? (
          <div className="s-daterange">
            <label className="l-staf-field">
              <span className="l-staf-label-text">Dari</span>
              <input
                className="l-staf-input"
                type="date"
                value={from}
                max={to}
                onChange={(e) => setFrom(e.target.value)}
              />
            </label>
            <label className="l-staf-field">
              <span className="l-staf-label-text">Sampai</span>
              <input
                className="l-staf-input"
                type="date"
                value={to}
                min={from}
                max={isoDate(now)}
                onChange={(e) => setTo(e.target.value)}
              />
            </label>
          </div>
        ) : null}
        <div className="k-context">
          <span>
            <CalendarRange aria-hidden="true" />
            {label} · {m.cnt} transaksi
          </span>
        </div>

        {/* KPI */}
        <section className="s-metrics" aria-label="Ringkasan periode">
          <MetricCard
            label="Penjualan"
            value={rpShort(m.rev)}
            delta={revDelta}
          />
          <MetricCard
            label="Jumlah pesanan"
            value={String(m.cnt)}
            delta={cntDelta}
          />
          <MetricCard
            label="Rata-rata / pesanan"
            value={rp(Math.round(m.avg))}
            delta={avgDelta}
          />
          <div className="l-staf-metric">
            <span>Jam tersibuk</span>
            <strong>
              {busy ? `${String(busy.h).padStart(2, "0")}.00` : "—"}
            </strong>
            <small>
              {busy
                ? `${busy.cnt} pesanan · ${rpShort(busy.rev)}`
                : "Belum ada penjualan"}
            </small>
          </div>
        </section>

        <div className="s-grid">
          {/* Grafik */}
          <section className="l-staf-card" aria-label="Grafik penjualan">
            <div className="l-staf-card-head">
              <div>
                <h2>
                  {range === "today"
                    ? "Penjualan per jam hari ini"
                    : range === "custom"
                      ? "Penjualan per hari (rentang terpilih)"
                      : `Penjualan per hari · ${RANGE[range].label.toLowerCase()}`}
                </h2>
                <p>
                  Batang oranye = nilai terbesar; pilih ukuran di kanan atas
                  kartu.
                </p>
              </div>
              <div className="l-staf-seg" role="group" aria-label="Ukuran grafik">
                {(
                  [
                    ["rev", "Omzet"],
                    ["cnt", "Pesanan"],
                  ] as [ChartMetric, string][]
                ).map(([v, l]) => (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={metric === v}
                    onClick={() => setMetric(v)}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <div className="l-staf-card-body">
              <SalesChart buckets={buckets} metric={metric} />
            </div>
          </section>

          {/* Metode pembayaran */}
          <section className="l-staf-card" aria-label="Metode pembayaran">
            <div className="l-staf-card-head">
              <div>
                <h2>Metode pembayaran</h2>
                <p>Omzet per metode pada periode ini.</p>
              </div>
            </div>
            <div className="l-staf-card-body">
              <div className="s-pay">
                <div
                  className="s-pay-track"
                  role="img"
                  aria-label={`Tunai ${cashPct}%, QRIS ${100 - cashPct}%`}
                >
                  <i data-part="cash" style={{ width: `${cashPct}%` }} />
                  <i data-part="qris" style={{ width: `${100 - cashPct}%` }} />
                </div>
                <div className="s-pay-row">
                  <span>
                    <i className="s-pay-dot" data-part="cash" aria-hidden="true" />
                    Tunai · {m.pay.cash.n} pesanan
                  </span>
                  <strong>{rp(m.pay.cash.amt)}</strong>
                </div>
                <div className="s-pay-row">
                  <span>
                    <i className="s-pay-dot" data-part="qris" aria-hidden="true" />
                    QRIS · {m.pay.qris.n} pesanan
                  </span>
                  <strong>{rp(m.pay.qris.amt)}</strong>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Menu terlaris */}
        <section className="l-staf-card" aria-label="Menu terlaris">
          <div className="l-staf-card-head">
            <div>
              <h2>Menu terlaris</h2>
              <p>Peringkat menu pada periode terpilih.</p>
            </div>
            <div className="l-staf-seg" role="group" aria-label="Urutkan berdasarkan">
              {(
                [
                  ["qty", "Terjual"],
                  ["rev", "Omzet"],
                ] as [TopSort, string][]
              ).map(([v, l]) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={topSort === v}
                  onClick={() => setTopSort(v)}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div className="l-staf-card-body">
            <div className="s-top">
              {top.map((t, i) => (
                <div key={t.id} className="s-top-row">
                  <span className="l-staf-thumb" aria-hidden="true">
                    {t.emoji}
                  </span>
                  <div>
                    <strong>
                      {i + 1}. {t.name}
                    </strong>
                    <small>
                      {rp(t.rev)}
                      {topSort === "rev" ? ` · ${t.qty} terjual` : ""}
                    </small>
                  </div>
                  <span className="s-top-qty">
                    {topSort === "qty" ? `${t.qty}×` : rp(t.rev)}
                  </span>
                </div>
              ))}
              {!top.length ? (
                <p className="l-staf-hint">
                  Belum ada penjualan pada periode ini.
                </p>
              ) : null}
            </div>
          </div>
        </section>

        {/* Sumber pesanan */}
        <section className="l-staf-card" aria-label="Sumber pesanan">
          <div className="l-staf-card-head">
            <div>
              <h2>Sumber pesanan</h2>
              <p>QR Tamu dari meja dibanding pencatatan kasir.</p>
            </div>
          </div>
          <div className="l-staf-card-body">
            <div className="s-pay">
              <div
                className="s-pay-track"
                role="img"
                aria-label={`QR Tamu ${srcQrPct}%, Kasir ${100 - srcQrPct}%`}
              >
                <i data-part="cash" style={{ width: `${srcQrPct}%` }} />
                <i data-part="qris" style={{ width: `${100 - srcQrPct}%` }} />
              </div>
              <div className="s-pay-row">
                <span>
                  <i className="s-pay-dot" data-part="cash" aria-hidden="true" />
                  QR Tamu · {m.src.guestQr.n} pesanan
                </span>
                <strong>{rp(m.src.guestQr.amt)}</strong>
              </div>
              <div className="s-pay-row">
                <span>
                  <i className="s-pay-dot" data-part="qris" aria-hidden="true" />
                  Kasir · {m.src.cashier.n} pesanan
                </span>
                <strong>{rp(m.src.cashier.amt)}</strong>
              </div>
            </div>
          </div>
        </section>

        {/* Promo & member */}
        <section className="l-staf-card" aria-label="Ringkasan promo dan member">
          <div className="l-staf-card-head">
            <div>
              <h2>Promo &amp; member</h2>
              <p>Pemakaian promo dan member baru pada periode ini.</p>
            </div>
            <span className="l-staf-chip" data-tone="plain">
              {ps.count} pemakaian
            </span>
          </div>
          <div className="l-staf-card-body">
            <div className="s-top">
              {ps.used.slice(0, 3).map((u) => (
                <div key={u.promo.id} className="s-top-row">
                  <span className="l-staf-thumb" aria-hidden="true">
                    🎟️
                  </span>
                  <div>
                    <strong>
                      {u.promo.name}
                      {u.promo.code ? ` · ${u.promo.code}` : ""}
                    </strong>
                    <small>{`${u.count}× terpakai · min. ${rp(u.promo.minSpend)}`}</small>
                  </div>
                  <span className="s-top-qty">−{rp(u.totalDiscount)}</span>
                </div>
              ))}
              {!ps.used.length ? (
                <p className="l-staf-hint">
                  Belum ada promo yang terpakai pada periode ini.
                </p>
              ) : null}
              <div className="s-pay-row" style={{ marginTop: "var(--space-3)" }}>
                <span>Total potongan promo</span>
                <strong>−{rp(ps.totalDiscount)}</strong>
              </div>
              <div className="s-pay-row">
                <span>Member baru pada periode ini</span>
                <strong>{ps.newMembers}</strong>
              </div>
            </div>
            <p className="l-staf-hint" style={{ marginTop: "var(--space-3)" }}>
              Kelola promo di menu <b>Promo</b>; aturan poin diatur owner.
            </p>
          </div>
        </section>
      </main>
    </StafPage>
  );
}

function MetricCard({
  label,
  value,
  delta,
}: {
  label: string;
  value: string;
  delta?: { text: string | null; dir: string } | null;
}) {
  return (
    <div className="l-staf-metric">
      <span>{label}</span>
      <strong>
        {value}
        {delta?.text ? (
          <em className="s-delta" data-dir={delta.dir}>
            {delta.dir === "up" ? (
              <TrendingUp aria-hidden="true" />
            ) : delta.dir === "down" ? (
              <TrendingDown aria-hidden="true" />
            ) : null}
            {delta.text}
          </em>
        ) : null}
      </strong>
    </div>
  );
}

/** Batang sederhana (CSS): tinggi proporsional terhadap nilai terbesar. */
function SalesChart({
  buckets,
  metric,
}: {
  buckets: Bucket[];
  metric: "rev" | "cnt";
}) {
  const valid = buckets.filter((b) => !b.future);
  const max = Math.max(1, ...valid.map((b) => b[metric]));
  const best = valid.reduce<Bucket | null>(
    (a, b) => (a == null || b[metric] > a[metric] ? b : a),
    null,
  );
  return (
    <div className="s-chart" role="img" aria-label="Grafik penjualan">
      {buckets.map((b) => (
        <div
          key={b.label}
          className="s-bar"
          title={`${b.title} · ${rp(b.rev)} · ${b.cnt} pesanan`}
          data-hot={
            best && !b.future && b[metric] === best[metric] && b[metric] > 0
              ? ""
              : undefined
          }
          data-future={b.future ? "" : undefined}
        >
          <i style={{ height: `${Math.max(1, (b[metric] / max) * 100)}%` }} />
          <small>{b.label}</small>
        </div>
      ))}
    </div>
  );
}

const isoDate = (t: number) =>
  new Date(t)
    .toLocaleDateString("sv-SE", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
