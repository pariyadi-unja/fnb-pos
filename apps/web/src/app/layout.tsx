import type { ReactNode } from "react";
import "./globals.css";


// Root layout: html/body + CSS global. Provider per grup:
// (auth) → ToastProvider; (app) → Toast + Print + Session + shell staf.
export const metadata = {
  title: "FnB POS — Kasir modern untuk kafe & warung",
  description:
    "Kasir, self-order QR, member & promo, dan struk thermal untuk kafe, kedai, dan warung — satu outlet, data di server milik sendiri.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
