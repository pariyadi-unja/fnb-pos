import { NextResponse } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { jsonError, outletIdOf, requireOwner } from "@/server/route-utils";

/** Unggah foto menu (owner): disimpan ke public/uploads, imageUrl diperbarui. */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireOwner();
    const outletId = await outletIdOf(user);
    const { id } = await params;
    const [p] = await db
      .select()
      .from(products)
      .where(and(eq(products.id, id), eq(products.outletId, outletId)))
      .limit(1);
    if (!p) return NextResponse.json({ message: "Menu tidak ditemukan." }, { status: 404 });

    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ message: "Berkas foto wajib." }, { status: 400 });
    if (file.size > 3_000_000) return NextResponse.json({ message: "Maksimal 3 MB." }, { status: 400 });
    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : file.type === "image/jpeg" ? "jpg" : null;
    if (!ext) return NextResponse.json({ message: "Format harus JPG/PNG/WebP." }, { status: 400 });

    const buf = Buffer.from(await file.arrayBuffer());
    const name = `${id}-${Date.now()}.${ext}`;
    const dir = resolve(process.cwd(), "public/uploads");
    await mkdir(dir, { recursive: true });
    await writeFile(`${dir}/${name}`, buf);
    const imageUrl = `/uploads/${name}`;
    await db.update(products).set({ imageUrl }).where(eq(products.id, id));
    return NextResponse.json({ imageUrl });
  } catch (e) {
    return jsonError(e);
  }
}
