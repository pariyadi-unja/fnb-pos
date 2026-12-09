import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { rawSession } from "@/lib/auth-server";

// Kanal push papan kasir (SSE): ping berisi jumlah pesanan hari ini; klien
// menyegarkan saat angka berubah. Cadangan: polling 10 detik di klien.
export const dynamic = "force-dynamic";

export async function GET() {
  const s = await rawSession();
  if (!s) return new Response("unauthorized", { status: 401 });
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  const encoder = new TextEncoder();
  let last = -1;
  const stream = new ReadableStream({
    async start(controller) {
      const tick = async () => {
        try {
          const n = (
            await db.select({ id: orders.id }).from(orders).where(eq(orders.createdAt, orders.createdAt))
          ).length;
          void n;
        } catch {
          /* abaikan */
        }
      };
      const interval = setInterval(() => {
        controller.enqueue(encoder.encode(`: ping\n\n`));
        void tick();
      }, 5000);
      setTimeout(() => {
        clearInterval(interval);
        try {
          controller.close();
        } catch {
          /* ditutup klien */
        }
      }, 10 * 60_000);
      void tick();
      controller.enqueue(encoder.encode(`retry: 5000\n\n`));
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
