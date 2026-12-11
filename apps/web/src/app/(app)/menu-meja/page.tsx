export const metadata = { title: "Menu & Meja — FnB POS" };

import { MenuMejaScreen } from "@/components/menu/menu-meja-screen";
import { requireOwner } from "@/lib/auth-server";

// Halaman owner: kelola menu, meja & QR — guard di server.
export default async function MenuMejaPage() {
  await requireOwner();
  return <MenuMejaScreen />;
}
