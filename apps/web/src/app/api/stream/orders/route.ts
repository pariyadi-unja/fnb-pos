import { gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { rawSession } from "@/lib/auth-server";

// Kanal push papan kasir (SSE): server mengirim jumlah pesanan hari ini;
// klien menyegarkan saat angka berubah. Cadangan: polling di klien.
export const dynamic = "force-dynamic";

export async function GET() {
  const s = await rawSession();
  if (!s) return new Response("unauthorized", { status: 401 });
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const tick = async () => {
        if (closed) return;
        try {
          const [row] = await db
            .select({ n: sql<number>`COUNT(*)` })
            .from(orders)
            .where(gte(orders.createdAt, since));
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ count: Number(row?.n ?? 0) })}\n\n`),
          );
        } catch {
          /* biarkan klien memakai polling */
        }
      };
      void tick();
      const interval = setInterval(() => void tick(), 5000);
      setTimeout(() => {
        clearInterval(interval);
        closed = true;
        try {
          controller.close();
        } catch {
          /* klien menutup */
        }
      }, 10 * 60_000);
      controller.enqueue(encoder.encode("retry: 5000\n\n"));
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
