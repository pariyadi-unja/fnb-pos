import type { ReactNode } from "react";
import { ToastProvider } from "@/components/fnb/dialog";

// Grup (auth): halaman login tanpa rail staf.
export default function AuthLayout({ children }: { children: ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}
