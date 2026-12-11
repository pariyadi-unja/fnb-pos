"use client";

import { useCallback, useEffect, useState } from "react";
import { Save } from "lucide-react";
import { rp } from "@/lib/domain";
import { useToast } from "@/components/fnb/dialog";
import { StafPage } from "@/components/fnb/shell";
import { useSessionUser } from "@/components/fnb/session-context";
import type { CafeSettingsDto } from "@/features/kasir/data";

const TITLE = "Pengaturan Outlet";

export function SettingsScreen() {
  const toast = useToast();
  const me = useSessionUser();
  const [f, setF] = useState<CafeSettingsDto | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/settings", { cache: "no-store" });
    if (res.ok) setF(((await res.json()) as { settings: CafeSettingsDto }).settings);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function save() {
    if (!f) return;
    setBusy(true);
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(f),
    });
    setBusy(false);
    if (res.ok) toast("Pengaturan disimpan");
    else toast("Gagal menyimpan.");
  }

  const set = (k: keyof CafeSettingsDto, v: string | boolean | number) =>
    setF((prev) => (prev ? { ...prev, [k]: v } : prev));

  return (
    <StafPage id="pengaturan" title={TITLE}>
      <main aria-label={TITLE} className="p-pengaturan">
        <div className="k-context">
          <span>{`Kelola sebagai ${me.name}`}</span>
        </div>
        {f ? (
          <section className="l-staf-card">
            <div className="l-staf-card-head">
              <div>
                <h2>Outlet &amp; struk</h2>
                <p>
                  Pajak &amp; service charge otomatis dihitung server saat
                  pesanan dibuat. Angka pesanan lama tidak ikut berubah.
                </p>
              </div>
            </div>
            <div className="l-staf-card-body">
              <div className="m-form2">
                <div className="l-staf-field">
                  <label htmlFor="pg-name">Nama outlet</label>
                  <input className="l-staf-input" id="pg-name" value={f.cafeName}
                    onChange={(e) => set("cafeName", e.target.value)} maxLength={60} />
                </div>
                <div className="l-staf-field">
                  <label htmlFor="pg-phone">Telepon</label>
                  <input className="l-staf-input" id="pg-phone" value={f.phone}
                    onChange={(e) => set("phone", e.target.value)} maxLength={20} />
                </div>
              </div>
              <div className="l-staf-field" style={{ marginTop: 12 }}>
                <label htmlFor="pg-address">Alamat</label>
                <input className="l-staf-input" id="pg-address" value={f.address}
                  onChange={(e) => set("address", e.target.value)} maxLength={200} />
              </div>
              <div className="m-form2" style={{ marginTop: 12 }}>
                <div className="l-staf-field">
                  <label htmlFor="pg-tax">Pajak (%)</label>
                  <div className="l-staf-affix">
                    <span>%</span>
                    <input inputMode="numeric" value={String(f.taxPercent)}
                      onChange={(e) => set("taxPercent", e.target.value.replace(/\D/g, "") || "0")} />
                  </div>
                </div>
                <div className="l-staf-field">
                  <label htmlFor="pg-svc">Service charge (%)</label>
                  <div className="l-staf-affix">
                    <span>%</span>
                    <input inputMode="numeric" value={String(f.servicePercent)}
                      onChange={(e) => set("servicePercent", e.target.value.replace(/\D/g, "") || "0")} />
                  </div>
                </div>
              </div>
              <div className="m-form2" style={{ marginTop: 12 }}>
                <div className="l-staf-field">
                  <span className="l-staf-label-text">Kertas struk</span>
                  <div className="l-staf-seg" role="group">
                    {[58, 80].map((mm) => (
                      <button key={mm} type="button" aria-pressed={f.receiptPaperMm === mm}
                        onClick={() => set("receiptPaperMm", mm)}>
                        {mm} mm
                      </button>
                    ))}
                  </div>
                </div>
                <div className="l-staf-field">
                  <span className="l-staf-label-text">Termasuk pajak</span>
                  <label className="l-staf-check" style={{ minHeight: 44 }}>
                    <input type="checkbox" checked={f.taxInclusive}
                      onChange={(e) => set("taxInclusive", e.target.checked)} />
                    Harga sudah termasuk pajak
                  </label>
                </div>
              </div>
              <div className="l-staf-field" style={{ marginTop: 12 }}>
                <label htmlFor="pg-footer">Footer struk</label>
                <input className="l-staf-input" id="pg-footer" value={f.footer}
                  onChange={(e) => set("footer", e.target.value)} maxLength={120} />
              </div>
              <div style={{ marginTop: 16 }}>
                <button className="l-staf-btn" data-variant="primary" type="button"
                  disabled={busy} onClick={() => void save()}>
                  <Save aria-hidden="true" />
                  {busy ? "Menyimpan…" : "Simpan pengaturan"}
                </button>
              </div>
              <p className="l-staf-hint" style={{ marginTop: 10 }}>
                Pajak {f.taxPercent}% ≈ {rp(1000 * f.taxPercent / 100)} per {rp(1000)} belanja.
              </p>
            </div>
          </section>
        ) : (
          <p className="l-staf-hint">Memuat…</p>
        )}
      </main>
    </StafPage>
  );
}
