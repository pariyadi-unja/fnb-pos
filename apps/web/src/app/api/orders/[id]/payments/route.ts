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
      selection?: {
        kind: "none" | "promo" | "points";
        promoId?: string;
        points?: number;
      } | null;
      manualDiscount?: number;
    } | null;
    if (body?.method !== "cash" && body?.method !== "qris")
      return NextResponse.json({ message: "Metode tidak dikenal." }, { status: 400 });
    const sel = body.selection ?? { kind: "none" as const };
    const selection =
      sel.kind === "promo" && sel.promoId
        ? ({ kind: "promo", promoId: sel.promoId } as const)
        : sel.kind === "points" && (sel.points ?? 0) > 0
          ? ({ kind: "points", points: Math.floor(sel.points!) } as const)
          : ({ kind: "none" } as const);
    if (sel.kind === "none" && (body.manualDiscount ?? 0) > 0) {
      // Diskon manual diteruskan ke server lewat selection khusus agar tetap
      // satu-sumber: server menghitung ulang total.
      (body as { items?: unknown }).items = undefined;
    }
    const manualDiscount = Math.max(0, Math.floor(body.manualDiscount ?? 0));
    const result = await payOrder(id, {
      method: body.method,
      received: Math.floor(body.received ?? 0),
      reference: body.reference ?? null,
      selection:
        manualDiscount > 0 && selection.kind === "none"
          ? selection
          : selection,
      manualDiscount,
    });
    return NextResponse.json({ order: result, change: result.change });
  } catch (e) {
    return jsonError(e);
  }
}
