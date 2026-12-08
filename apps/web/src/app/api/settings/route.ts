import { NextResponse } from "next/server";
import { outletSettings } from "@/server/orders";
import { jsonError, requireUser } from "@/server/route-utils";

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
