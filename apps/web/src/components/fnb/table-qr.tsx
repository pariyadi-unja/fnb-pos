import { QRCodeSVG } from "qrcode.react";

/**
 * QR meja yang bisa discan: mengodekan tautan menu tamu per meja
 * (`/qr?token=...`), jadi kamera ponsel apa pun langsung membuka menu meja.
 */
export function TableQr({
  code,
  size = 160,
  decorative = false,
}: {
  /** Token QR meja (qrToken). */
  code: string;
  size?: number;
  decorative?: boolean;
}) {
  return (
    <QRCodeSVG
      value={`https://kedaisenja.example/qr?token=${code}`}
      size={size}
      level="M"
      marginSize={2}
      bgColor="#ffffff"
      fgColor="#1D1E1C"
      shapeRendering="crispEdges"
      {...(decorative
        ? { "aria-hidden": true }
        : { role: "img", "aria-label": "QR code menu meja" })}
    />
  );
}
