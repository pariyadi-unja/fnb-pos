"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Banknote,
  ChevronLeft,
  Minus,
  Plus,
  Receipt,
  Search,
  SearchX,
  ShoppingBag,
  Trash2,
  Utensils,
  X,
  Check,
} from "lucide-react";
import { rp } from "@/lib/domain";
import { useToast } from "@/components/fnb/dialog";
import { Dialog } from "@/components/fnb/dialog";
import { StafPage } from "@/components/fnb/shell";
import { useOrders } from "@/features/kasir/use-orders";
import { CASHIER_NAME, isActive, MENU_BY_ID } from "@/features/kasir/data";
import { TABLES } from "@/features/menu/data";
import { computeTotals } from "@/features/manual/draft";
import { useSettings } from "@/features/kasir/use-settings";
import {
  emptyDraft,
  isBlankDraft,
  loadDraft,
  saveDraft,
  type ManualDraft,
} from "@/features/manual/draft";
import { useSessionUser } from "@/components/fnb/session-context";

const TITLE = "Pesanan Manual";

const DINE: { value: ManualDraft["dine"]; label: string; icon: typeof Utensils }[] =
  [
    { value: "dine_in", label: "Makan di sini", icon: Utensils },
    { value: "takeaway", label: "Bawa pulang", icon: ShoppingBag },
  ];

const MENU_LIST = Object.values(MENU_BY_ID);

/** Alur pesanan manual (Plan 4): katalog kiri, tiket kanan (autosave). */
export function ManualScreen() {
  const router = useRouter();
  const toast = useToast();
  const { orders } = useOrders();
  const cashierName = useSessionUser().name;
  const SETTINGS = useSettings();

  const [draft, setDraftState] = useState<ManualDraft>(() => {
    const d = loadDraft();
    // Buang baris yang menunya tidak ada lagi.
    return { ...d, lines: d.lines.filter((l) => MENU_BY_ID[l.menuId]) };
  });
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const [noteOpen, setNoteOpen] = useState<Set<number>>(() => new Set());
  const [clearOpen, setClearOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const update = (next: ManualDraft) => {
    setDraftState(next);
    saveDraft(isBlankDraft(next) ? null : next);
  };

  const t = computeTotals(
    {
      items: draft.lines.map((l) => ({
        menuId: l.menuId,
        name: MENU_BY_ID[l.menuId]?.name ?? "",
        imageUrl: MENU_BY_ID[l.menuId]?.imageUrl ?? "",
        price: MENU_BY_ID[l.menuId]?.price ?? 0,
        qty: l.qty,
        note: "",
      })),
      discount: Number(draft.discount) || 0,
    },
    SETTINGS,
  );
  const blank = isBlankDraft(draft);
  const hasLines = draft.lines.length > 0;
  const posQty = (id: string) =>
    draft.lines.filter((l) => l.menuId === id).reduce((a, l) => a + l.qty, 0);

  /* ----- Katalog ----- */
  const query = q.trim().toLowerCase();
  const list = MENU_LIST.filter(
    (m) =>
      (cat === "all" || m.categoryId === cat) &&
      (!query || m.name.toLowerCase().includes(query)),
  );

  /* ----- Meja: aktif per area, terisi = punya pesanan aktif ----- */
  const busyTables = useMemo(
    () =>
      new Set(
        orders
          .filter(isActive)
          .map((o) => o.tableNumber)
          .filter(Boolean) as string[],
      ),
    [orders],
  );
  const activeTables = TABLES.filter((x) => x.isActive);
  const areas = [...new Set(activeTables.map((x) => x.area))];

  /* ----- Aksi tiket ----- */
  function addMenu(id: string) {
    const m = MENU_BY_ID[id];
    if (!m || !m.isAvailable) return;
    const lines = draft.lines.map((l) => ({ ...l }));
    const line = lines.find((x) => x.menuId === id && !x.note);
    if (line) line.qty++;
    else lines.push({ menuId: id, qty: 1, note: "" });
    update({ ...draft, lines });
  }

  function step(i: number, delta: number) {
    const lines = draft.lines.map((l) => ({ ...l }));
    const line = lines[i];
    if (!line) return;
    line.qty += delta;
    if (line.qty <= 0) {
      lines.splice(i, 1);
      setNoteOpen(
        (s) =>
          new Set(
            [...s].filter((j) => j !== i).map((j) => (j > i ? j - 1 : j)),
          ),
      );
    }
    update({ ...draft, lines });
  }

  function setNote(i: number, note: string) {
    update({
      ...draft,
      lines: draft.lines.map((l, j) => (j === i ? { ...l, note } : l)),
    });
  }

  function openNote(i: number) {
    setNoteOpen((s) => new Set(s).add(i));
  }

  function clearDraftNow() {
    update(emptyDraft());
    setNoteOpen(new Set());
    setClearOpen(false);
    toast("Tiket dikosongkan");
  }

  async function saveOrder(andPay: boolean) {
    if (!hasLines || busy) return;
    setBusy(true);
    try {
      // Server menghitung total & membuat nomor pesanan unik.
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderType: draft.dine,
          tableNumber: draft.dine === "dine_in" ? draft.tableNumber || null : null,
          customerName: draft.customer.trim() || null,
          discount: Number(draft.discount) || 0,
          items: draft.lines.map((l) => ({
            menuId: l.menuId,
            qty: l.qty,
            note: l.note.trim(),
          })),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        order?: { orderNumber: string };
        message?: string;
      };
      if (!res.ok || !data.order) throw new Error(data.message ?? "Gagal menyimpan.");
      const o = data.order;
      update(emptyDraft());
      setBusy(false);
      if (andPay) {
        toast(`${o.orderNumber} dicatat — lanjutkan pembayaran`);
        router.push(`/kasir/bayar?order=${o.orderNumber}`);
      } else {
        toast(`${o.orderNumber} dicatat — masuk antrean Baru masuk`);
        router.push("/kasir");
      }
    } catch (e) {
      setBusy(false);
      toast(e instanceof Error ? e.message : "Pesanan gagal disimpan.");
    }
  }

  const linesRef = useRef<HTMLUListElement>(null);

  return (
    <StafPage
      id="kasir-manual"
      title={TITLE}
      actions={
        <button
          className="l-staf-btn"
          type="button"
          onClick={() => router.push("/kasir")}
        >
          <ChevronLeft aria-hidden="true" />
          Kembali ke papan
        </button>
      }
    >
      <main aria-label={TITLE} className="p-kasir-manual">
        <section className="m-menu" aria-label="Pilih menu">
          <div className="m-tools">
            <div className="l-staf-seg" role="tablist" aria-label="Kategori menu">
              {[{ id: "all", name: "Semua" }, ...CATEGORIES_SAFE].map((c) => (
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
                placeholder="Cari menu"
                aria-label="Cari menu"
                autoComplete="off"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </label>
          </div>
          <div className="m-catalog">
            <div className="m-grid">
              {list.length ? (
                list.map((m) => {
                  const n = posQty(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      className="m-pm"
                      disabled={!m.isAvailable}
                      aria-label={`Tambah ${m.name}, ${rp(m.price)}${m.isAvailable ? "" : ", habis"}${n ? `, ${n} di tiket` : ""}`}
                      onClick={() => addMenu(m.id)}
                    >
                      <span className="l-staf-thumb" aria-hidden="true">
                        {m.imageUrl}
                      </span>
                      <strong>{m.name}</strong>
                      <span className="m-price">{rp(m.price)}</span>
                      {n > 0 && (
                        <span className="m-q" aria-hidden="true">
                          {n}
                        </span>
                      )}
                      {!m.isAvailable && (
                        <span className="l-staf-chip m-sold" data-tone="danger">
                          Habis
                        </span>
                      )}
                    </button>
                  );
                })
              ) : (
                <div className="l-staf-empty">
                  <SearchX aria-hidden="true" style={{ fontSize: 28 }} />
                  <strong>Menu tidak ditemukan</strong>
                  Coba kata lain atau pilih kategori lain.
                </div>
              )}
            </div>
          </div>
        </section>

        <aside
          className="l-staf-card m-ticket"
          aria-labelledby="kasir-manual-ticket-title"
        >
          <div className="l-staf-card-head">
            <div>
              <h2 id="kasir-manual-ticket-title">Pesanan baru</h2>
              <p>Dicatat oleh {cashierName}</p>
            </div>
            <button
              className="l-staf-btn"
              data-variant="ghost"
              data-size="sm"
              type="button"
              hidden={blank}
              onClick={() => setClearOpen(true)}
            >
              <Trash2 aria-hidden="true" />
              Kosongkan
            </button>
          </div>
          <div className="m-ticket-body">
            <div
              className="l-staf-seg"
              data-block=""
              role="tablist"
              aria-label="Jenis pesanan"
            >
              {DINE.map((d) => (
                <button
                  key={d.value}
                  type="button"
                  role="tab"
                  aria-selected={draft.dine === d.value}
                  onClick={() => update({ ...draft, dine: d.value })}
                >
                  <d.icon aria-hidden="true" />
                  {d.label}
                </button>
              ))}
            </div>
            <div className="m-form2">
              <div
                className="l-staf-field"
                hidden={draft.dine !== "dine_in"}
              >
                <label htmlFor="kasir-manual-table">Meja</label>
                <select
                  className="l-staf-select"
                  id="kasir-manual-table"
                  value={draft.tableNumber}
                  onChange={(e) =>
                    update({ ...draft, tableNumber: e.target.value })
                  }
                >
                  <option value="">Tanpa meja</option>
                  {areas.map((area) => (
                    <optgroup key={area} label={area}>
                      {activeTables
                        .filter((x) => x.area === area)
                        .map((x) => (
                          <option key={x.id} value={x.tableNumber}>
                            Meja {x.tableNumber}
                            {busyTables.has(x.tableNumber) ? " · terisi" : ""}
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div className="l-staf-field">
                <label htmlFor="kasir-manual-cust">Nama pelanggan</label>
                <input
                  className="l-staf-input"
                  id="kasir-manual-cust"
                  placeholder="Opsional"
                  maxLength={30}
                  autoComplete="off"
                  value={draft.customer}
                  onChange={(e) =>
                    update({ ...draft, customer: e.target.value })
                  }
                />
              </div>
            </div>
            <p className="m-lines-head" hidden={!hasLines}>
              {hasLines && (
                <>
                  <span>Item pesanan · {t.count}</span>
                  <span className="m-saved">
                    <Check aria-hidden="true" style={{ fontSize: 13 }} />
                    Draf tersimpan otomatis
                  </span>
                </>
              )}
            </p>
            <ul className="m-lines" aria-label="Item pesanan" ref={linesRef}>
              {hasLines ? (
                draft.lines.map((l, i) => {
                  const m = MENU_BY_ID[l.menuId];
                  if (!m) return null;
                  const showNote = !!l.note || noteOpen.has(i);
                  return (
                    <li className="m-line" key={i}>
                      <span className="l-staf-thumb" aria-hidden="true">
                        {m.imageUrl}
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <strong>{m.name}</strong>
                        <small>{rp(m.price * l.qty)}</small>
                        {!showNote && (
                          <button
                            type="button"
                            className="m-note-btn"
                            aria-label={`Tambah catatan untuk ${m.name}`}
                            onClick={() => openNote(i)}
                          >
                            + Catatan
                          </button>
                        )}
                      </div>
                      <div
                        className="m-stepper"
                        role="group"
                        aria-label={`Jumlah ${m.name}`}
                      >
                        <button
                          type="button"
                          aria-label={`${l.qty === 1 ? "Hapus" : "Kurangi"} ${m.name}`}
                          onClick={() => step(i, -1)}
                        >
                          {l.qty === 1 ? (
                            <Trash2
                              aria-hidden="true"
                              style={{ fontSize: 14 }}
                            />
                          ) : (
                            <Minus
                              aria-hidden="true"
                              style={{ fontSize: 14 }}
                            />
                          )}
                        </button>
                        <output aria-live="polite">{l.qty}</output>
                        <button
                          type="button"
                          aria-label={`Tambah ${m.name}`}
                          onClick={() => step(i, 1)}
                        >
                          <Plus aria-hidden="true" style={{ fontSize: 14 }} />
                        </button>
                      </div>
                      {showNote && (
                        <input
                          className="l-staf-input"
                          value={l.note}
                          placeholder="Catatan, mis. tidak pedas, es sedikit"
                          maxLength={60}
                          aria-label={`Catatan ${m.name}`}
                          onChange={(e) => setNote(i, e.target.value)}
                        />
                      )}
                    </li>
                  );
                })
              ) : (
                <li className="m-empty-ticket">
                  <Receipt aria-hidden="true" style={{ fontSize: 26 }} />
                  Pilih menu di sebelah kiri untuk mulai mencatat pesanan.
                </li>
              )}
            </ul>
            <div className="l-staf-field m-discount">
              <label htmlFor="kasir-manual-disc">Diskon sederhana (Rp)</label>
              <div className="l-staf-affix">
                <span>Rp</span>
                <input
                  inputMode="numeric"
                  id="kasir-manual-disc"
                  value={draft.discount}
                  onChange={(e) =>
                    update({
                      ...draft,
                      discount: e.target.value.replace(/[^\d]/g, ""),
                    })
                  }
                  placeholder="0"
                />
              </div>
            </div>
          </div>
          <div className="m-ticket-foot">
            <div className="m-sum">
              <div>
                <span>Subtotal ({t.count} item)</span>
                <span>{rp(t.subtotal)}</span>
              </div>
              {t.discount > 0 ? (
                <div>
                  <span>Diskon</span>
                  <span>−{rp(t.discount)}</span>
                </div>
              ) : null}
              {SETTINGS.servicePercent > 0 ? (
                <div>
                  <span>Layanan {SETTINGS.servicePercent}%</span>
                  <span>{rp(t.serviceCharge)}</span>
                </div>
              ) : null}
              <div>
                <span>Pajak {SETTINGS.taxPercent}%</span>
                <span>{rp(t.tax)}</span>
              </div>
              <div className="m-sum-total">
                <span>Total</span>
                <span>{rp(t.total)}</span>
              </div>
            </div>
            <div className="m-row">
              <button
                className="l-staf-btn"
                type="button"
                disabled={!hasLines || busy}
                onClick={() => saveOrder(false)}
              >
                Simpan
              </button>
              <button
                className="l-staf-btn"
                data-variant="primary"
                type="button"
                disabled={!hasLines || busy}
                onClick={() => saveOrder(true)}
              >
                <Banknote aria-hidden="true" />
                Simpan &amp; bayar
              </button>
            </div>
          </div>
        </aside>

        <Dialog
          open={clearOpen}
          onClose={() => setClearOpen(false)}
          size="sm"
          labelledBy="kasir-manual-clr-title"
        >
          <div className="l-staf-dialog-head">
            <div>
              <h2 id="kasir-manual-clr-title">Kosongkan pesanan?</h2>
              <p>
                {draft.lines.length} baris · {rp(t.total)}
              </p>
            </div>
            <button
              className="l-staf-iconbtn"
              type="button"
              aria-label="Tutup"
              onClick={() => setClearOpen(false)}
            >
              <X aria-hidden="true" />
            </button>
          </div>
          <div className="l-staf-dialog-body">
            <p className="m-dlg-text">
              Semua item, catatan, meja, dan nama pelanggan di tiket ini
              dihapus. Pesanan yang sudah disimpan tidak terpengaruh.
            </p>
          </div>
          <div className="l-staf-dialog-foot">
            <button
              className="l-staf-btn"
              type="button"
              onClick={() => setClearOpen(false)}
            >
              Batal
            </button>
            <button
              className="l-staf-btn"
              data-variant="danger"
              type="button"
              onClick={clearDraftNow}
            >
              <Trash2 aria-hidden="true" />
              Ya, kosongkan
            </button>
          </div>
        </Dialog>
      </main>
    </StafPage>
  );
}

// Kategori contoh dari data menu (id & nama unik).
const CAT_NAME = (id: string) =>
  ({ makanan: "Makanan", minuman: "Minuman", lainnya: "Lainnya" })[id] ?? id;

const CATEGORIES_SAFE = Object.values(MENU_BY_ID).reduce<
  { id: string; name: string }[]
>((acc, m) => {
  if (!acc.some((c) => c.id === m.categoryId))
    acc.push({ id: m.categoryId, name: CAT_NAME(m.categoryId) });
  return acc;
}, []);
