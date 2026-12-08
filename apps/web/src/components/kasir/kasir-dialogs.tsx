"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { rp } from "@/lib/domain";
import type { OrderDto } from "@/features/kasir/data";
import { computeTotals } from "@/features/kasir/data";
import type { CafeSettingsDto } from "@/features/kasir/settings";
import { Dialog } from "@/components/fnb/dialog";
import { CANCEL_REASONS, whereLabel } from "@/features/kasir/helpers";

/** "Batalkan pesanan?" dengan alasan wajib. */
export function CancelDialog({
  order,
  settings,
  onClose,
  onConfirm,
}: {
  order: OrderDto | null;
  settings: CafeSettingsDto;
  onClose: () => void;
  onConfirm: (orderNumber: string, reason: string) => void;
}) {
  return (
    <Dialog
      open={!!order}
      onClose={onClose}
      size="sm"
      labelledBy="kasir-cx-title"
    >
      {order ? (
        <CancelContent
          // Alasan baru untuk setiap pesanan.
          key={order.orderNumber}
          order={order}
          settings={settings}
          onClose={onClose}
          onConfirm={onConfirm}
        />
      ) : null}
    </Dialog>
  );
}

function CancelContent({
  order,
  settings,
  onClose,
  onConfirm,
}: {
  order: OrderDto;
  settings: CafeSettingsDto;
  onClose: () => void;
  onConfirm: (orderNumber: string, reason: string) => void;
}) {
  const [reason, setReason] = useState<string | null>(null);
  const total = computeTotals(order, settings).total;
  return (
    <>
      <div className="l-staf-dialog-head">
        <div>
          <h2 id="kasir-cx-title">Batalkan pesanan?</h2>
          <p>{`${order.orderNumber} · ${whereLabel(order)} · ${rp(total)}`}</p>
        </div>
        <button
          className="l-staf-iconbtn"
          type="button"
          aria-label="Tutup"
          onClick={onClose}
        >
          <X aria-hidden="true" />
        </button>
      </div>
      <div className="l-staf-dialog-body">
        <p className="k-dlg-text">
          Pilih alasan pembatalan. Status di layar pelanggan ikut berubah.
        </p>
        <div
          className="k-reasons l-staf-seg"
          role="group"
          aria-label="Alasan pembatalan"
        >
          {CANCEL_REASONS.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={reason === r}
              onClick={() => setReason(r)}
            >
              {r}
            </button>
          ))}
        </div>
      </div>
      <div className="l-staf-dialog-foot">
        <button className="l-staf-btn" type="button" onClick={onClose}>
          Kembali
        </button>
        <button
          className="l-staf-btn"
          data-variant="danger"
          type="button"
          disabled={!reason}
          onClick={() => reason && onConfirm(order.orderNumber, reason)}
        >
          <X aria-hidden="true" />
          Ya, batalkan
        </button>
      </div>
    </>
  );
}
