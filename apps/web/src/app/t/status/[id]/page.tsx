import { GuestStatusScreen } from "@/components/guest/guest-status-screen";

// Halaman status pesanan tamu (tautan unik, tanpa data keuangan).
export default async function GuestStatusPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <GuestStatusScreen orderId={id} />;
}
