export const metadata = { title: "Stok Menu — FnB POS" };

import { StockScreen } from "@/components/stock/stock-screen";
import { requireSession } from "@/lib/auth-server";

export default async function StokPage() {
  await requireSession();
  return <StockScreen />;
}
