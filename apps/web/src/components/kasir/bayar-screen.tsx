"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Banknote,
  ChevronLeft,
  CircleCheck,
  Clock,
  QrCode,
  Receipt,
  StickyNote,
} from "lucide-react";
import { ago, hhmm, rp } from "@/lib/domain";
import { useToast } from "@/components/fnb/dialog";
import { StafPage } from "@/components/fnb/shell";
import { useOrders } from "@/features/kasir/use-orders";
import {
  ReceiptPaper,
  usePrint,
  type PaperMm,
} from "@/components/fnb/receipt";
import { useNow } from "@/lib/use-now";
import {
  computeTotals,
  isPaid,
  isActive,
  type CafeSettingsDto,
  type OrderDto,
  type PayMethod,
} from "@/features/kasir/data";
import { useSettings } from "@/features/kasir/use-settings";
import { useSessionUser } from "@/components/fnb/session-context";
import { srcLabel, whereLabel } from "@/features/kasir/helpers";

const TITLE = "Terima Pembayaran";

/** Halaman pembayaran (Plan 3): tunai dengan kembalian / QRIS manual. */
export function BayarScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();
  const now = useNow(30_000) ?? Date.now();
  const { orders, pay, recordPrint } = useOrders();
  const cashierName = useSessionUser().name;
  const SETTINGS = useSettings();

  const target = params.get("order");
  const unpaid = useMemo(
    () =>
      orders
        .filter((o) => isActive(o) && !isPaid(o))
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [orders],
  );

  const [selected, setSelected] = useState<string | null>(target ?? unpaid[0]?.orderNumber ?? null);
  const order =
    orders.find((o) => o.orderNumber === (target ?? selected)) ?? null;

  return (
    <StafPage
      id="kasir-bayar"
      title={TITLE}
      actions={
        <Link className="l-staf-btn" href="/kasir">
          <ChevronLeft aria-hidden="true" />
          Kembali ke papan
        </Link>
      }
    >
      <main aria-label={TITLE} className="p-kasir-bayar">
        <div className="b-left">
          {!order ? (
            <section className="l-staf-card b-empty" aria-label="Tidak ada pesanan">
              <div className="l-staf-empty">
                <Receipt aria-hidden="true" />
                <strong>Tidak ada pesanan untuk dibayar</strong>
                <span>
                  Pilih pesanan di bawah, atau kembali ke papan untuk mengambil
                  pesanan baru.
                </span>
                <div className="b-empty-actions">
                  <Link className="l-staf-btn" data-variant="primary" href="/kasir">
                    Buka papan pesanan
                  </Link>
                </div>
              </div>
            </section>
          ) : (
            <>
              <OrderDetail order={order} now={now} settings={SETTINGS} />
              <PickQueue
                list={unpaid}
                active={order.orderNumber}
                onPick={setSelected}
                settings={SETTINGS}
              />
            </>
          )}
        </div>

        <PayPanel
          order={order}
          cashierName={cashierName}
          settings={SETTINGS}
          onPaid={(receipt) => {
            toast(`Lunas — struk ${receipt} dibuat`);
            router.push(`/kasir/bayar?order=${order?.orderNumber ?? ""}`);
          }}
        />
      </main>
    </StafPage>
  );
}

/* ---------- Rincian pesanan ---------- */

function OrderDetail({ order: o, now, settings }: { order: OrderDto; now: number; settings: CafeSettingsDto }) {
  const t = computeTotals(o, settings);
  return (
    <section className="l-staf-card" aria-label="Rincian pesanan">
      <div className="l-staf-card-head">
        <div>
          <div className="b-title">
            <h2>{whereLabel(o)}</h2>
            <span className="l-staf-chip" data-tone={isPaid(o) ? "positive" : "warning"}>
              {isPaid(o) ? "Lunas" : "Belum bayar"}
            </span>
          </div>
          <p>{`${o.orderNumber} · ${srcLabel(o)} · masuk ${hhmm(o.createdAt)} (${ago(o.createdAt, now)})`}</p>
        </div>
      </div>
      <div className="l-staf-card-body">
        <ul className="b-items">
          {o.items.map((i, idx) => (
            <li key={`${i.menuId}-${idx}`} className="b-item">
              <span className="l-staf-thumb" aria-hidden="true">
                {i.imageUrl}
              </span>
              <div>
                <strong>{i.name}</strong>
                <small>
                  {i.qty} × {rp(i.price)}
                </small>
                {i.note ? (
                  <span className="b-note">
                    <StickyNote aria-hidden="true" style={{ fontSize: 12 }} />
                    {i.note}
                  </span>
                ) : null}
              </div>
              <span className="l-staf-num">{rp(i.price * i.qty)}</span>
            </li>
          ))}
        </ul>
        <div className="b-sum">
          <div>
            <span>Subtotal</span>
            <span>{rp(t.subtotal)}</span>
          </div>
          {t.discount > 0 ? (
            <div>
              <span>Diskon</span>
              <span>−{rp(t.discount)}</span>
            </div>
          ) : null}
          <div>
            <span>Pajak {settings.taxPercent}%</span>
            <span>{rp(t.tax)}</span>
          </div>
          {t.serviceCharge > 0 ? (
            <div>
              <span>Layanan {settings.servicePercent}%</span>
              <span>{rp(t.serviceCharge)}</span>
            </div>
          ) : null}
          <div className="b-sum-total">
            <span>Total</span>
            <span>{rp(t.total)}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Antrean pesanan belum lunas untuk dipilih. */
function PickQueue({
  list,
  active,
  onPick,
  settings,
}: {
  list: OrderDto[];
  active: string;
  onPick: (n: string) => void;
  settings: CafeSettingsDto;
}) {
  return (
    <section className="l-staf-card b-queue" aria-label="Pesanan menunggu bayar">
      <div className="l-staf-card-head">
        <div>
          <h2>Pesanan menunggu bayar</h2>
          <p>{list.length} pesanan</p>
        </div>
      </div>
      <div className="l-staf-card-body">
        {list.length ? (
          <ul className="b-orders">
            {list.map((o) => {
              const t = computeTotals(o, settings);
              return (
                <li key={o.id}>
                  <button
                    type="button"
                    className="b-ord"
                    aria-pressed={o.orderNumber === active}
                    onClick={() => onPick(o.orderNumber)}
                  >
                    <span className="b-ord-top">
                      <strong>{whereLabel(o)}</strong>
                      <span className="b-ord-time">
                        <Clock aria-hidden="true" style={{ fontSize: 12 }} />
                        {hhmm(o.createdAt)}
                      </span>
                    </span>
                    <span className="b-ord-meta">{`${o.orderNumber} · ${srcLabel(o)}`}</span>
                    <span className="b-ord-bot">
                      <span className="b-ord-total">{rp(t.total)}</span>
                      <span className="l-staf-chip" data-tone="warning">
                        Belum bayar
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="b-none">
            <CircleCheck aria-hidden="true" />
            Semua pesanan sudah lunas — kerja bagus!
          </div>
        )}
      </div>
    </section>
  );
}

/* ---------- Panel pembayaran ---------- */

const QUICK = [50000, 100000, 200000];

function PayPanel({
  order,
  cashierName,
  onPaid,
  settings: SETTINGS,
}: {
  order: OrderDto | null;
  cashierName: string;
  settings: CafeSettingsDto;
  /** Dipanggil setelah pembayaran tersimpan, dengan nomor struk. */
  onPaid: (receiptNumber: string) => void;
}) {
  const toast = useToast();
  const print = usePrint();
  const { pay, recordPrint } = useOrders();
  const [method, setMethod] = useState<PayMethod>("cash");
  const [paper, setPaper] = useState<PaperMm>("80");
  // Potongan: satu sumber saja (promo / poin / manual) — divalidasi server.
  const [discKind, setDiscKind] = useState<"none" | "promo" | "points" | "manual">("none");
  const [promoId, setPromoId] = useState("");
  const [promos, setPromos] = useState<{ id: string; name: string }[]>([]);
  const [points, setPoints] = useState("");
  const [manualDisc, setManualDisc] = useState("");
  const [balance, setBalance] = useState<number | null>(null);
  const memberPhone = order?.memberPhone ?? null;

  useEffect(() => {
    if (!order) return;
    void fetch("/api/promos", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { promos?: { id: string; name: string; isActive: boolean }[] } | null) => {
        setPromos((d?.promos ?? []).filter((p) => p.isActive));
      })
      .catch(() => undefined);
    setDiscKind("none");
    setPromoId("");
    setPoints("");
    setManualDisc("");
    setBalance(null);
  }, [order?.orderNumber]);

  // Saldo poin member (dari riwayat member di server).
  useEffect(() => {
    if (!memberPhone || discKind !== "points") return;
    let alive = true;
    void fetch("/api/members", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { members?: { phone: string; points: number }[] } | null) => {
        if (alive) {
          const m = (d?.members ?? []).find((x) => x.phone === memberPhone);
          setBalance(m?.points ?? 0);
        }
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [memberPhone, discKind]);
  const [received, setReceived] = useState("");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);

  if (!order) {
    return (
      <aside className="b-pay">
        <section className="l-staf-card" aria-label="Pembayaran">
          <div className="l-staf-card-body l-staf-empty">
            <Banknote aria-hidden="true" />
            <span>Pilih pesanan untuk memulai pembayaran.</span>
          </div>
        </section>
      </aside>
    );
  }

  // Sudah lunas: tampilkan sukses + pratinjau struk.
  if (isPaid(order)) {
    const t = computeTotals(order, SETTINGS);
    return (
      <aside className="b-pay">
        <section className="l-staf-card" aria-label="Pembayaran selesai">
          <div className="l-staf-card-body">
            <div className="b-paid">
              <CircleCheck aria-hidden="true" />
              <strong>{rp(t.total)} diterima</strong>
              <span>
                {`Struk ${order.receiptNumber ?? "-"} · ${hhmm(order.paidAt ?? Date.now())}`}
              </span>
            </div>
            <div className="b-paidline">
              <Receipt aria-hidden="true" />
              <div>
                <strong>{order.orderNumber} · {whereLabel(order)}</strong>
                <small>
                  {order.paymentMethod === "cash"
                    ? `Tunai · diterima ${rp(order.paidAmount ?? t.total)} · kembalian ${rp((order.paidAmount ?? t.total) - t.total)}`
                    : "QRIS · ditandai lunas kasir"}
                </small>
              </div>
            </div>
            <div className="b-paper">
              <ReceiptPaper order={order} settings={SETTINGS} cashierFallback={cashierName} paper={paper} />
            </div>
            <div className="b-rc-actions">
              <div className="b-rc-row">
                <div
                  className="l-staf-seg"
                  role="group"
                  aria-label="Lebar kertas thermal"
                >
                  {(["58", "80"] as PaperMm[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      aria-pressed={paper === p}
                      onClick={() => setPaper(p)}
                    >
                      {p} mm
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="l-staf-btn"
                  data-variant="primary"
                  onClick={() => {
                    print(<ReceiptPaper order={order} settings={SETTINGS} cashierFallback={cashierName} paper={paper} />);
                    recordPrint(order.orderNumber);
                    toast(
                      order.printCount
                        ? `Struk dicetak ulang (ke-${order.printCount + 1})`
                        : "Struk dikirim ke cetak — waktu cetak dicatat",
                    );
                  }}
                >
                  <Receipt aria-hidden="true" style={{ fontSize: 16 }} />
                  {order.printCount ? "Cetak ulang" : "Cetak struk"}
                  <small>
                    {order.printCount
                      ? `terakhir ${order.receiptPrintedAt ? hhmm(order.receiptPrintedAt) : "-"}`
                      : "thermal 58/80 mm"}
                  </small>
                </button>
                <button
                  type="button"
                  className="l-staf-btn"
                  onClick={() => {
                    print(<ReceiptPaper order={order} settings={SETTINGS} cashierFallback={cashierName} paper={paper} />);
                    recordPrint(order.orderNumber);
                  }}
                  title="Buka dialog cetak dan pilih 'Simpan sebagai PDF'"
                >
                  Simpan PDF
                </button>
              </div>
              <div className="b-rc-row">
                <Link className="l-staf-btn" href="/kasir">
                  <ChevronLeft aria-hidden="true" style={{ fontSize: 16 }} />
                  Kembali ke papan
                </Link>
                <button
                  type="button"
                  className="l-staf-btn"
                  onClick={() => {
                    setReceived("");
                    setReference("");
                  }}
                >
                  Bayar pesanan lain
                </button>
              </div>
            </div>
          </div>
        </section>
      </aside>
    );
  }

  // Belum lunas: form pembayaran.
  const t = computeTotals(order, SETTINGS);
  const receivedN = Number(received) || 0;
  const change = receivedN - t.total;
  const short = method === "cash" && receivedN > 0 && change < 0;
  const canConfirm =
    method === "qris" ? true : receivedN >= t.total;
  const setExact = () => setReceived(String(t.total));

  async function confirm() {
    if (!canConfirm || !order) return;
    setBusy(true);
    // Server memvalidasi nominal & membuat nomor struk unik.
    const manual = Number(manualDisc) || 0;
    const selection =
      discKind === "promo" && promoId
        ? ({ kind: "promo", promoId } as const)
        : discKind === "points" && Number(points) > 0
          ? ({ kind: "points", points: Number(points) } as const)
          : manual > 0
            ? ({ kind: "none" } as const) // manual ditangani bawah via discount field
            : ({ kind: "none" } as const);
    const receipt = await pay(
      order.orderNumber,
      method,
      method === "cash" ? receivedN : t.total,
      selection,
      manual,
    );
    setBusy(false);
    if (receipt) {
      onPaid(receipt);
    } else {
      toast("Pembayaran gagal — coba lagi.");
    }
  }

  return (
    <aside className="b-pay">
      <section className="l-staf-card" aria-label="Panel pembayaran">
        <div className="l-staf-card-head">
          <div>
            <h2>Bayar {order.orderNumber}</h2>
            <p>{whereLabel(order)} · {srcLabel(order)}</p>
          </div>
        </div>
        <div className="l-staf-card-body">
          <div className="b-paytotal">
            <span>Total tagihan</span>
            <strong>{rp(t.total)}</strong>
          </div>
          <div className="b-panel">
            <fieldset className="b-methods">
              <legend>Metode pembayaran</legend>
              {(
                [
                  ["cash", "Tunai", Banknote],
                  ["qris", "QRIS", QrCode],
                ] as [PayMethod, string, typeof Banknote][]
              ).map(([v, label, Icon]) => (
                <label key={v} className="b-method">
                  <input
                    type="radio"
                    name="pay-method"
                    value={v}
                    checked={method === v}
                    onChange={() => {
                      setMethod(v);
                      setReceived("");
                    }}
                  />
                  <Icon aria-hidden="true" />
                  {label}
                </label>
              ))}
            </fieldset>

            {method === "cash" ? (
              <>
                <label className="l-staf-field">
                  <span className="l-staf-label-text">Uang diterima</span>
                  <div className="l-staf-affix">
                    <span>Rp</span>
                    <input
                      inputMode="numeric"
                      value={received}
                      onChange={(e) =>
                        setReceived(e.target.value.replace(/[^\d]/g, ""))
                      }
                      placeholder="0"
                      aria-label="Uang diterima"
                    />
                  </div>
                </label>
                <div className="b-quick" role="group" aria-label="Nominal cepat">
                  <button
                    type="button"
                    className="l-staf-btn"
                    onClick={setExact}
                  >
                    Uang pas
                  </button>
                  {QUICK.map((n) => (
                    <button
                      key={n}
                      type="button"
                      className="l-staf-btn"
                      onClick={() => setReceived(String(n))}
                    >
                      {n / 1000} rb
                    </button>
                  ))}
                </div>
                <div
                  className="b-change"
                  data-state={
                    receivedN <= 0 ? undefined : short ? "short" : "ok"
                  }
                  aria-live="polite"
                >
                  <span>{short ? "Uang kurang" : "Kembalian"}</span>
                  <strong>
                    {receivedN <= 0
                      ? "—"
                      : rp(Math.abs(change))}
                  </strong>
                </div>
              </>
            ) : (
              <label className="l-staf-field">
                <span className="l-staf-label-text">Referensi QRIS (opsional)</span>
                <input
                  className="l-staf-input"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="ID transaksi dari aplikasi pembayaran"
                />
                <p className="l-staf-hint">
                  QRIS ditandai lunas oleh kasir setelah pembayaran diterima di
                  luar aplikasi.
                </p>
              </label>
            )}

            {memberPhone || promos.length ? (
              <div className="b-disc">
                <span className="l-staf-label-text">Potongan (pilih satu)</span>
                <div className="l-staf-seg" role="group" aria-label="Sumber potongan">
                  {(
                    [
                      ["none", "Tanpa"],
                      ["promo", "Promo"],
                      ["points", "Poin"],
                      ["manual", "Manual"],
                    ] as const
                  ).map(([v, l]) => (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={discKind === v}
                      onClick={() => setDiscKind(v)}
                    >
                      {l}
                    </button>
                  ))}
                </div>
                {discKind === "promo" ? (
                  <select
                    className="l-staf-select"
                    value={promoId}
                    onChange={(e) => setPromoId(e.target.value)}
                    aria-label="Pilih promo"
                  >
                    <option value="">Pilih promo…</option>
                    {promos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                ) : null}
                {discKind === "points" ? (
                  <div className="l-staf-affix">
                    <span>Poin</span>
                    <input
                      inputMode="numeric"
                      value={points}
                      onChange={(e) => setPoints(e.target.value.replace(/\D/g, ""))}
                      placeholder={balance != null ? `saldo ${balance}` : "0"}
                      aria-label="Poin ditukar"
                    />
                  </div>
                ) : null}
                {discKind === "manual" ? (
                  <div className="l-staf-affix">
                    <span>Rp</span>
                    <input
                      inputMode="numeric"
                      value={manualDisc}
                      onChange={(e) =>
                        setManualDisc(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder="0"
                      aria-label="Diskon manual"
                    />
                  </div>
                ) : null}
                <p className="l-staf-hint">
                  Satu sumber potongan per pesanan; promo &amp; poin tidak bisa
                  digabung dengan diskon manual.
                </p>
              </div>
            ) : null}

            <button
              type="button"
              className="l-staf-btn b-confirm"
              data-variant="primary"
              data-block=""
              data-size="lg"
              disabled={!canConfirm || busy}
              onClick={confirm}
            >
              {busy
                ? "Menyimpan…"
                : method === "cash"
                  ? `Terima ${rp(receivedN)} & tandai lunas`
                  : `Tandai lunas ${rp(t.total)} (QRIS)`}
            </button>
            <p className="b-after l-staf-hint">
              Status lunas dan nomor struk divalidasi di server (fase backend);
              pesanan lunas tidak bisa dibayar dua kali.
            </p>
          </div>
        </div>
      </section>
    </aside>
  );
}
