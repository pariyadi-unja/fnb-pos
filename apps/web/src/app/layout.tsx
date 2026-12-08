import type { ReactNode } from "react";
import "./globals.css";
import { ToastProvider } from "@/components/fnb/dialog";
import { PrintProvider } from "@/components/fnb/receipt";

// Root layout: hanya provider global. Shell staf ada di layout grup (app),
// halaman login memakai layout sendiri di grup (auth).
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body>
        <ToastProvider>
          <PrintProvider>{children}</PrintProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
