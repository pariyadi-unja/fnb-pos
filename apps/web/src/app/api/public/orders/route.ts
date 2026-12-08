import { NextResponse } from "next/server";
import { createOrder } from "@/server/orders";
import { jsonError } from "@/server/route-utils";
import { HttpError } from "@/server/orders";
import { db } from "@/db";
import { diningTables } from "@/db/schema";
import { and, eq } from "drizzle-orm";

/** Endpoint publik tamu (self-order QR): tanpa login, harga dihitung server. */
const cooldown = new Map<string, number>();

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as {
      token?: string;
      customerName?: string | null;
      memberPhone?: string | null;
      items?: { menuId: string; qty: number; note: string }[];
    } | null;
    if (!body?.token || !body.items?.length)
      return NextResponse.json({ message: "Pesanan kosong atau token hilang." }, { status: 400 });

    // Cari meja di database berdasarkan token QR (sumber sebenarnya).
    const [t] = await db
      .select()
      .from(diningTables)
      .where(
        and(
          eq(diningTables.qrToken, body.token.trim()),
          eq(diningTables.isActive, true),
        ),
      )
      .limit(1);
    if (!t || !t.selfOrderActive)
      return NextResponse.json({ message: "Self-order meja ini sedang nonaktif." }, { status: 403 });

    // Pembatasan laju sederhana per meja.
    const last = cooldown.get(t.id) ?? 0;
    if (Date.now() - last < 10_000)
      return NextResponse.json({ message: "Tunggu sebentar sebelum mengirim lagi." }, { status: 429 });
    cooldown.set(t.id, Date.now());

    const order = await createOrder({
      source: "guest_qr",
      cashierId: null,
      orderType: "dine_in",
      tableNumber: t.tableNumber,
      customerName: body.customerName?.slice(0, 40) || null,
      memberPhone: body.memberPhone?.replace(/\D/g, "").slice(0, 13) || null,
      discount: 0,
      items: body.items.slice(0, 30),
    });
    return NextResponse.json({ order }, { status: 201 });
  } catch (e) {
    return jsonError(e);
  }
}
