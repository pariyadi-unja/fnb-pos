"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Package } from "lucide-react";
import { rp } from "@/lib/domain";
import { useToast } from "@/components/fnb/dialog";
import { StafPage } from "@/components/fnb/shell";

type Product = {
  id: string;
  name: string;
  imageUrl: string;
  price: number;
  stockQty: number;
  trackStock: boolean;
  isAvailable: boolean;
};

const TITLE = "Stok Menu";

/** Stok sederhana (Plan 5): atur jumlah & tandai habis; perubahan tercatat. */
export function StockScreen() {
  const toast = useToast();
  const [items, setItems] = useState<Product[]>([]);
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/menu", { cache: "no-store" });
    if (res.ok) setItems(((await res.json()) as { products: Product[] }).products);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(p: Product, stockQty: number) {
    const res = await fetch(`/api/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stockQty, isAvailable: stockQty > 0 }),
    });
    if (res.ok) {
      toast(`Stok ${p.name} → ${stockQty}${stockQty === 0 ? " (habis)" : ""}`);
      void load();
    } else {
      toast("Gagal menyimpan stok.");
    }
  }

  const list = useMemo(
    () =>
      items.filter((i) => !q.trim() || i.name.toLowerCase().includes(q.trim().toLowerCase())),
    [items, q],
  );

  return (
    <StafPage id="stok" title={TITLE}>
      <main aria-label={TITLE} className="p-stok">
        <div className="k-context">
          <span>
            <Package aria-hidden="true" />
            {items.filter((i) => i.stockQty === 0).length} menu habis ·{" "}
            {items.length} menu terlacak
          </span>
        </div>
        <section className="l-staf-card">
          <div className="l-staf-card-head">
            <div>
              <h2>Stok menu</h2>
              <p>Stok berkurang otomatis saat pesanan lunas.</p>
            </div>
            <label className="l-staf-search">
              <input
                type="search"
                placeholder="Cari menu…"
                aria-label="Cari menu"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </label>
          </div>
          <div className="l-staf-card-body">
            <div className="mb-list">
              {list.map((p) => (
                <div key={p.id} className="s-row">
                  <span className="l-staf-thumb" aria-hidden="true">
                    {p.imageUrl || "🍽️"}
                  </span>
                  <span>
                    <strong>{p.name}</strong>
                    <small>{rp(p.price)}</small>
                  </span>
                  <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <span
                      className="l-staf-chip"
                      data-tone={p.stockQty === 0 ? "danger" : p.stockQty < 5 ? "warning" : "positive"}
                    >
                      {p.stockQty === 0 ? "Habis" : `${p.stockQty} pcs`}
                    </span>
                    {p.trackStock ? (
                      <>
                        <button
                          type="button"
                          className="l-staf-btn"
                          data-size="sm"
                          onClick={() => void save(p, p.stockQty + 10)}
                        >
                          +10
                        </button>
                        <button
                          type="button"
                          className="l-staf-btn"
                          data-size="sm"
                          onClick={() => void save(p, Math.max(0, p.stockQty - 10))}
                        >
                          −10
                        </button>
                      </>
                    ) : null}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </StafPage>
  );
}
