"use client";

import { Clock, Phone, QrCode, StickyNote, User } from "lucide-react";
import { hhmm, rp } from "@/lib/domain";
import type { CafeSettingsDto } from "@/features/kasir/settings";
import { computeTotals, type OrderDto } from "@/features/kasir/data";
import {
  isLate,
  nextAction,
  shortAgo,
  srcLabel,
  whereLabel,
  type NextAction,
} from "@/features/kasir/helpers";

export function PayChip({
  order,
  settings,
}: {
  order: OrderDto;
  settings: CafeSettingsDto;
}) {
  const t = computeTotals(order, settings);
  return order.status === "paid" ? (
    <span className="l-staf-chip" data-tone="positive">
      Lunas · {t.total.toLocaleString("id-ID")}
    </span>
  ) : (
    <span className="l-staf-chip" data-tone="warning">
      Belum bayar
    </span>
  );
}

export function OrderCard({
  order: o,
  settings,
  now,
  fresh,
  onOpen,
  onAction,
}: {
  order: OrderDto;
  settings: CafeSettingsDto;
  now: number;
  fresh: boolean;
  onOpen: (orderNumber: string) => void;
  onAction: (act: NextAction["act"], orderNumber: string) => void;
}) {
  const a = nextAction(o);
  const late = isLate(o, now);
  const where = whereLabel(o);
  const shown = o.items.slice(0, 4);
  const more = o.items.length - shown.length;
  const SrcIcon = o.source === "guest_qr" ? QrCode : User;
  const total = computeTotals(o, settings).total;

  return (
    <article
      className="k-card"
      data-order={o.orderNumber}
      data-state={fresh ? "new" : undefined}
      data-late={late ? "" : undefined}
    >
      <div className="k-card-head">
        <button
          type="button"
          className="k-open"
          aria-label={`Detail pesanan ${o.orderNumber}, ${where}`}
          onClick={() => onOpen(o.orderNumber)}
        >
          {where}
        </button>
        <span className="k-time" title={`Masuk ${hhmm(o.createdAt)}`}>
          <Clock aria-hidden="true" style={{ fontSize: 13 }} />
          {shortAgo(o.createdAt, now)}
        </span>
      </div>
      <div className="k-src">
        <span>{o.orderNumber}</span>
        <span aria-hidden="true">·</span>
        <SrcIcon aria-hidden="true" style={{ fontSize: 13 }} />
        <span>{srcLabel(o)}</span>
        {o.memberPhone ? (
          <span
            className="l-staf-chip"
            data-tone="accent"
            title={`Member ${o.customerName ?? ""} ${o.memberPhone}`}
          >
            <Phone aria-hidden="true" style={{ fontSize: 12 }} />
            {o.memberPhone}
          </span>
        ) : null}
        {late ? (
          <span className="l-staf-chip" data-tone="warning">
            Lama menunggu
          </span>
        ) : null}
      </div>
      <ul className="k-items">
        {shown.map((i, idx) => (
          <li key={`${i.menuId}-${idx}`}>
            <b>{i.qty}×</b>
            {i.name}
            {i.note ? (
              <span className="k-note">
                <StickyNote aria-hidden="true" style={{ fontSize: 12 }} />
                {i.note}
              </span>
            ) : null}
          </li>
        ))}
        {more > 0 ? (
          <li style={{ color: "var(--color-text-muted)" }}>
            +{more} menu lainnya
          </li>
        ) : null}
      </ul>
      <div className="k-foot">
        <span className="k-total">{rp(total)}</span>
        <PayChip order={o} settings={settings} />
      </div>
      {a ? (
        <button
          type="button"
          className="l-staf-btn k-act"
          data-size="sm"
          data-block=""
          onClick={() => onAction(a.act, o.orderNumber)}
        >
          {a.label}
        </button>
      ) : null}
    </article>
  );
}
