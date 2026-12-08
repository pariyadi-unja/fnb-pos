"use client";

import {
  Banknote,
  Check,
  CircleCheck,
  Printer,
  StickyNote,
  Wallet,
  X,
} from "lucide-react";
import { ago, hhmm, ORDER_FLOW, ORDER_STATUS, rp } from "@/lib/domain";
import type { OrderDto } from "@/features/kasir/data";
import { computeTotals } from "@/features/kasir/data";
import type { CafeSettingsDto } from "@/features/kasir/settings";
import { Dialog } from "@/components/fnb/dialog";
import {
  nextAction,
  srcLabel,
  STEP_LABEL,
  whereLabel,
  type NextAction,
} from "@/features/kasir/helpers";

export type DrawerAction = NextAction["act"] | "receipt" | "cancel";

/** Detail pesanan (drawer) — papan kasir Plan 2. */
export function OrderDrawer({
  order,
  settings,
  now,
  onClose,
  onAction,
}: {
  order: OrderDto | null;
  settings: CafeSettingsDto;
  now: number;
  onClose: () => void;
  onAction: (act: DrawerAction, orderNumber: string) => void;
}) {
  return (
    <Dialog
      open={!!order}
      onClose={onClose}
      kind="drawer"
      labelledBy="kasir-d-title"
    >
      {order ? (
        <DrawerContent
          order={order}
          settings={settings}
          now={now}
          onClose={onClose}
          onAction={onAction}
        />
      ) : null}
    </Dialog>
  );
}

function DrawerContent({
  order: o,
  settings,
  now,
  onClose,
  onAction,
}: {
  order: OrderDto;
  settings: CafeSettingsDto;
  now: number;
  onClose: () => void;
  onAction: (act: DrawerAction, orderNumber: string) => void;
}) {
  const status = ORDER_STATUS[o.status];
  const active = o.status !== "paid" && o.status !== "cancelled";
  const a = active ? nextAction(o) : null;
  const idx = ORDER_FLOW.indexOf(o.status);
  const t = computeTotals(o, settings);
  const paid = o.status === "paid";
  const canCancel =
    active && !paid && (o.status === "new" || o.status === "processing");
  const payDetail = !paid
    ? "Bisa dibayar sebelum atau sesudah pesanan diantar."
    : o.paymentMethod === "cash"
      ? `Tunai ${rp(o.paidAmount ?? 0)} · kembali ${rp((o.paidAmount ?? 0) - t.total)}`
      : `QRIS · ${rp(o.paidAmount ?? t.total)}`;

  return (
    <>
      <div className="l-staf-dialog-head">
        <div>
          <div className="k-d-title">
            <h2 id="kasir-d-title">{whereLabel(o)}</h2>
            <span className="l-staf-chip" data-tone={status.tone}>
              {status.label}
            </span>
          </div>
          <p>
            {`${o.orderNumber} · ${srcLabel(o)} · masuk ${hhmm(o.createdAt)} (${ago(o.createdAt, now)})`}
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
        <ol className="k-steps" aria-label="Progres pesanan">
          {STEP_LABEL.map((label, i) => (
            <li
              key={label}
              className="k-step"
              data-state={i < idx ? "done" : i === idx ? "current" : "todo"}
            >
              <i>
                {i < idx || (label === "Lunas" && paid) ? (
                  <Check aria-hidden="true" style={{ fontSize: 13 }} />
                ) : null}
              </i>
              {label}
            </li>
          ))}
        </ol>

        <h3 className="k-sec">Item pesanan · {t.count}</h3>
        <ul className="k-d-items">
          {o.items.map((i, idx2) => (
            <li key={`${i.menuId}-${idx2}`} className="k-d-item">
              <Thumb image={i.imageUrl} />
              <div>
                <strong>{i.name}</strong>
                <small>
                  {i.qty} × {rp(i.price)}
                </small>
                {i.note ? (
                  <span className="k-note">
                    <StickyNote aria-hidden="true" style={{ fontSize: 12 }} />
                    {i.note}
                  </span>
                ) : null}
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
            <span>{rp(t.subtotal)}</span>
          </div>
          {t.discount > 0 ? (
            <div>
              <span>Diskon</span>
              <span>−{rp(t.discount)}</span>
            </div>
          ) : null}
          {t.serviceCharge > 0 ? (
            <div>
              <span>Layanan {settings.servicePercent}%</span>
              <span>{rp(t.serviceCharge)}</span>
            </div>
          ) : null}
          <div>
            <span>Pajak {settings.taxPercent}%</span>
            <span>{rp(t.tax)}</span>
          </div>
          <div className="k-sum-total">
            <span>Total</span>
            <span>{rp(t.total)}</span>
          </div>
        </div>

        <div className="k-paybox" data-paid={paid ? "" : undefined}>
          {paid ? (
            <CircleCheck aria-hidden="true" style={{ fontSize: 22 }} />
          ) : (
            <Wallet aria-hidden="true" style={{ fontSize: 22 }} />
          )}
          <div>
            <strong>{paid ? "Lunas" : "Belum dibayar"}</strong>
            <small>{payDetail}</small>
          </div>
        </div>

        <h3 className="k-sec">Info</h3>
        <dl className="k-meta">
          <dt>Sumber</dt>
          <dd>
            {o.source === "guest_qr" ? "Scan QR di meja" : "Dicatat kasir"}
          </dd>
          <dt>Jenis</dt>
          <dd>{o.orderType === "dine_in" ? "Makan di tempat" : "Bawa pulang"}</dd>
          {o.customerName ? (
            <>
              <dt>Pelanggan</dt>
              <dd>{o.customerName}</dd>
            </>
          ) : null}
          {o.memberPhone ? (
            <>
              <dt>Member</dt>
              <dd>{o.memberPhone}</dd>
            </>
          ) : null}
          {o.cashierName ? (
            <>
              <dt>Kasir</dt>
              <dd>{o.cashierName}</dd>
            </>
          ) : null}
        </dl>
      </div>

      <div className="l-staf-dialog-foot k-drawer-foot">
        {a ? (
          <button
            type="button"
            className="l-staf-btn"
            data-variant="primary"
            data-block=""
            onClick={() => onAction(a.act, o.orderNumber)}
          >
            {a.label}
          </button>
        ) : null}
        <div className="k-row">
          {active && !paid && a?.act !== "pay" ? (
            <button
              type="button"
              className="l-staf-btn"
              data-size="sm"
              onClick={() => onAction("pay", o.orderNumber)}
            >
              <Banknote aria-hidden="true" style={{ fontSize: 16 }} />
              Terima pembayaran
            </button>
          ) : null}
          {paid ? (
            <button
              type="button"
              className="l-staf-btn"
              data-size="sm"
              onClick={() => onAction("receipt", o.orderNumber)}
            >
              <Printer aria-hidden="true" style={{ fontSize: 16 }} />
              Cetak struk
            </button>
          ) : null}
          {canCancel ? (
            <button
              type="button"
              className="l-staf-btn"
              data-size="sm"
              data-variant="danger"
              onClick={() => onAction("cancel", o.orderNumber)}
            >
              <X aria-hidden="true" style={{ fontSize: 16 }} />
              Batalkan
            </button>
          ) : null}
        </div>
      </div>
    </>
  );
}

/** Gambar menu: data contoh memakai emoji; foto unggahan berupa URL. */
function Thumb({ image }: { image: string }) {
  const isUrl = /^(https?:|\/|data:|blob:)/.test(image);
  return (
    <span className="l-staf-thumb" aria-hidden="true">
      {isUrl ? (
        <img
          src={image}
          alt=""
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            borderRadius: "inherit",
          }}
        />
      ) : (
        image
      )}
    </span>
  );
}
