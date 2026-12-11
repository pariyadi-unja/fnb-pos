export const metadata = { title: "Akun & Staf — FnB POS" };

import { StaffScreen } from "@/components/staff/staff-screen";
import { requireOwner } from "@/lib/auth-server";

// Halaman khusus owner: kelola akun kasir. Guard di server (layout + di sini).
export default async function StafPage() {
  await requireOwner();
  return <StaffScreen />;
}
