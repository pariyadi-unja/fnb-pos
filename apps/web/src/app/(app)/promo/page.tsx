export const metadata = { title: "Promo — FnB POS" };

import { PromoScreen } from "@/components/promo/promo-screen";
import { requireSession } from "@/lib/auth-server";

export default async function PromoPage() {
  await requireSession();
  return <PromoScreen />;
}
