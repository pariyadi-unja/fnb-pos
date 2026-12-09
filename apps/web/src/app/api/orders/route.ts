import { NextResponse } from "next/server";
import {
  createOrder,
  listTodayOrders,
  type CreateOrderInput,
} from "@/server/orders";
import { jsonError, outletIdOf, requireUser } from "@/server/route-utils";

/** Papan kasir: pesanan hari ini (semua perangkat melihat data yang sama). */
export async function GET() {
  try {
    await requireUser();
    return NextResponse.json({ orders: await listTodayOrders() });
  } catch (e) {
    return jsonError(e);
  }
}

/** Buat pesanan (kasir atau tamu via /api/public/orders). */
export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const outletId = await outletIdOf(user);
    const body = (await req.json().catch(() => null)) as {
      orderType?: string;
      tableNumber?: string | null;
      customerName?: string | null;
      memberPhone?: string | null;
      discount?: number;
      items?: { menuId: string; qty: number; note: string }[];
    } | null;
    if (!body?.items?.length)
      return NextResponse.json({ message: "Pesanan kosong." }, { status: 400 });
    const input: CreateOrderInput = {
      source: "cashier",
      cashierId: user.id,
      orderType: body.orderType === "takeaway" ? "takeaway" : "dine_in",
      tableNumber: body.tableNumber ?? null,
      customerName: body.customerName?.slice(0, 40) ?? null,
      memberPhone: body.memberPhone?.replace(/\D/g, "").slice(0, 13) || null,
      discount: Math.max(0, Math.floor(body.discount ?? 0)),
      items: body.items.slice(0, 50),
    };
    const order = await createOrder(input);
    return NextResponse.json({ order }, { status: 201 });
  } catch (e) {
    return jsonError(e);
  }
}
