import { SettingsScreen } from "@/components/settings/settings-screen";
import { requireOwner } from "@/lib/auth-server";

export default async function PengaturanPage() {
  await requireOwner();
  return <SettingsScreen />;
}
