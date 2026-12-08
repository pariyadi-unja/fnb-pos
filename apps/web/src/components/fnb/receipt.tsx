"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { hhmm, rp, tgl } from "@/lib/domain";
import type { OrderDto } from "@/features/kasir/data";
import { computeTotals } from "@/features/kasir/data";
import type { CafeSettingsDto } from "@/features/kasir/settings";
import { initials } from "@/lib/session";

// Struk (Plan 4) + pencetakan lewat browser: konten dirender ke
// .l-staf-print-area lalu window.print(); CSS @media print hanya menampilkan
// area itu. Printer thermal 58/80 mm terpasang di perangkat kasir lewat
// driver sistem; browser print/PDF menjadi jalur yang sama.

/** Lebar kertas thermal yang didukung. */
export type PaperMm = "58" | "80";

export function ReceiptPaper({
  order,
  settings,
  cashierFallback = "",
  paper = "80",
  style,
}: {
  order: OrderDto;
  settings: CafeSettingsDto;
  /** Ditampilkan bila pesanan belum punya kasir (mis. pesanan QR lama). */
  cashierFallback?: string;
  paper?: PaperMm;
  style?: React.CSSProperties;
}) {
  const s = settings;
  const t = computeTotals(order, s);
  const paid = order.paidAmount ?? t.total;
  return (
    <div className="l-staf-receipt" data-paper={paper} style={style}>
      <div className="rc-logo" aria-hidden="true">
        {initials(s.cafeName)}
      </div>
      <div className="rc-c">
        <div className="rc-name">{s.cafeName}</div>
        {s.address}
        <br />
        {s.phone}
      </div>
      <div className="rc-sep" />
      <div className="rc-row">
        <span>{order.receiptNumber ?? order.orderNumber}</span>
        <span>
          {tgl(order.createdAt, {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          })}{" "}
          {hhmm(order.createdAt)}
        </span>
      </div>
      <div className="rc-row">
        <span>
          {order.tableNumber ? "Meja " + order.tableNumber : "Bawa pulang"}
        </span>
        <span>{order.source === "guest_qr" ? "QR" : "Kasir"}</span>
      </div>
      {order.customerName ? (
        <div className="rc-row">
          <span>Pelanggan</span>
          <span>{order.customerName}</span>
        </div>
      ) : null}
      <div className="rc-row">
        <span>Kasir</span>
        <span>{order.cashierName || cashierFallback}</span>
      </div>
      <div className="rc-sep" />
      {order.items.map((i, idx) => (
        <div className="rc-item" key={`${i.menuId}-${idx}`}>
          <div>{i.name}</div>
          <div className="rc-row">
            <span>
              {i.qty} x {rp(i.price).replace("Rp ", "")}
            </span>
            <span>{rp(i.price * i.qty).replace("Rp ", "")}</span>
          </div>
          {i.note ? <div className="rc-note">* {i.note}</div> : null}
        </div>
      ))}
      <div className="rc-sep" />
      <div className="rc-row">
        <span>Subtotal</span>
        <span>{rp(t.subtotal).replace("Rp ", "")}</span>
      </div>
      {t.discount > 0 ? (
        <div className="rc-row">
          <span>Diskon</span>
          <span>-{rp(t.discount).replace("Rp ", "")}</span>
        </div>
      ) : null}
      {s.servicePercent > 0 ? (
        <div className="rc-row">
          <span>Layanan {s.servicePercent}%</span>
          <span>{rp(t.serviceCharge).replace("Rp ", "")}</span>
        </div>
      ) : null}
      {s.taxPercent > 0 ? (
        <div className="rc-row">
          <span>Pajak {s.taxPercent}%</span>
          <span>{rp(t.tax).replace("Rp ", "")}</span>
        </div>
      ) : null}
      <div className="rc-row rc-total">
        <span>TOTAL</span>
        <span>{rp(t.total).replace("Rp ", "")}</span>
      </div>
      {order.status === "cancelled" ? (
        <div className="rc-c" style={{ marginTop: 6, fontWeight: 700 }}>
          ** DIBATALKAN **
        </div>
      ) : order.status === "paid" ? (
        <>
          <div className="rc-row">
            <span>{order.paymentMethod === "cash" ? "Tunai" : "QRIS"}</span>
            <span>{rp(paid).replace("Rp ", "")}</span>
          </div>
          {order.paymentMethod === "cash" ? (
            <div className="rc-row">
              <span>Kembali</span>
              <span>{rp(paid - t.total).replace("Rp ", "")}</span>
            </div>
          ) : null}
          <div className="rc-c" style={{ marginTop: 6, fontWeight: 700 }}>
            ** LUNAS **
          </div>
        </>
      ) : (
        <div className="rc-c" style={{ marginTop: 6 }}>
          BELUM DIBAYAR
        </div>
      )}
      <div className="rc-sep" />
      <div className="rc-c">{s.footer}</div>
    </div>
  );
}

/* ---------- Pencetakan: render ke .l-staf-print-area, lalu print() ---------- */

const PrintContext = createContext<(content: ReactNode) => void>(() => {});

export function PrintProvider({ children }: { children: ReactNode }) {
  const [job, setJob] = useState<{ n: number; content: ReactNode }>({
    n: 0,
    content: null,
  });
  const print = useCallback((content: ReactNode) => {
    flushSync(() => setJob((j) => ({ n: j.n + 1, content })));
  }, []);
  useEffect(() => {
    if (!job.n) return;
    // Mekanisme yang sama dengan desain: html[data-l-staf-printing]
    // hanya menampilkan area cetak saat mencetak.
    const doc = document.documentElement;
    doc.dataset.lStafPrinting = "";
    const done = () => {
      delete doc.dataset.lStafPrinting;
      setJob((j) => ({ ...j, content: null }));
    };
    addEventListener("afterprint", done, { once: true });
    window.print();
    return () => removeEventListener("afterprint", done);
  }, [job.n]);
  return (
    <PrintContext.Provider value={print}>
      {children}
      <div className="l-staf-print-area" aria-hidden="true">
        {job.content}
      </div>
    </PrintContext.Provider>
  );
}

/** `const print = usePrint(); print(<ReceiptPaper … />)` */
export function usePrint() {
  return useContext(PrintContext);
}
