import type { ReactNode } from "react";

// Grup (auth): halaman login tanpa rail staf.
export default function AuthLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
