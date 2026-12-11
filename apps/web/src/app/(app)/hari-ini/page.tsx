export const metadata = { title: "Hari Ini — FnB POS" };

import { HariIniScreen } from "@/components/owner/hari-ini-screen";
import { Mounted } from "@/components/fnb/mounted";
import { requireOwner } from "@/lib/auth-server";

// Pantauan owner "Hari ini" — guard di server; data klien menunggu mount.
export default async function HariIniPage() {
  await requireOwner();
  return (
    <Mounted>
      <HariIniScreen />
    </Mounted>
  );
}
