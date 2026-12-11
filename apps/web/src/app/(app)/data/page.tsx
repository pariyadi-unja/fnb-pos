export const metadata = { title: "Data & Sinkron — FnB POS" };

import { DataScreen } from "@/components/dataops/data-screen";
import { Mounted } from "@/components/fnb/mounted";
import { requireOwner } from "@/lib/auth-server";

// Alat migrasi & backup — halaman owner, guard di server.
export default async function DataPage() {
  await requireOwner();
  return (
    <Mounted>
      <DataScreen />
    </Mounted>
  );
}
