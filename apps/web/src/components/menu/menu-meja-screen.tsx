"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  CircleCheck,
  Camera,
  LayoutGrid,
  Lock,
  Pencil,
  Plus,
  QrCode,
  Search,
  SearchX,
  StickyNote,
  Utensils,
} from "lucide-react";
import { rp } from "@/lib/domain";
import { useToast } from "@/components/fnb/dialog";
import { StafPage } from "@/components/fnb/shell";
import { TableQr } from "@/components/fnb/table-qr";
import { useSessionUser } from "@/components/fnb/session-context";
import {
  type MenuDto,
  type TableDto,
} from "@/features/menu/data";

let CATEGORIES: { id: string; name: string }[] = [];
let MENUS: MenuDto[] = [];
let TABLES: TableDto[] = [];

type Tab = "menu" | "kategori" | "meja";
const TABS: Tab[] = ["menu", "kategori", "meja"];
const TITLE = "Menu & Meja";

/** Halaman utama pengelolaan Menu, Meja & QR (stub read-only; CRUD menyusul). */
export function MenuMejaScreen() {
  const toast = useToast();
  const session = useSessionUser();
  const [tab, setTabState] = useState<Tab>("menu");
  // Katalog & meja dari server (Plan 5 fase data) via modul + rerender.
  const [, rerender] = useState(0);
  useEffect(() => {
    void (async () => {
      try {
        const [menuRes, tablesRes] = await Promise.all([
          fetch("/api/menu", { cache: "no-store" }),
          fetch("/api/tables", { cache: "no-store" }),
        ]);
        if (menuRes.ok) {
          const d = (await menuRes.json()) as {
            categories: { id: string; name: string; sortOrder: number }[];
            products: MenuDto[];
          };
          CATEGORIES = d.categories;
          MENUS = d.products;
        }
        if (tablesRes.ok) {
          const d = (await tablesRes.json()) as { tables: TableDto[] };
          TABLES = d.tables;
        }
        rerender((n) => n + 1);
      } catch {
        /* offline: biarkan kosong */
      }
    })();
  }, []);

  // Halaman khusus Pemilik (hak akses nyata divalidasi di server nanti).
  if (session?.role === "cashier") {
    return (
      <StafPage id="menu-meja" title={TITLE}>
        <main aria-label={TITLE} className="p-menu-meja">
          <section
            className="l-staf-card mm-locked"
            aria-labelledby="menu-meja-locked-title"
          >
            <div className="l-staf-empty">
              <Lock aria-hidden="true" />
              <strong id="menu-meja-locked-title">
                Halaman ini khusus Pemilik
              </strong>
              <span>
                Akun <b>{session.name}</b> (Kasir) tidak punya akses ke{" "}
                <b>Menu &amp; Meja</b>. Minta pemilik membuka halaman ini dari
                akunnya.
              </span>
            </div>
          </section>
        </main>
      </StafPage>
    );
  }

  const soon = (label: string) =>
    toast(`${label} — form pengelolaan menyusul di task berikutnya`);

  const setTab = (t: Tab, focus = false) => {
    setTabState(t);
    if (focus) document.getElementById(`menu-meja-tab-${t}`)?.focus();
  };
  const onTabKey = (e: KeyboardEvent) => {
    const i = TABS.indexOf(tab);
    const map: Record<string, number> = {
      ArrowRight: (i + 1) % TABS.length,
      ArrowLeft: (i - 1 + TABS.length) % TABS.length,
      Home: 0,
      End: TABS.length - 1,
    };
    const next = map[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setTab(TABS[next] ?? "menu", true);
  };

  const offMenus = MENUS.filter((m) => !m.isAvailable).length;
  const activeTables = TABLES.filter((t) => t.isActive);
  const tabs: [Tab, string, typeof Utensils, number][] = [
    ["menu", "Menu", Utensils, MENUS.length],
    ["kategori", "Kategori", LayoutGrid, CATEGORIES.length],
    ["meja", "Meja & QR", QrCode, TABLES.length],
  ];

  return (
    <StafPage
      id="menu-meja"
      title={TITLE}
      actions={
        <>
          <button
            className="l-staf-btn"
            data-variant="primary"
            type="button"
            hidden={tab !== "menu"}
            onClick={() => soon("Tambah menu")}
          >
            <Plus aria-hidden="true" />
            Tambah menu
          </button>
          <button
            className="l-staf-btn"
            data-variant="primary"
            type="button"
            hidden={tab !== "kategori"}
            onClick={() => soon("Tambah kategori")}
          >
            <Plus aria-hidden="true" />
            Tambah kategori
          </button>
          <button
            className="l-staf-btn"
            type="button"
            hidden={tab !== "meja"}
            onClick={() => soon("Cetak semua QR")}
          >
            <QrCode aria-hidden="true" />
            Cetak semua QR
          </button>
          <button
            className="l-staf-btn"
            data-variant="primary"
            type="button"
            hidden={tab !== "meja"}
            onClick={() => soon("Tambah meja")}
          >
            <Plus aria-hidden="true" />
            Tambah meja
          </button>
        </>
      }
    >
      <main aria-label={TITLE} className="p-menu-meja">
        <p className="mm-context">
          {`${MENUS.length} menu · ${offMenus} habis · ${activeTables.length} meja aktif`}
        </p>

        <div className="mm-app">
          <div
            className="l-staf-tabs mm-tabs"
            role="tablist"
            aria-label="Bagian halaman Menu & Meja"
            onKeyDown={onTabKey}
          >
            {tabs.map(([id, label, Icon, n]) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={`menu-meja-tab-${id}`}
                aria-controls={`menu-meja-panel-${id}`}
                aria-selected={tab === id}
                tabIndex={tab === id ? 0 : -1}
                onClick={() => setTab(id)}
              >
                <Icon aria-hidden="true" />
                {label}
                <small>{n}</small>
              </button>
            ))}
          </div>

          <MenuPanel hidden={tab !== "menu"} onSoon={soon} />
          <CategoryPanel hidden={tab !== "kategori"} onSoon={soon} />
          <TablesPanel hidden={tab !== "meja"} onSoon={soon} />

          <p className="mm-proto">
            <StickyNote aria-hidden="true" style={{ fontSize: 14 }} />
            Perubahan nantinya langsung tampil di halaman QR tamu &amp; layar
            kasir. Form tambah/ubah menyusul di task berikutnya.
          </p>
        </div>
      </main>
    </StafPage>
  );
}

/* ---------- Tab Menu ---------- */

function MenuPanel({
  hidden,
  onSoon,
}: {
  hidden: boolean;
  onSoon: (label: string) => void;
}) {
  const [q, setQ] = useState("");
  const [avail, setAvail] = useState<"all" | "on" | "off">("all");
  const [cat, setCat] = useState<string>("all");

  const menusIn = (id: string) => MENUS.filter((m) => m.categoryId === id);
  const chips = [{ id: "all", name: "Semua", n: MENUS.length }].concat(
    CATEGORIES.map((c) => ({
      id: c.id,
      name: c.name,
      n: menusIn(c.id).length,
    })),
  );
  const pool = cat === "all" ? MENUS : menusIn(cat);
  const onCount = pool.filter((m) => m.isAvailable).length;
  const availChips: [typeof avail, string, number][] = [
    ["all", "Semua", pool.length],
    ["on", "Tersedia", onCount],
    ["off", "Habis", pool.length - onCount],
  ];

  const needle = q.trim().toLowerCase();
  const list = MENUS.filter(
    (m) =>
      (cat === "all" || m.categoryId === cat) &&
      (avail === "all" || (avail === "on") === m.isAvailable) &&
      (!needle ||
        m.name.toLowerCase().includes(needle) ||
        m.description.toLowerCase().includes(needle)),
  );
  const meta =
    list.length === MENUS.length
      ? `${MENUS.length} menu`
      : `Menampilkan ${list.length} dari ${MENUS.length} menu`;
  const showAdd = !needle && avail === "all";
  const sections = (cat === "all" ? CATEGORIES : CATEGORIES.filter((c) => c.id === cat))
    .map((c) => ({ c, items: list.filter((m) => m.categoryId === c.id) }))
    .filter(({ items }) => items.length || showAdd);

  const reset = (
    <button
      type="button"
      className="l-staf-btn"
      onClick={() => {
        setQ("");
        setCat("all");
        setAvail("all");
      }}
    >
      Reset filter
    </button>
  );

  return (
    <section
      className="mm-panel"
      id="menu-meja-panel-menu"
      role="tabpanel"
      aria-labelledby="menu-meja-tab-menu"
      hidden={hidden}
    >
      <div className="mm-toolbar">
        <label className="l-staf-search">
          <Search aria-hidden="true" />
          <input
            type="search"
            placeholder="Cari nama menu…"
            aria-label="Cari menu"
            autoComplete="off"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <div
          className="l-staf-seg"
          role="group"
          aria-label="Filter ketersediaan"
        >
          {availChips.map(([v, label, n]) => (
            <button
              key={v}
              type="button"
              aria-pressed={avail === v}
              onClick={() => setAvail(v)}
            >
              {label}
              <small>{n}</small>
            </button>
          ))}
        </div>
        <span className="mm-meta" aria-live="polite">
          {meta}
        </span>
      </div>
      <div className="l-staf-seg" role="group" aria-label="Filter kategori">
        {chips.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={cat === c.id}
            onClick={() => setCat(c.id)}
          >
            {c.name}
            <small>{c.n}</small>
          </button>
        ))}
      </div>
      <div className="mm-list">
        {sections.length ? (
          sections.map(({ c, items }) => (
            <section
              key={c.id}
              className="mm-sec"
              aria-labelledby={`menu-meja-sec-${c.id}`}
            >
              <header className="mm-sec-head">
                <h2 id={`menu-meja-sec-${c.id}`}>{c.name}</h2>
                <span>{items.length} menu</span>
              </header>
              <div className="mm-grid">
                {items.map((m) => (
                  <MenuCard
                    key={m.id}
                    menu={m}
                    onSoon={onSoon}
                  />
                ))}
                {showAdd ? null : null}
              </div>
            </section>
          ))
        ) : needle ? (
          <EmptyCard
            icon={SearchX}
            title="Menu tidak ditemukan"
            text={`Tidak ada menu dengan kata “${needle}”. Coba kata lain, mis. “kopi” atau “nasi”.`}
            action={reset}
          />
        ) : avail === "off" ? (
          <EmptyCard
            icon={CircleCheck}
            title="Tidak ada menu yang habis"
            text="Semua menu di pilihan ini bisa dipesan pelanggan."
            action={reset}
          />
        ) : (
          <EmptyCard
            icon={Utensils}
            title="Belum ada menu"
            text="Ubah filter, atau tambahkan menu baru."
            action={reset}
          />
        )}
      </div>
    </section>
  );
}

function MenuCard({
  menu: m,
  onSoon,
}: {
  menu: MenuDto;
  onSoon: (label: string) => void;
}) {
  const switchId = `menu-meja-av-${m.id}`;
  const [upPhoto, setUpPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function upload(file: File) {
    setBusy(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(`/api/products/${m.id}/photo`, {
      method: "POST",
      body: fd,
    });
    setBusy(false);
    if (res.ok) setUpPhoto((await res.json()).imageUrl);
    else onSoon("Unggah foto gagal");
  }
  return (
    <article
      className="mm-card"
      data-id={m.id}
      data-off={m.isAvailable ? undefined : ""}
    >
      <button
        type="button"
        className="mm-card-main"
        aria-label={`Ubah ${m.name}, ${rp(m.price)}${m.isAvailable ? "" : ", habis"}`}
        onClick={() => onSoon(`Ubah menu “${m.name}”`)}
      >
        <span className="mm-tile" aria-hidden="true">
          {upPhoto || (m.imageUrl || "").startsWith("/uploads/") ? (
            <img
              src={upPhoto ?? m.imageUrl}
              alt=""
              style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "inherit" }}
            />
          ) : (
            <span className="mm-emo">{m.imageUrl || "🍽️"}</span>
          )}
        </span>
        {!m.isAvailable && (
          <span className="l-staf-chip mm-sold" data-tone="danger">
            Habis
          </span>
        )}
        <span className="mm-card-body">
          <span className="mm-name">{m.name}</span>
          <span className="mm-desc">
            {m.description || "Belum ada deskripsi."}
          </span>
          <span className="mm-bottom">
            <span className="mm-price">{rp(m.price)}</span>
            {m.trackStock ? (
              <span className="mm-stock">
                Stok {m.stockQty}
              </span>
            ) : null}
          </span>
        </span>
      </button>
      <div className="mm-card-foot">
        <div className="mm-avail">
          <label className="l-staf-switch">
            <input
              type="checkbox"
              role="switch"
              id={switchId}
              checked={m.isAvailable}
              onChange={() => onSoon(`Ubah ketersediaan ${m.name}`)}
              aria-label={`${m.name} tersedia`}
            />
            <span />
          </label>
          <label className="mm-avail-txt" htmlFor={switchId}>
            {m.isAvailable ? "Tersedia" : "Habis"}
          </label>
        </div>
        <button
          type="button"
          className="l-staf-iconbtn"
          aria-label={`Unggah foto ${m.name}`}
          title="Unggah foto"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
        >
          <Camera aria-hidden="true" style={{ fontSize: 16 }} />
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void upload(f);
            e.target.value = "";
          }}
        />
      </div>
    </article>
  );
}

/* ---------- Tab Kategori ---------- */

function CategoryPanel({
  hidden,
  onSoon,
}: {
  hidden: boolean;
  onSoon: (label: string) => void;
}) {
  return (
    <section
      className="mm-panel"
      id="menu-meja-panel-kategori"
      role="tabpanel"
      aria-labelledby="menu-meja-tab-kategori"
      hidden={hidden}
    >
      <div className="mm-cat-layout">
        <section className="l-staf-card" aria-labelledby="menu-meja-cat-title">
          <div className="l-staf-card-head">
            <div>
              <h2 id="menu-meja-cat-title">Urutan kategori</h2>
              <p>
                Urutan dari atas ke bawah = urutan tab di aplikasi pelanggan.
              </p>
            </div>
          </div>
          <div className="l-staf-card-body">
            <ol className="mm-cat-list">
              {CATEGORIES.map((c, i) => {
                const ms = MENUS.filter((m) => m.categoryId === c.id);
                const off = ms.filter((m) => !m.isAvailable).length;
                return (
                  <li key={c.id} className="mm-cat-row" data-id={c.id}>
                    <span className="mm-cat-pos" aria-hidden="true">
                      {i + 1}
                    </span>
                    <span className="l-staf-thumb" aria-hidden="true">
                      {ms[0]?.imageUrl ?? "🍽️"}
                    </span>
                    <div className="mm-cat-info">
                      <strong>{c.name}</strong>
                      <small>
                        {ms.length
                          ? `${ms.length} menu${off ? ` · ${off} habis` : ""}`
                          : "Belum ada menu"}
                      </small>
                    </div>
                    <div className="mm-cat-acts">
                      <button
                        type="button"
                        className="l-staf-iconbtn"
                        data-act="cat-up"
                        aria-label={`Naikkan ${c.name}`}
                        title="Naikkan"
                        disabled={i === 0}
                        onClick={() => onSoon(`Naikkan kategori ${c.name}`)}
                      >
                        <ArrowUp
                          aria-hidden="true"
                          style={{ fontSize: 16 }}
                        />
                      </button>
                      <button
                        type="button"
                        className="l-staf-iconbtn"
                        data-act="cat-down"
                        aria-label={`Turunkan ${c.name}`}
                        title="Turunkan"
                        disabled={i === CATEGORIES.length - 1}
                        onClick={() => onSoon(`Turunkan kategori ${c.name}`)}
                      >
                        <ArrowDown
                          aria-hidden="true"
                          style={{ fontSize: 16 }}
                        />
                      </button>
                      <span className="mm-vsep" aria-hidden="true" />
                      <button
                        type="button"
                        className="l-staf-iconbtn"
                        aria-label={`Ubah nama ${c.name}`}
                        title="Ubah nama"
                        onClick={() => onSoon(`Ubah kategori ${c.name}`)}
                      >
                        <Pencil
                          aria-hidden="true"
                          style={{ fontSize: 16 }}
                        />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
            <button
              type="button"
              className="mm-add-row"
              onClick={() => onSoon("Tambah kategori")}
            >
              <Plus aria-hidden="true" />
              Tambah kategori
            </button>
          </div>
        </section>
      </div>
    </section>
  );
}

/* ---------- Tab Meja & QR ---------- */

const AREA_ORDER = ["Dalam", "Teras"];

function TablesPanel({
  hidden,
  onSoon,
}: {
  hidden: boolean;
  onSoon: (label: string) => void;
}) {
  const [filter, setFilter] = useState("all");
  const off = TABLES.filter((t) => !t.isActive).length;
  const chips: [string, string, number][] = [
    ["all", "Semua", TABLES.length],
    ...AREA_ORDER.map((a): [string, string, number] => [
      a,
      a,
      TABLES.filter((t) => t.area === a).length,
    ]),
    ["off", "Nonaktif", off],
  ];
  const list = TABLES.filter(
    (t) =>
      filter === "all" || (filter === "off" ? !t.isActive : t.area === filter),
  );

  return (
    <section
      className="mm-panel"
      id="menu-meja-panel-meja"
      role="tabpanel"
      aria-labelledby="menu-meja-tab-meja"
      hidden={hidden}
    >
      <div className="mm-tbar">
        <div className="l-staf-seg" role="group" aria-label="Filter meja">
          {chips.map(([v, label, n]) => (
            <button
              key={v}
              type="button"
              aria-pressed={filter === v}
              onClick={() => setFilter(v)}
            >
              {label}
              <small>{n}</small>
            </button>
          ))}
        </div>
        <span className="mm-tnote">
          <QrCode aria-hidden="true" style={{ fontSize: 15 }} />
          QR ilustrasi — token asli dibuat server
        </span>
      </div>
      <div className="mm-tgrid">
        {list.map((t) => (
          <TableCard key={t.id} table={t} onSoon={onSoon} />
        ))}
      </div>
    </section>
  );
}

function TableCard({
  table: t,
  onSoon,
}: {
  table: TableDto;
  onSoon: (label: string) => void;
}) {
  const switchId = `menu-meja-ta-${t.id}`;
  return (
    <article
      className="mm-tcard"
      data-id={t.id}
      data-off={t.isActive ? undefined : ""}
    >
      <div className="mm-tc-top">
        <div className="mm-tc-info">
          <span className="mm-tc-label">Meja</span>
          <strong className="mm-tc-no">{t.tableNumber}</strong>
          <span className="mm-tc-area">Area {t.area}</span>
          <span className="mm-tc-badges">
            {t.isActive ? (
              <span className="l-staf-chip" data-tone="positive">
                Aktif
              </span>
            ) : (
              <span className="l-staf-chip" data-tone="plain">
                Nonaktif
              </span>
            )}
          </span>
        </div>
        <button
          type="button"
          className="mm-tc-qr"
          aria-label={`Lihat QR Meja ${t.tableNumber}`}
          title="Lihat QR"
          onClick={() => onSoon(`QR Meja ${t.tableNumber}`)}
        >
          <TableQr code={t.qrToken} size={92} decorative />
        </button>
      </div>
      <div className="mm-tc-foot">
        <button
          type="button"
          className="l-staf-btn"
          data-size="sm"
          onClick={() => onSoon(`QR Meja ${t.tableNumber}`)}
        >
          <QrCode aria-hidden="true" style={{ fontSize: 16 }} />
          Lihat QR
        </button>
        <div className="mm-avail">
          <label className="mm-avail-txt" htmlFor={switchId}>
            {t.isActive ? "Aktif" : "Nonaktif"}
          </label>
          <label className="l-staf-switch">
            <input
              type="checkbox"
              role="switch"
              id={switchId}
              checked={t.isActive}
              onChange={() => onSoon(`Status meja ${t.tableNumber}`)}
              aria-label={`Meja ${t.tableNumber} aktif`}
            />
            <span />
          </label>
        </div>
      </div>
    </article>
  );
}

function EmptyCard({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: typeof Utensils;
  title: string;
  text: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="l-staf-card">
      <div className="l-staf-empty">
        <Icon aria-hidden="true" />
        <strong>{title}</strong>
        <span>{text}</span>
        {action}
      </div>
    </div>
  );
}
