"use client";

import { Suspense } from "react";
import { BayarScreen } from "@/components/kasir/bayar-screen";

// useSearchParams butuh Suspense boundary pada render statis.
export default function BayarPage() {
  return (
    <Suspense fallback={null}>
      <BayarScreen />
    </Suspense>
  );
}
