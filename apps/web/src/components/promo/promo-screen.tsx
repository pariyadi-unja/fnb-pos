"use client";

import { useCallback, useEffect, useState } from "react";
import { TicketPercent, UserPlus } from "lucide-react";
import { tgl, rp } from "@/lib/domain";
import { useToast } from "@/components/fnb/dialog";
import { Dialog } from "@/components/fnb/dialog";
import { StafPage } from "@/components/fnb/shell";
import { useSessionUser } from "@/components/fnb/session-context";

type Promo = {
  id: string;
  name: string;
  kind: "percent" | "fixed";
  value: number;
  minSpend: number;
  membersOnly: boolean;
  days: number[];
  start: string;
  end: string;
  code: string | null;
  isActive: boolean;
  createdAt: string;
};

const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export function PromoScreen() {
  const toast = useToast();
  const me = useSessionUser();
  const isOwner = me.role === "owner";
  const [promos, setPromos] = useState<Promo[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [f, setF] = useState({
    name: "",
    kind: "percent" as "percent" | "fixed",
    value: "",
    minSpend: "",
    membersOnly: false,
    days: [1, 2, 3, 4] as number[],
    start: "14:00",
    end: "17:00",
    code: "",
  });

  const load = useCallback(async () => {
    const res = await fetch("/api/promos", { cache: "no-store" });
    if (res.ok) setPromos(((await res.json()) as { promos: Promo[] }).promos);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function create() {
    const res = await fetch("/api/promos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...f,
        value: Number(f.value) || 0,
        minSpend: Number(f.minSpend) || 0,
        code: f.code || null,
      }),
    });
    const d = (await res.json().catch(() => ({}))) as { message?: string };
    if (!res.ok) {
      toast(d.message ?? "Gagal membuat promo.");
      return;
    }
    setAddOpen(false);
    toast("Promo dibuat");
    void load();
  }

  async function toggle(p: Promo) {
    await fetch(`/api/promos/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !p.isActive }),
    });
    void load();
  }

  return (
    <StafPage
      id="promo"
      title="Promo"
      actions={
        isOwner ? (
          <button
            className="l-staf-btn"
            data-variant="primary"
            type="button"
            onClick={() => setAddOpen(true)}
          >
            <UserPlus aria-hidden="true" />
            Buat promo
          </button>
        ) : undefined
      }
    >
      <main aria-label="Promo" className="p-promo">
        <div className="k-context">
          <span>
            <TicketPercent aria-hidden="true" />
            {promos.filter((p) => p.isActive).length} promo aktif · satu promo
            per pesanan
          </span>
        </div>
        <div className="mb-list">
          {promos.map((p) => (
            <div key={p.id} className="s-row">
              <span className="l-staf-thumb" aria-hidden="true">
                🎟️
              </span>
              <span>
                <strong>
                  {p.name}
                  {p.code ? ` · ${p.code}` : ""}
                </strong>
                <small>
                  {p.kind === "percent" ? `${p.value}%` : rp(p.value)}
                  {p.minSpend ? ` · min. ${rp(p.minSpend)}` : ""}
                  {p.membersOnly ? " · khusus member" : ""} ·{" "}
                  {p.days.map((d) => HARI[d]).join(",")} {p.start}–{p.end}
                </small>
              </span>
              <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <span
                  className="l-staf-chip"
                  data-tone={p.isActive ? "positive" : "plain"}
                >
                  {p.isActive ? "Aktif" : "Nonaktif"}
                </span>
                {isOwner ? (
                  <button
                    type="button"
                    className="l-staf-btn"
                    data-size="sm"
                    onClick={() => void toggle(p)}
                  >
                    {p.isActive ? "Nonaktifkan" : "Aktifkan"}
                  </button>
                ) : null}
              </span>
            </div>
          ))}
          {!promos.length ? (
            <p className="l-staf-hint">Belum ada promo. Owner bisa membuatnya.</p>
          ) : null}
        </div>
      </main>

      <Dialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        size="sm"
        labelledBy="promo-add-title"
      >
        <div className="l-staf-dialog-head">
          <div>
            <h2 id="promo-add-title">Buat promo</h2>
            <p>Jadwal hari &amp; jam menentukan kapan promo berlaku.</p>
          </div>
        </div>
        <div className="l-staf-dialog-body">
          <div className="l-staf-field" style={{ marginBottom: 12 }}>
            <label htmlFor="pr-name">Nama</label>
            <input className="l-staf-input" id="pr-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          </div>
          <div className="l-staf-field" style={{ marginBottom: 12 }}>
            <span className="l-staf-label-text">Jenis &amp; nilai</span>
            <div className="l-staf-affix">
              <span>{f.kind === "percent" ? "%" : "Rp"}</span>
              <input
                inputMode="numeric"
                value={f.value}
                onChange={(e) => setF({ ...f, value: e.target.value.replace(/\D/g, "") })}
              />
              <button
                type="button"
                className="l-staf-btn"
                data-size="sm"
                style={{ marginInlineEnd: 8 }}
                onClick={() => setF({ ...f, kind: f.kind === "percent" ? "fixed" : "percent" })}
              >
                {f.kind === "percent" ? "Persen" : "Nominal"}
              </button>
            </div>
          </div>
          <div className="l-staf-field" style={{ marginBottom: 12 }}>
            <span className="l-staf-label-text">Minimal belanja (Rp)</span>
            <div className="l-staf-affix">
              <span>Rp</span>
              <input
                inputMode="numeric"
                value={f.minSpend}
                onChange={(e) => setF({ ...f, minSpend: e.target.value.replace(/\D/g, "") })}
              />
            </div>
          </div>
          <div className="l-staf-field" style={{ marginBottom: 12 }}>
            <span className="l-staf-label-text">Hari</span>
            <div className="l-staf-seg" role="group">
              {HARI.map((h, i) => (
                <button
                  key={h}
                  type="button"
                  aria-pressed={f.days.includes(i)}
                  onClick={() =>
                    setF({
                      ...f,
                      days: f.days.includes(i)
                        ? f.days.filter((d) => d !== i)
                        : [...f.days, i],
                    })
                  }
                >
                  {h}
                </button>
              ))}
            </div>
          </div>
          <div className="m-form2">
            <div className="l-staf-field">
              <label htmlFor="pr-start">Jam mulai</label>
              <input className="l-staf-input" id="pr-start" type="time" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} />
            </div>
            <div className="l-staf-field">
              <label htmlFor="pr-end">Jam selesai</label>
              <input className="l-staf-input" id="pr-end" type="time" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} />
            </div>
          </div>
          <label className="l-staf-field" style={{ marginTop: 12 }}>
            <span className="l-staf-label-text">Khusus member</span>
            <input type="checkbox" checked={f.membersOnly} onChange={(e) => setF({ ...f, membersOnly: e.target.checked })} />
          </label>
        </div>
        <div className="l-staf-dialog-foot">
          <button className="l-staf-btn" type="button" onClick={() => setAddOpen(false)}>
            Batal
          </button>
          <button className="l-staf-btn" data-variant="primary" type="button" onClick={() => void create()}>
            Buat promo
          </button>
        </div>
      </Dialog>
    </StafPage>
  );
}
