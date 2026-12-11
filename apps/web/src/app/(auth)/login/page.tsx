export const metadata = { title: "Masuk — FnB POS" };

import { redirect } from "next/navigation";
import { LoginScreen } from "@/components/auth/login-screen";
import { serverSession } from "@/lib/auth-server";

// Sudah masuk (sesi server valid)? Langsung ke papan kasir.
export default async function LoginPage() {
  if (await serverSession()) redirect("/kasir");
  return <LoginScreen />;
}
