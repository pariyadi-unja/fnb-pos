import { redirect } from "next/navigation";
import { serverSession } from "@/lib/auth-server";

// Root: ada sesi server → papan kasir; belum → halaman masuk.
export default async function Home() {
  redirect((await serverSession()) ? "/kasir" : "/login");
}
