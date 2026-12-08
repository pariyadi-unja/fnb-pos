import type { ReactNode } from "react";
import "./globals.css";

// Root layout: html/body + CSS global. Provider per grup:
// (auth) → ToastProvider; (app) → Toast + Print + Session + shell staf.
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
