"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  CircleAlert,
  Minus,
  Plus,
  Search,
  SearchX,
  Send,
  X,
} from "lucide-react";
import { rp } from "@/lib/domain";

type Catalog = {
  outlet: string;
  tableNumber: string;
  selfOrderActive: boolean;
  categories: { id: string; name: string }[];
  products: {
    id: string;
    categoryId: string;
    name: string;
    description: string;
    price: number;
    memberPrice: number | null;
    imageUrl: string;
    isAvailable: boolean;
  }[];
};

type Line = { menuId: string; qty: number; note: string };

/** Halaman menu publik per meja (Plan 5): katalog & pesanan dari server. */
export function GuestMenuScreen({ token }: { token: string }) {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [lines, setLines] = useState<Line[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [fieldsOpen, setFieldsOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ orderNumber: string; id: string } | null>(
    null,
  );

  useEffect(() => {
    let alive = true;
    void fetch(`/api/public/menu?token=${encodeURIComponent(token)}`, {
      cache: "no-store",
    })
      .then(async (r) => {
        if (!alive) return null;
        if (!r.ok) {
          setInvalid(true);
          return null;
        }
        const d = (await r.json()) as Catalog;
        setCatalog(d);
        return d;
      })
      .catch(() => alive && setInvalid(true));
    return () => {
      alive = false;
    };
  }, [token]);

  const lineOf = (id: string) => lines.find((l) => l.menuId === id);
  const qtyOf = (id: string) => lineOf(id)?.qty ?? 0;
  const total = useMemo(
    () =>
      lines.reduce(
        (n, l) =>
          n +
          (catalog?.products.find((p) => p.id === l.menuId)?.price ?? 0) * l.qty,
        0,
      ),
    [lines, catalog],
  );

  function add(id: string) {
    const p = catalog?.products.find((x) => x.id === id);
    if (!p || !p.isAvailable) return;
    setLines((prev) => {
      const i = prev.findIndex((l) => l.menuId === id);
      if (i >= 0)
        return prev.map((l, j) => (j === i ? { ...l, qty: l.qty + 1 } : l));
      return [...prev, { menuId: id, qty: 1, note: "" }];
    });
  }

  function dec(id: string) {
    setLines((prev) => {
      const i = prev.findIndex((l) => l.menuId === id);
      if (i < 0) return prev;
      const l = prev[i];
      if (l.qty <= 1) return prev.filter((_, j) => j !== i);
      return prev.map((x, j) => (j === i ? { ...x, qty: x.qty - 1 } : x));
    });
  }

  function setNote(id: string, note: string) {
    setLines((prev) =>
      prev.map((l) => (l.menuId === id ? { ...l, note } : l)),
    );
  }

  const submit = useCallback(async () => {
    if (!catalog || busy || !lines.length) return;
    setBusy(true);
    try {
      const res = await fetch("/api/public/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          customerName: name,
          memberPhone: phone,
          items: lines.map((l) => ({ ...l })),
        }),
      });
      const d = (await res.json().catch(() => ({}))) as {
        order?: { id: string; orderNumber: string };
        message?: string;
      };
      if (!res.ok || !d.order) throw new Error(d.message ?? "Gagal mengirim.");
      setDone({ orderNumber: d.order.orderNumber, id: d.order.id });
      setLines([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal mengirim pesanan.");
    } finally {
      setBusy(false);
    }
  }, [busy, catalog, lines, name, phone, token]);

  if (invalid) return <GuestInvalid />;

  if (done) {
    return (
      <main className="pl-app" data-page="guest-menu">
        <header className="pl-bar">
          <span className="pl-bar-title">{catalog?.outlet ?? ""}</span>
          <span className="pl-bar-table">Meja {catalog?.tableNumber}</span>
          <span />
        </header>
        <div className="pl-body g-done">
          <span className="g-done-icon" aria-hidden="true">
            <Check />
          </span>
          <h1>Pesanan diterima</h1>
          <p>
            Nomor pesanan <b>{done.orderNumber}</b> sudah masuk ke papan kasir.
          </p>
          <a className="pl-btn" href={`/t/status/${done.id}`}>
            Lihat status pesanan
          </a>
          <button
            type="button"
            className="pl-btn"
            onClick={() => {
              setDone(null);
              setLines([]);
            }}
          >
            Pesan lagi
          </button>
        </div>
      </main>
    );
  }

  const query = q.trim().toLowerCase();
  const cats = [{ id: "all", name: "Semua" }, ...(catalog?.categories ?? [])];
  const shown = (catalog?.products ?? []).filter(
    (m) =>
      (cat === "all" || m.categoryId === cat) &&
      (!query ||
        m.name.toLowerCase().includes(query) ||
        qtyOf(m.id) > 0),
  );
  const available = shown.filter((m) => m.isAvailable);
  const soldOutInCart = shown.filter((m) => !m.isAvailable && qtyOf(m.id) > 0);

  return (
    <main className="pl-app" data-page="guest-menu">
      <header className="pl-bar">
        <span className="pl-bar-title">{catalog?.outlet ?? "Memuat…"}</span>
        <span className="pl-bar-table">Meja {catalog?.tableNumber ?? "…"}</span>
        <span />
      </header>

      {catalog && !catalog.selfOrderActive ? (
        <div className="g-warn" role="alert">
          <CircleAlert aria-hidden="true" />
          Self-order di meja ini sedang nonaktif. Silakan pesan lewat kasir.
        </div>
      ) : null}
      {error ? (
        <div className="g-warn" role="alert">
          <CircleAlert aria-hidden="true" />
          {error}
          <button
            type="button"
            className="pl-btn"
            data-block=""
            onClick={() => {
              setError(null);
              void submit();
            }}
          >
            Coba lagi
          </button>
        </div>
      ) : null}

      <div className="pl-body">
        <div className="g-tools">
          <div className="l-staf-seg" role="tablist" aria-label="Kategori menu">
            {cats.map((c) => (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={cat === c.id}
                onClick={() => setCat(c.id)}
              >
                {c.name}
              </button>
            ))}
          </div>
          <label className="l-staf-search">
            <Search aria-hidden="true" />
            <input
              type="search"
              placeholder="Cari menu…"
              aria-label="Cari menu"
              autoComplete="off"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
        </div>

        {available.length ? (
          <ul className="g-list">
            {available.map((m) => (
              <GuestItem
                key={m.id}
                menu={m}
                qty={qtyOf(m.id)}
                note={lineOf(m.id)?.note ?? ""}
                onAdd={() => add(m.id)}
                onDec={() => dec(m.id)}
                onNote={(v) => setNote(m.id, v)}
              />
            ))}
          </ul>
        ) : catalog ? (
          <div className="l-staf-empty">
            <SearchX aria-hidden="true" style={{ fontSize: 28 }} />
            <strong>Menu tidak ditemukan</strong>
            Coba kata lain atau kategori lain.
          </div>
        ) : null}

        {soldOutInCart.map((m) => (
          <GuestItem
            key={m.id}
            menu={m}
            qty={qtyOf(m.id)}
            note={lineOf(m.id)?.note ?? ""}
            onAdd={() => undefined}
            onDec={() => dec(m.id)}
            onNote={(v) => setNote(m.id, v)}
          />
        ))}

        <button
          type="button"
          className="g-fields-toggle"
          aria-expanded={fieldsOpen}
          onClick={() => setFieldsOpen((v) => !v)}
        >
          <ChevronDown
            aria-hidden="true"
            style={{
              fontSize: 16,
              transform: fieldsOpen ? "none" : "rotate(-90deg)",
            }}
          />
          Nama &amp; nomor HP (opsional — jadi member)
        </button>
        {fieldsOpen ? (
          <div className="g-fields">
            <label className="l-staf-field">
              <span className="l-staf-label-text">Nama</span>
              <input
                className="l-staf-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={30}
                autoComplete="name"
                placeholder="Mis. Dewi"
              />
            </label>
            <label className="l-staf-field">
              <span className="l-staf-label-text">Nomor HP</span>
              <input
                className="l-staf-input"
                inputMode="numeric"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                maxLength={13}
                autoComplete="tel"
                placeholder="08xxxxxxxxxx"
              />
              <p className="l-staf-hint">
                Dipakai untuk membership saja, tidak ditampilkan ke publik.
              </p>
            </label>
          </div>
        ) : null}
      </div>

      <div className="pl-dock">
        {lines.length ? (
          <div className="g-dock-total">
            <span>{lines.reduce((n, l) => n + l.qty, 0)} item</span>
            <strong>{rp(total)}</strong>
          </div>
        ) : null}
        <button
          type="button"
          className="pl-btn"
          data-variant="primary"
          data-block=""
          disabled={!lines.length || busy || !catalog?.selfOrderActive}
          onClick={() => void submit()}
        >
          <Send aria-hidden="true" />
          {busy ? "Mengirim…" : "Kirim pesanan"}
        </button>
      </div>
    </main>
  );
}

/** Baris item katalog: stepper + catatan per item. */
function GuestItem({
  menu: m,
  qty,
  note,
  onAdd,
  onDec,
  onNote,
}: {
  menu: Catalog["products"][number];
  qty: number;
  note: string;
  onAdd: () => void;
  onDec: () => void;
  onNote: (v: string) => void;
}) {
  const [openNote, setOpenNote] = useState(false);
  const soldOut = !m.isAvailable && qty === 0;
  const showNoteField = qty > 0 && (openNote || !!note);

  return (
    <li className="g-item" data-off={soldOut ? "" : undefined}>
      <span className="l-staf-thumb" aria-hidden="true">
        {m.imageUrl || "🍽️"}
      </span>
      <div className="g-item-info">
        <strong>{m.name}</strong>
        <small>{m.description || "Menu andalan kami."}</small>
        <span className="g-price">{rp(m.price)}</span>
        {showNoteField ? (
          <input
            className="l-staf-input g-note"
            value={note}
            onChange={(e) => onNote(e.target.value)}
            placeholder="Catatan, mis. tanpa gula"
            maxLength={60}
            aria-label={`Catatan ${m.name}`}
          />
        ) : qty > 0 ? (
          <button
            type="button"
            className="g-note-btn"
            onClick={() => setOpenNote(true)}
          >
            + Catatan
          </button>
        ) : null}
      </div>
      <div className="g-stepper" role="group" aria-label={`Jumlah ${m.name}`}>
        <button
          type="button"
          aria-label={qty <= 1 ? "Hapus" : "Kurangi"}
          disabled={qty === 0}
          onClick={onDec}
        >
          {qty === 1 ? (
            <X aria-hidden="true" style={{ fontSize: 14 }} />
          ) : (
            <Minus aria-hidden="true" style={{ fontSize: 14 }} />
          )}
        </button>
        <output aria-live="polite">{qty}</output>
        <button
          type="button"
          aria-label={`Tambah ${m.name}`}
          disabled={soldOut}
          onClick={onAdd}
        >
          <Plus aria-hidden="true" style={{ fontSize: 14 }} />
        </button>
      </div>
      {soldOut ? (
        <span className="l-staf-chip g-sold" data-tone="danger">
          Habis
        </span>
      ) : null}
    </li>
  );
}

function GuestInvalid() {
  return (
    <main className="pl-app" data-page="guest-menu">
      <div className="pl-body g-done">
        <span className="g-done-icon g-off-icon" aria-hidden="true">
          <CircleAlert />
        </span>
        <h1>Kode meja tidak valid</h1>
        <p className="g-muted">
          QR yang dipindai tidak dikenali. Minta bantuan kasir atau pindai QR
          yang tertempel di meja.
        </p>
      </div>
    </main>
  );
}
