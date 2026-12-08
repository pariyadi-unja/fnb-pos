"use client";

import { useMemo, useState } from "react";
import { Contact, Search, SearchX, UserPlus } from "lucide-react";
import { hhmm, rp, tgl } from "@/lib/domain";
import { useToast } from "@/components/fnb/dialog";
import { Dialog } from "@/components/fnb/dialog";
import { StafPage } from "@/components/fnb/shell";
import { useOrders } from "@/features/kasir/use-orders";
import { computeTotals, type OrderDto } from "@/features/kasir/data";
import { SETTINGS } from "@/features/kasir/settings";
import {
  loadMembers,
  memberRows,
  paidOrdersFor,
  POINT_VALUE,
  POINTS_PER_RP,
  registerMember,
  type MemberStore,
} from "@/features/member/data";

const TITLE = "Member";

/** Halaman member untuk kasir (Plan 5): cari via HP/nama, level, poin, riwayat. */
export function MemberScreen() {
  const toast = useToast();
  const { orders } = useOrders();
  const [store, setStore] = useState(() => loadMembers());
  const [q, setQ] = useState("");
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);
  const [regOpen, setRegOpen] = useState(false);
  const [regName, setRegName] = useState("");
  const [regPhone, setRegPhone] = useState("");

  const rows = useMemo(() => memberRows(store, orders), [store, orders]);
  const needle = q.trim().toLowerCase();
  const list = rows.filter(
    (r) =>
      !needle ||
      r.member.name.toLowerCase().includes(needle) ||
      r.member.phone.includes(needle),
  );
  const selected =
    list.find((r) => r.member.phone === selectedPhone) ??
    list[0] ??
    null;

  function register() {
    if (!regName.trim() || !regPhone.trim()) {
      toast("Isi nama dan nomor HP.");
      return;
    }
    const res = registerMember(store, regName, regPhone);
    if (!res.ok) {
      toast("Nomor HP sudah terdaftar sebagai member.");
      return;
    }
    setStore(res.store);
    setRegOpen(false);
    setRegName("");
    setRegPhone("");
    setSelectedPhone(res.member.phone);
    toast(`Member ${res.member.name} terdaftar`);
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
                  list.map((r) => (
                    <button
                      key={r.member.id}
                      type="button"
                      className="mb-row"
                      aria-pressed={selected?.member.phone === r.member.phone}
                      onClick={() => setSelectedPhone(r.member.phone)}
                    >
                      <span className="l-staf-thumb" aria-hidden="true">
                        {r.member.name.slice(0, 1)}
                      </span>
                      <span>
                        <strong>{r.member.name}</strong>
                        <small>{`${r.member.phone} · ${r.visits} kunjungan`}</small>
                      </span>
                      <span className="mb-points">
                        <strong>{r.points}</strong>
                        <small>poin</small>
                      </span>
                    </button>
                  ))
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
            store={store}
            orders={orders}
            selected={selected}
          />
        </div>

        {/* Dialog daftar member */}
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
                maxLength={30}
                placeholder="Nama pelanggan"
              />
            </div>
            <div className="l-staf-field">
              <label htmlFor="member-reg-phone">Nomor HP</label>
              <input
                className="l-staf-input"
                id="member-reg-phone"
                inputMode="numeric"
                value={regPhone}
                onChange={(e) =>
                  setRegPhone(e.target.value.replace(/[^\d]/g, ""))
                }
                maxLength={13}
                placeholder="08xxxxxxxxxx"
              />
            </div>
          </div>
          <div className="l-staf-dialog-foot">
            <button
              className="l-staf-btn"
              type="button"
              onClick={() => setRegOpen(false)}
            >
              Batal
            </button>
            <button
              className="l-staf-btn"
              data-variant="primary"
              type="button"
              onClick={register}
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
  store,
  orders,
  selected,
}: {
  store: MemberStore;
  orders: OrderDto[];
  selected:
    | { member: MemberStore["members"][number]; points: number; visits: number }
    | null;
}) {
  if (!selected) {
    return (
      <section className="l-staf-card" aria-label="Detail member">
        <div className="l-staf-card-body l-staf-empty">
          <Contact aria-hidden="true" />
          <span>Pilih member untuk melihat level, poin, dan riwayatnya.</span>
        </div>
      </section>
    );
  }
  const m = selected.member;
  const visits = paidOrdersFor(orders, m.phone);
  return (
    <section className="l-staf-card" aria-label="Detail member">
      <div className="l-staf-card-head">
        <div>
          <div className="k-d-title">
            <h2>{m.name}</h2>
            <span className="l-staf-chip" data-tone="accent">
              {m.level}
            </span>
          </div>
          <p>{`${m.phone} · member sejak ${tgl(m.createdAt)}`}</p>
        </div>
        <span className="mb-points">
          <strong>{selected.points}</strong>
          <small>poin</small>
        </span>
      </div>
      <div className="l-staf-card-body">
        <h3 className="k-sec">Riwayat kunjungan · {visits.length}</h3>
        <div>
          {visits.length ? (
            visits.slice(0, 8).map((o) => (
              <div key={o.id} className="mb-visit">
                <span style={{ fontWeight: 600 }}>
                  {hhmm(o.paidAt ?? o.createdAt)}
                </span>
                <span>
                  {o.orderNumber}
                  <small>
                    {" · "}
                    {o.items.reduce((n, i) => n + i.qty, 0)} item
                  </small>
                </span>
                <span className="l-staf-num">
                  {rp(computeTotals(o, SETTINGS).total)}
                </span>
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
          <li>
            1 poin per {rp(POINTS_PER_RP)} belanja lunas (diatur owner).
          </li>
          <li>Tukar 1 poin = {rp(POINT_VALUE)} potongan di kasir.</li>
          <li>
            Saldo = {m.initialPoints} poin awal + poin transaksi − penukaran.
          </li>
        </ul>
      </div>
    </section>
  );
}
