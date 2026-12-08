import { GuestMenuScreen } from "@/components/guest/guest-menu-screen";

// Halaman publik per meja (Plan 5): dibuka tanpa login dari QR meja.
// Rute berada di luar grup (app) agar tanpa shell staf.
export default async function GuestTablePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <GuestMenuScreen token={token} />;
}
