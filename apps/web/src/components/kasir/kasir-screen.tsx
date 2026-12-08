"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, BellOff, Plus, RotateCcw, Search, Zap } from "lucide-react";
import { hhmm, rp, rpShort, sameDay, tglPanjang } from "@/lib/domain";
import { useOnline } from "@/lib/use-online";
import {
  computeTotals,
  isActive,
  isPaid,
  type OrderDto,
} from "@/features/kasir/data";
import { SETTINGS } from "@/features/kasir/settings";
import { useToast } from "@/components/fnb/dialog";
import { StafPage } from "@/components/fnb/shell";
import { useOrders } from "@/features/kasir/use-orders";
import {
  ReceiptPaper,
  usePrint,
} from "@/components/fnb/receipt";
import { useNow } from "@/lib/use-now";
import { useSessionUser } from "@/components/fnb/session-context";
import {
  advanceMessage,
  LANES,
  matchesQuery,
  playChime,
  SOURCE_TABS,
  whereLabel,
  type SourceFilter,
} from "@/features/kasir/helpers";
import { CancelDialog } from "./kasir-dialogs";
import { OrderCard } from "./order-card";
import { OrderDrawer, type DrawerAction } from "./order-drawer";

const FRESH_MS = 6000;

// Seperti root.kasirState milik prototipe: filter dan suara bertahan saat
// kembali ke papan dalam sesi browser ini.
const remembered: { source: SourceFilter; q: string; sound: boolean } = {
  source: "ALL",
  q: "",
  sound: true,
};
const remember = (patch: Partial<typeof remembered>) =>
  Object.assign(remembered, patch);

/** Papan kasir live (Plan 2 — data tiruan sampai API server siap). */
export function KasirScreen() {
  const toast = useToast();
  const router = useRouter();
  const now = useNow(20_000) ?? Date.now();
  const online = useOnline();
  const { orders, advance, cancel, simulateQr, reset, refresh, recordPrint } =
    useOrders();
  const print = usePrint();
  const cashierName = useSessionUser().name;
  const [lastSync, setLastSync] = useState<Date | null>(null);

  const [source, setSourceState] = useState<SourceFilter>(remembered.source);
  const [q, setQState] = useState(remembered.q);
  const [sound, setSoundState] = useState(remembered.sound);
  const [openNumber, setOpenNumber] = useState<string | null>(null);
  const [cancelNumber, setCancelNumber] = useState<string | null>(null);
  const [fresh, setFresh] = useState<ReadonlySet<string>>(() => new Set());

  const setSource = (v: SourceFilter) => {
    remember({ source: v });
    setSourceState(v);
  };
  const setQ = (v: string) => {
    remember({ q: v });
    setQState(v);
  };

  /* ----- Notifikasi pesanan baru ----- */
  const soundRef = useRef(sound);
  const audio = useRef<AudioContext | null>(null);
  const freshTimers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const timers = freshTimers.current;
    const chime = audio;
    return () => {
      for (const t of timers) clearTimeout(t);
      void chime.current?.close().catch(() => {});
    };
  }, []);

  /* ----- Sinkron berkala (polling 10 detik saat online) ----- */
  useEffect(() => {
    if (!online) return;
    setLastSync(new Date());
    const t = setInterval(() => {
      refresh();
      setLastSync(new Date());
    }, 10_000);
    return () => clearInterval(t);
  }, [online, refresh]);

  const announce = (o: OrderDto) => {
    setFresh((s) => new Set(s).add(o.orderNumber));
    const t = setTimeout(() => {
      freshTimers.current.delete(t);
      setFresh((s) => {
        const next = new Set(s);
        next.delete(o.orderNumber);
        return next;
      });
    }, FRESH_MS);
    freshTimers.current.add(t);
    toast(`Pesanan baru — ${whereLabel(o)} (${o.orderNumber})`);
    if (soundRef.current) playChime(audio);
  };

  /* ----- Data turunan ----- */
  const active = useMemo(() => orders.filter(isActive), [orders]);
  const stats = useMemo(() => {
    const unpaid = active.filter((o) => !isPaid(o));
    const paidToday = orders.filter(
      (o) => isPaid(o) && sameDay(o.paidAt ?? o.createdAt, now),
    );
    const sum = (list: OrderDto[]) =>
      list.reduce((n, o) => n + computeTotals(o, SETTINGS).total, 0);
    return [
      {
        label: "Pesanan aktif",
        value: String(active.length),
        em: `${active.filter((o) => o.status === "new").length} baru`,
      },
      {
        label: "Belum dibayar",
        value: rp(sum(unpaid)),
        em: `${unpaid.length} pesanan`,
      },
      {
        label: "Lunas hari ini",
        value: String(paidToday.length),
        em: "pesanan",
      },
      {
        label: "Penjualan hari ini",
        value: rpShort(sum(paidToday)),
        em: "",
      },
    ];
  }, [active, orders, now]);

  const visible = active.filter(
    (o) =>
      (source === "ALL" || o.source === source) && matchesQuery(o, q),
  );
  const byNumber = (n: string | null) =>
    (n && orders.find((o) => o.orderNumber === n)) || null;
  const drawerOrder = byNumber(openNumber);
  const cancelOrder = byNumber(cancelNumber);

  /* ----- Aksi ----- */
  function doAdvance(orderNumber: string) {
    advance(orderNumber);
    const after = byNumber(orderNumber);
    if (after) {
      toast(advanceMessage(after));
      if (after.status === "paid") setOpenNumber((c) => (c === orderNumber ? null : c));
    }
  }

  // Pembayaran dan struk ada di layarnya sendiri (/kasir/bayar).
  // Cetak ulang langsung dari papan: struk dirender ke area cetak lalu
  // window.print(); waktu cetak terakhir & jumlah cetak dicatat.
  function printReceipt(orderNumber: string) {
    const o = byNumber(orderNumber);
    if (!o) return;
    print(
      <ReceiptPaper
        order={o}
        settings={SETTINGS}
        cashierFallback={cashierName}
      />,
    );
    recordPrint(orderNumber);
    toast(
      o.printCount
        ? `Struk ${o.orderNumber} dicetak ulang (ke-${o.printCount + 1})`
        : `Struk ${o.orderNumber} dikirim ke cetak`,
    );
  }

  function goPay(orderNumber: string) {
    setOpenNumber(null);
    router.push(`/kasir/bayar?order=${orderNumber}`);
  }

  function onAction(act: DrawerAction, orderNumber: string) {
    if (act === "advance") doAdvance(orderNumber);
    else if (act === "pay") goPay(orderNumber);
    else if (act === "receipt") printReceipt(orderNumber);
    else setCancelNumber(orderNumber);
  }

  function confirmCancel(orderNumber: string, reason: string) {
    cancel(orderNumber, reason);
    setCancelNumber(null);
    setOpenNumber((c) => (c === orderNumber ? null : c));
    toast(`${orderNumber} dibatalkan — ${reason.toLowerCase()}`);
  }

  function doSimulate() {
    const o = simulateQr();
    if (o) announce(o);
  }

  function toggleSound() {
    const next = !sound;
    remember({ sound: next });
    soundRef.current = next;
    setSoundState(next);
    toast(next ? "Suara notifikasi aktif" : "Suara notifikasi dimatikan");
  }

  function resetDemo() {
    reset();
    setFresh(new Set());
    setOpenNumber(null);
    toast("Data demo direset — pesanan contoh dimuat ulang");
  }

  const actions = (
    <>
      <button
        className="l-staf-iconbtn"
        type="button"
        aria-pressed={sound}
        aria-label="Suara notifikasi pesanan baru"
        title="Suara notifikasi"
        onClick={toggleSound}
      >
        {sound ? <Bell aria-hidden="true" /> : <BellOff aria-hidden="true" />}
      </button>
      <button
        className="l-staf-btn"
        type="button"
        title="Demo: kirim pesanan QR tamu tiruan"
        onClick={doSimulate}
      >
        <Zap aria-hidden="true" />
        Simulasi pesanan QR
      </button>
      <button
        className="l-staf-btn"
        type="button"
        title="Demo: muat ulang data contoh"
        onClick={resetDemo}
      >
        <RotateCcw aria-hidden="true" />
        Reset data demo
      </button>
      <button
        className="l-staf-btn"
        data-variant="primary"
        type="button"
        onClick={() => router.push("/kasir/manual")}
      >
        <Plus aria-hidden="true" />
        Pesanan manual
      </button>
    </>
  );

  return (
    <StafPage id="kasir" title="Pesanan" actions={actions}>
      <main aria-label="Pesanan" className="p-kasir">
        {!online ? (
          <div className="l-staf-alert" data-tone="warning" role="alert">
            <strong>Terputus.</strong> Menampilkan data terakhir di perangkat
            ini — perubahan tetap disimpan lokal dan disinkronkan saat koneksi
            kembali.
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
          <span>{`${tglPanjang(now)} · ${hhmm(now)} · Kasir: ${cashierName}`}</span>
          {online ? (
            <span className="l-staf-chip" data-tone="positive">
              Tersambung · diperbarui {lastSync ? hhmm(lastSync) : "—"}
            </span>
          ) : (
            <span className="l-staf-chip" data-tone="danger">
              Terputus
            </span>
          )}
          <span className="l-staf-chip" data-tone="plain">
            Demo: pesanan QR tiruan lewat tombol Simulasi
          </span>
        </div>

        <section className="k-stats" aria-label="Ringkasan hari ini">
          {stats.map((s) => (
            <div key={s.label} className="l-staf-metric">
              <span>{s.label}</span>
              <strong>
                {s.value}
                {s.em ? <em>{s.em}</em> : null}
              </strong>
            </div>
          ))}
        </section>

        <div className="k-toolbar">
          <div
            className="l-staf-seg"
            role="tablist"
            aria-label="Sumber pesanan"
          >
            {SOURCE_TABS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={source === key}
                onClick={() => setSource(key)}
              >
                {label}
                <small>
                  {
                    active.filter(
                      (o) => key === "ALL" || o.source === key,
                    ).length
                  }
                </small>
              </button>
            ))}
          </div>
          <label className="l-staf-search">
            <Search aria-hidden="true" />
            <input
              type="search"
              placeholder="Cari no. pesanan, meja, atau menu"
              aria-label="Cari pesanan"
              autoComplete="off"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
        </div>

        <div className="k-board" aria-live="polite">
          {LANES.map((lane) => {
            const list = visible
              .filter((o) => o.status === lane.key)
              .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
            return (
              <section
                key={lane.key}
                className="k-lane"
                aria-labelledby={`kasir-lane-${lane.key}`}
              >
                <header className="k-lane-head">
                  <h2 id={`kasir-lane-${lane.key}`}>{lane.title}</h2>
                  <span
                    className="l-staf-chip"
                    data-tone={
                      lane.key === "new" && list.length ? "accent" : "plain"
                    }
                  >
                    {list.length}
                  </span>
                </header>
                <div className="k-lane-body">
                  {list.length ? (
                    list.map((o) => (
                      <OrderCard
                        key={o.id}
                        order={o}
                        settings={SETTINGS}
                        now={now}
                        fresh={fresh.has(o.orderNumber)}
                        onOpen={setOpenNumber}
                        onAction={onAction}
                      />
                    ))
                  ) : (
                    <div className="k-lane-empty">
                      {q ? "Tidak ada yang cocok" : lane.empty}
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>

        <OrderDrawer
          order={drawerOrder}
          settings={SETTINGS}
          now={now}
          onClose={() => setOpenNumber(null)}
          onAction={onAction}
        />
        <CancelDialog
          order={cancelOrder}
          settings={SETTINGS}
          onClose={() => setCancelNumber(null)}
          onConfirm={confirmCancel}
        />
      </main>
    </StafPage>
  );
}
