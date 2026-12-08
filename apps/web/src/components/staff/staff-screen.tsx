"use client";

import { useCallback, useEffect, useState } from "react";
import { KeyRound, UserPlus, UserX, UserCheck } from "lucide-react";
import { tgl } from "@/lib/domain";
import { useToast } from "@/components/fnb/dialog";
import { Dialog } from "@/components/fnb/dialog";
import { StafPage } from "@/components/fnb/shell";
import { useSessionUser } from "@/components/fnb/session-context";
import { initials } from "@/lib/session";

type StaffUser = {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  createdAt: string;
};

const TITLE = "Akun & Staf";

/** Manajemen akun kasir (owner): buat, ganti password, nonaktifkan. */
export function StaffScreen() {
  const toast = useToast();
  const me = useSessionUser();
  const [list, setList] = useState<StaffUser[]>([]);
  const [busy, setBusy] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pwTarget, setPwTarget] = useState<StaffUser | null>(null);
  const [newPw, setNewPw] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/staff");
    if (!res.ok) return;
    const data = (await res.json()) as { users: StaffUser[] };
    setList(data.users);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function create() {
    if (!name.trim() || !email.trim() || password.length < 8) {
      toast("Isi nama, email, dan password (min. 8 karakter).");
      return;
    }
    setBusy(true);
    const res = await fetch("/api/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    setBusy(false);
    const data = (await res.json().catch(() => ({}))) as { message?: string };
    if (!res.ok) {
      toast(data.message ?? "Gagal membuat akun.");
      return;
    }
    setAddOpen(false);
    setName("");
    setEmail("");
    setPassword("");
    toast(`Kasir ${name} dibuat`);
    void load();
  }

  async function patch(
    id: string,
    body: { password?: string; isActive?: boolean },
  ) {
    setBusy(true);
    const res = await fetch(`/api/staff/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setBusy(false);
    const data = (await res.json().catch(() => ({}))) as { message?: string };
    if (!res.ok) {
      toast(data.message ?? "Gagal menyimpan.");
      return;
    }
    void load();
  }

  return (
    <StafPage
      id="staf"
      title={TITLE}
      actions={
        <button
          className="l-staf-btn"
          data-variant="primary"
          type="button"
          onClick={() => setAddOpen(true)}
        >
          <UserPlus aria-hidden="true" />
          Buat akun kasir
        </button>
      }
    >
      <main aria-label={TITLE} className="p-staf">
        <div className="k-context">
          <span>{`Kelola akun untuk ${me.name}`}</span>
          <span className="l-staf-chip" data-tone="plain">
            {list.length} kasir
          </span>
        </div>

        <section className="l-staf-card" aria-label="Daftar akun kasir">
          <div className="l-staf-card-head">
            <div>
              <h2>Daftar akun kasir</h2>
              <p>
                Akun dinonaktifkan langsung kehilangan sesinya dan tidak bisa
                login.
              </p>
            </div>
          </div>
          <div className="l-staf-card-body">
            <div className="s-list">
              {list.map((u) => (
                <div key={u.id} className="s-row">
                  <span className="l-staf-thumb" aria-hidden="true">
                    {initials(u.name)}
                  </span>
                  <span>
                    <strong>{u.name}</strong>
                    <small>{`${u.email} · dibuat ${tgl(u.createdAt)}`}</small>
                  </span>
                  <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <span
                      className="l-staf-chip"
                      data-tone={u.isActive ? "positive" : "plain"}
                    >
                      {u.isActive ? "Aktif" : "Nonaktif"}
                    </span>
                    <button
                      type="button"
                      className="l-staf-iconbtn"
                      aria-label={`Ganti password ${u.name}`}
                      title="Ganti password"
                      onClick={() => {
                        setPwTarget(u);
                        setNewPw("");
                      }}
                    >
                      <KeyRound aria-hidden="true" style={{ fontSize: 16 }} />
                    </button>
                    <button
                      type="button"
                      className="l-staf-iconbtn"
                      aria-label={u.isActive ? `Nonaktifkan ${u.name}` : `Aktifkan ${u.name}`}
                      title={u.isActive ? "Nonaktifkan" : "Aktifkan"}
                      disabled={busy}
                      onClick={() =>
                        patch(u.id, { isActive: !u.isActive }).then(() =>
                          toast(
                            u.isActive
                              ? `${u.name} dinonaktifkan — sesinya dicabut`
                              : `${u.name} diaktifkan`,
                          ),
                        )
                      }
                    >
                      {u.isActive ? (
                        <UserX aria-hidden="true" style={{ fontSize: 16 }} />
                      ) : (
                        <UserCheck aria-hidden="true" style={{ fontSize: 16 }} />
                      )}
                    </button>
                  </span>
                </div>
              ))}
              {!list.length ? (
                <p className="l-staf-hint">
                  Belum ada akun kasir. Buat lewat tombol di kanan atas.
                </p>
              ) : null}
            </div>
          </div>
        </section>

        {/* Dialog buat akun */}
        <Dialog
          open={addOpen}
          onClose={() => setAddOpen(false)}
          size="sm"
          labelledBy="staf-add-title"
        >
          <div className="l-staf-dialog-head">
            <div>
              <h2 id="staf-add-title">Buat akun kasir</h2>
              <p>Bagikan email &amp; password ke kasirnya setelah dibuat.</p>
            </div>
          </div>
          <div className="l-staf-dialog-body">
            <div className="l-staf-field" style={{ marginBottom: "var(--space-3)" }}>
              <label htmlFor="staf-add-name">Nama</label>
              <input
                className="l-staf-input"
                id="staf-add-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={30}
              />
            </div>
            <div className="l-staf-field" style={{ marginBottom: "var(--space-3)" }}>
              <label htmlFor="staf-add-email">Email</label>
              <input
                className="l-staf-input"
                id="staf-add-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="l-staf-field">
              <label htmlFor="staf-add-pw">Password (min. 8 karakter)</label>
              <input
                className="l-staf-input"
                id="staf-add-pw"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>
          <div className="l-staf-dialog-foot">
            <button
              className="l-staf-btn"
              type="button"
              onClick={() => setAddOpen(false)}
            >
              Batal
            </button>
            <button
              className="l-staf-btn"
              data-variant="primary"
              type="button"
              disabled={busy}
              onClick={create}
            >
              <UserPlus aria-hidden="true" />
              Buat akun
            </button>
          </div>
        </Dialog>

        {/* Dialog ganti password */}
        <Dialog
          open={!!pwTarget}
          onClose={() => setPwTarget(null)}
          size="sm"
          labelledBy="staf-pw-title"
        >
          <div className="l-staf-dialog-head">
            <div>
              <h2 id="staf-pw-title">Ganti password {pwTarget?.name}</h2>
              <p>Sesi kasir dicabut; login ulang dengan password baru.</p>
            </div>
          </div>
          <div className="l-staf-dialog-body">
            <div className="l-staf-field">
              <label htmlFor="staf-pw">Password baru (min. 8 karakter)</label>
              <input
                className="l-staf-input"
                id="staf-pw"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
              />
            </div>
          </div>
          <div className="l-staf-dialog-foot">
            <button
              className="l-staf-btn"
              type="button"
              onClick={() => setPwTarget(null)}
            >
              Batal
            </button>
            <button
              className="l-staf-btn"
              data-variant="primary"
              type="button"
              disabled={newPw.length < 8 || busy}
              onClick={() => {
                if (!pwTarget) return;
                patch(pwTarget.id, { password: newPw }).then(() => {
                  toast(`Password ${pwTarget.name} diganti`);
                  setPwTarget(null);
                });
              }}
            >
              <KeyRound aria-hidden="true" />
              Simpan password
            </button>
          </div>
        </Dialog>
      </main>
    </StafPage>
  );
}
