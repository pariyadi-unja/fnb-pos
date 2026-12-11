import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { outlets } from "@/db/schema";
import { outletSettings } from "@/server/orders";
import { jsonError, requireOwner, requireUser } from "@/server/route-utils";

/** Pengaturan outlet untuk tampilan (pajak, service, nama). */
export async function GET() {
  try {
    await requireUser();
    const { settings } = await outletSettings();
    return NextResponse.json({ settings });
  } catch (e) {
    return jsonError(e);
  }
}


/** Ubah pengaturan outlet (khusus owner). */
export async function PATCH(req: Request) {
  try {
    await requireOwner();
    const body = (await req.json().catch(() => null)) as {
      name?: string;
      address?: string;
      phone?: string;
      taxPercent?: number;
      serviceChargePercent?: number;
      taxInclusive?: boolean;
      receiptPaperMm?: number;
      receiptFooter?: string;
    } | null;
    const [outlet] = await db.select().from(outlets).limit(1);
    if (!outlet) return jsonError(new Error("Outlet belum di-seed."));
    await db
      .update(outlets)
      .set({
        name: body?.name?.trim().slice(0, 60) || outlet.name,
        address: body?.address?.slice(0, 200) ?? outlet.address,
        phone: body?.phone?.slice(0, 20) ?? outlet.phone,
        taxPercent: Math.max(0, Math.min(100, Math.floor(body?.taxPercent ?? outlet.taxPercent))),
        serviceChargePercent: Math.max(0, Math.min(100, Math.floor(body?.serviceChargePercent ?? outlet.serviceChargePercent))),
        taxInclusive: body?.taxInclusive ?? outlet.taxInclusive,
        receiptPaperMm: body?.receiptPaperMm === 58 ? 58 : outlet.receiptPaperMm,
        receiptFooter: body?.receiptFooter?.slice(0, 120) ?? outlet.receiptFooter,
      })
      .where(eq(outlets.id, outlet.id));
    const { settings } = await outletSettings();
    return NextResponse.json({ settings });
  } catch (e) {
    return jsonError(e);
  }
}
