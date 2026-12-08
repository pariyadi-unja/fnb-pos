import { NextResponse } from "next/server";
import { payOrder } from "@/server/orders";
import { jsonError, requireUser } from "@/server/route-utils";

/** Bayar: tolak nominal kurang, tolak bayar dua kali, nomor struk unik. */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireUser();
    const { id } = await params;
    const body = (await req.json().catch(() => null)) as {
      method?: string;
      received?: number;
      reference?: string | null;
    } | null;
    if (body?.method !== "cash" && body?.method !== "qris")
      return NextResponse.json({ message: "Metode tidak dikenal." }, { status: 400 });
    const result = await payOrder(id, {
      method: body.method,
      received: Math.floor(body.received ?? 0),
      reference: body.reference ?? null,
    });
    return NextResponse.json({ order: result, change: result.change });
  } catch (e) {
    return jsonError(e);
  }
}
