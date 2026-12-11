"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Contact, Search, SearchX, UserPlus } from "lucide-react";
import { hhmm, rp, tgl } from "@/lib/domain";
import { useToast } from "@/components/fnb/dialog";
import { Dialog } from "@/components/fnb/dialog";
import { StafPage } from "@/components/fnb/shell";
import { useOrders } from "@/features/kasir/use-orders";
import { isPaid, computeTotals, type CafeSettingsDto } from "@/features/kasir/data";
import { useSettings } from "@/features/kasir/use-settings";
import { POINT_VALUE, POINTS_PER_RP } from "@/lib/pricing-rules";

type MemberRow = {
  id: string;
  name: string;
  phone: string;
  level: string;
  points: number;
  createdAt: string;
};

const TITLE = "Member";

/** Halaman member (Plan 5): data dari server; poin dari transaksi lunas. */
export function MemberScreen() {
  const toast = useToast();
  const { orders } = useOrders();
  const SETTINGS = useSettings();
  const [rows, setRows] = useState<MemberRow[]>([]);
  const [q, setQ] = useState("");
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);
  const [history, setHistory] = useState<
    { id: string; orderNumber: string; total: number; at: string }[]
  >([]);
  const [regOpen, setRegOpen] = useState(false);
  const [regName, setRegName] = useState("");
  const [regPhone, setRegPhone] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/members", { cache: "no-store" });
    if (res.ok) setRows(((await res.json()) as { members: MemberRow[] }).members);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const needle = q.trim().toLowerCase();
  const list = rows.filter(
    (r) =>
      !needle ||
      r.name.toLowerCase().includes(needle) ||
      r.phone.includes(needle),
  );
  const selected = list.find((r) => r.phone === selectedPhone) ?? list[0] ?? null;

  // Riwayat kunjungan penuh dari server saat member dipilih.
  useEffect(() => {
    if (!selected) {
      setHistory([]);
      return;
    }
    let alive = true;
    void fetch(`/api/members/${selected.id}/history`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { visits?: { id: string; orderNumber: string; total: number; at: string }[] } | null) => {
        if (alive && d?.visits) setHistory(d.visits);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [selected?.id]);

  async function register() {
    if (!regName.trim() || !regPhone.trim()) {
      toast("Isi nama dan nomor HP.");
      return;
    }
    const res = await fetch("/api/members", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: regName, phone: regPhone }),
    });
    const d = (await res.json().catch(() => ({}))) as { message?: string };
    if (!res.ok) {
      toast(d.message ?? "Gagal mendaftarkan.");
      return;
    }
    setRegOpen(false);
    setRegName("");
    setRegPhone("");
    await load();
    toast(`Member ${regName} terdaftar`);
  }

  return (
    <StafPage
      id="member"
      title={TITLE}
      actions={
        <button
          className="l-staf-btn"
          data-variant="primary"
          type="button"
          onClick={() => setRegOpen(true)}
        >
          <UserPlus aria-hidden="true" />
          Daftar member
        </button>
      }
    >
      <main aria-label={TITLE} className="p-member">
        <div className="k-context">
          <span>
            <Contact aria-hidden="true" />
            {rows.length} member terdaftar · dikenali lewat nomor HP
          </span>
        </div>

        <div className="mb-grid">
          <section className="l-staf-card" aria-label="Daftar member">
            <div className="l-staf-card-head">
              <div>
                <h2>Cari member</h2>
                <p>Berdasarkan nama atau nomor HP.</p>
              </div>
            </div>
            <div className="l-staf-card-body">
              <label className="l-staf-search" style={{ marginBottom: "var(--space-3)" }}>
                <Search aria-hidden="true" />
                <input
                  type="search"
                  placeholder="Cari nama atau 08…"
                  aria-label="Cari member"
                  autoComplete="off"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
              </label>
              <div className="mb-list">
                {list.length ? (
                  list.map((r) => {
                    const visits = orders.filter(
                      (o) => isPaid(o) && o.memberPhone === r.phone,
                    ).length;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        className="mb-row"
                        aria-pressed={selected?.phone === r.phone}
                        onClick={() => setSelectedPhone(r.phone)}
                      >
                        <span className="l-staf-thumb" aria-hidden="true">
                          {r.name.slice(0, 1)}
                        </span>
                        <span>
                          <strong>{r.name}</strong>
                          <small>{`${r.phone} · ${visits} kunjungan`}</small>
                        </span>
                        <span className="mb-points">
                          <strong>{r.points}</strong>
                          <small>poin</small>
                        </span>
                      </button>
                    );
                  })
                ) : (
                  <div className="l-staf-empty">
                    <SearchX aria-hidden="true" style={{ fontSize: 28 }} />
                    <strong>Tidak ada member yang cocok</strong>
                    Coba nomor lain, atau daftarkan member baru.
                  </div>
                )}
              </div>
            </div>
          </section>

          <MemberDetail
            selected={selected}
            orders={orders}
            settings={SETTINGS}
            history={history}
          />
        </div>

        <Dialog
          open={regOpen}
          onClose={() => setRegOpen(false)}
          size="sm"
          labelledBy="member-reg-title"
        >
          <div className="l-staf-dialog-head">
            <div>
              <h2 id="member-reg-title">Daftar member baru</h2>
              <p>Nomor HP menjadi identitas unik member.</p>
            </div>
          </div>
          <div className="l-staf-dialog-body">
            <div className="l-staf-field" style={{ marginBottom: "var(--space-3)" }}>
              <label htmlFor="member-reg-name">Nama</label>
              <input
                className="l-staf-input"
                id="member-reg-name"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                maxLength={40}
              />
            </div>
            <div className="l-staf-field">
              <label htmlFor="member-reg-phone">Nomor HP</label>
              <input
                className="l-staf-input"
                id="member-reg-phone"
                inputMode="numeric"
                value={regPhone}
                onChange={(e) => setRegPhone(e.target.value.replace(/\D/g, ""))}
                maxLength={13}
              />
            </div>
          </div>
          <div className="l-staf-dialog-foot">
            <button className="l-staf-btn" type="button" onClick={() => setRegOpen(false)}>
              Batal
            </button>
            <button
              className="l-staf-btn"
              data-variant="primary"
              type="button"
              onClick={() => void register()}
            >
              <UserPlus aria-hidden="true" />
              Daftarkan
            </button>
          </div>
        </Dialog>
      </main>
    </StafPage>
  );
}

function MemberDetail({
  selected,
  orders,
  settings: SETTINGS,
  history,
}: {
  selected: MemberRow | null;
  orders: ReturnType<typeof useOrders>["orders"];
  settings: CafeSettingsDto;
  history: { id: string; orderNumber: string; total: number; at: string }[];
}) {
  const visits = useMemo(
    () =>
      selected
        ? orders
            .filter((o) => isPaid(o) && o.memberPhone === selected.phone)
            .sort((a, b) => Date.parse(b.paidAt ?? b.createdAt) - Date.parse(a.paidAt ?? a.createdAt))
        : [],
    [selected, orders],
  );
  if (!selected)
    return (
      <section className="l-staf-card" aria-label="Detail member">
        <div className="l-staf-card-body l-staf-empty">
          <Contact aria-hidden="true" />
          <span>Pilih member untuk melihat level, poin, dan riwayatnya.</span>
        </div>
      </section>
    );
  return (
    <section className="l-staf-card" aria-label="Detail member">
      <div className="l-staf-card-head">
        <div>
          <div className="k-d-title">
            <h2>{selected.name}</h2>
            <span className="l-staf-chip" data-tone="accent">
              {selected.level}
            </span>
          </div>
          <p>{`${selected.phone} · member sejak ${tgl(selected.createdAt)}`}</p>
        </div>
        <span className="mb-points">
          <strong>{selected.points}</strong>
          <small>poin</small>
        </span>
      </div>
      <div className="l-staf-card-body">
        <h3 className="k-sec">Riwayat kunjungan</h3>
        <div>
          {history?.length ? (
            history.slice(0, 15).map((v: { id: string; orderNumber: string; total: number; at: string }) => (
              <div key={v.id} className="mb-visit">
                <span style={{ fontWeight: 600 }}>{hhmm(v.at)}</span>
                <span>
                  {v.orderNumber}
                  <small>
                    {" · "}
                    {tgl(v.at)}
                  </small>
                </span>
                <span className="l-staf-num">{rp(v.total)}</span>
              </div>
            ))
          ) : (
            <p className="l-staf-hint">
              Belum ada transaksi lunas atas nama member ini.
            </p>
          )}
        </div>
        <h3 className="k-sec">Aturan poin</h3>
        <ul className="mb-rules">
          <li>1 poin per {rp(POINTS_PER_RP)} belanja lunas (diatur owner).</li>
          <li>Tukar 1 poin = {rp(POINT_VALUE)} potongan di kasir.</li>
        </ul>
      </div>
    </section>
  );
}
