"use client";

import { useMemo, useRef, useState } from "react";
import {
  CloudOff,
  Database,
  Download,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  UploadCloud,
} from "lucide-react";
import { tglPanjang, hhmm } from "@/lib/domain";
import { useToast } from "@/components/fnb/dialog";
import { Dialog } from "@/components/fnb/dialog";
import { StafPage } from "@/components/fnb/shell";
import { useSessionUser } from "@/components/fnb/session-context";
import { isActive, isPaid, loadStore, resetStore, saveStore, type OrderStore } from "@/features/kasir/data";
import { loadShifts, resetShiftStore, saveShifts, type ShiftStore } from "@/features/shift/data";
import { CATEGORIES, MENUS, TABLES } from "@/features/menu/data";

const TITLE = "Data & Sinkron";
const MIGRATED_KEY = "fnbpos:migrated:v1";

function readMigrated(): boolean {
  try {
    return localStorage.getItem(MIGRATED_KEY) === "1";
  } catch {
    return false;
  }
}

/** Halaman utama data operasional: di mana data hidup, ekspor/impor, reset. */
export function DataScreen() {
  const toast = useToast();
  const [orders, setOrders] = useState(() => loadStore());
  const [shifts, setShifts] = useState(() => loadShifts());
  const [now, setNow] = useState(() => Date.now());
  const [confirmReset, setConfirmReset] = useState(false);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [migrated, setMigrated] = useState(() => readMigrated());
  const fileRef = useRef<HTMLInputElement>(null);

  const session = useSessionUser();
  const counts = useMemo(() => {
    const list = orders.orders;
    return {
      ordersActive: list.filter(isActive).length,
      ordersPaid: list.filter(isPaid).length,
      ordersCancelled: list.filter((o) => o.status === "cancelled").length,
      shiftsOpen: shifts.shifts.filter((s) => s.status === "open").length,
      shiftsClosed: shifts.shifts.filter((s) => s.status === "closed").length,
      menus: MENUS.length,
      menusOff: MENUS.filter((m) => !m.isAvailable).length,
      tables: TABLES.length,
      tablesActive: TABLES.filter((t) => t.isActive).length,
      categories: CATEGORIES.length,
    };
  }, [orders, shifts]);

  function refresh() {
    setOrders(loadStore());
    setShifts(loadShifts());
    setNow(Date.now());
  }

  /** Ekspor seluruh data demo lokal sebagai satu file JSON. */
  function exportJson() {
    const payload = {
      app: "fnb-pos",
      schema: 2,
      exportedAt: new Date().toISOString(),
      orders: orders,
      shifts: shifts,
      menus: { categories: CATEGORIES, items: MENUS },
      tables: TABLES,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `backup-fnb-pos-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast("Cadangan data diunduh (JSON)");
  }

  /** Impor cadangan JSON: validasi lalu tulis ulang store lokal. */
  function importJson(file: File) {
    file
      .text()
      .then((text) => {
        const data = JSON.parse(text) as {
          app?: string;
          schema?: number;
          orders?: OrderStore;
          shifts?: ShiftStore;
        };
        if (data.app !== "fnb-pos" || data.schema !== 2) {
          throw new Error("File bukan cadangan FnB POS (schema tidak cocok).");
        }
        if (data.orders?.v === 2 && Array.isArray(data.orders.orders)) {
          saveStore(data.orders);
        }
        if (data.shifts?.v === 1 && Array.isArray(data.shifts.shifts)) {
          saveShifts(data.shifts);
        }
        refresh();
        toast(`Data diimpor — ${data.orders?.orders.length ?? 0} pesanan, ${data.shifts?.shifts.length ?? 0} shift`);
      })
      .catch((e: unknown) =>
        toast(e instanceof Error ? e.message : "Gagal membaca file cadangan."),
      );
  }

  /** Kirim data lokal ke server (migrasi sekali jalan). */
  async function migrateNow() {
    setPreview(false);
    try {
      const res = await fetch("/api/migrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          app: "fnb-pos",
          schema: 2,
          orders: orders,
          shifts: shifts,
        }),
      });
      const d = (await res.json().catch(() => ({}))) as {
        imported?: number;
        skipped?: number;
        shiftsImported?: number;
        message?: string;
      };
      if (!res.ok) throw new Error(d.message ?? "Gagal mengimpor.");
      try {
        localStorage.setItem(MIGRATED_KEY, "1");
        setMigrated(true);
      } catch {
        /* abaikan */
      }
      toast(
        `Migrasi selesai — ${d.imported ?? 0} pesanan & ${d.shiftsImported ?? 0} shift diimpor (${d.skipped ?? 0} dilewati)`,
      );
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal mengimpor ke server.");
    }
  }

  function resetAll() {
    setOrders(resetStore());
    setShifts(resetShiftStore());
    setConfirmReset(false);
    toast("Semua data demo direset ke kondisi awal");
  }

  return (
    <StafPage id="data" title={TITLE}>
      <main aria-label={TITLE} className="p-data">
        <div className="d-context">
          <span>
            {`Diperiksa ${tglPanjang(now)} · ${hhmm(now)}${
              session ? ` · ${session.name}` : ""
            }`}
          </span>
        </div>

        {/* Koneksi server */}
        <section className="l-staf-alert d-server" data-tone="neutral">
          <CloudOff aria-hidden="true" />
          <div className="d-grow">
            <strong>
              Data masih tersimpan di browser perangkat ini (mode demo).
            </strong>{" "}
            Server &amp; database (PostgreSQL + API internal) menyusul di fase
            backend — setelah itu kasir dan owner melihat data yang sama dari
            perangkat berbeda, dan halaman ini menjadi pusat status sinkron.
          </div>
          <button
            type="button"
            className="l-staf-btn"
            data-size="sm"
            onClick={() => toast("Uji koneksi server — menyusul di fase backend")}
          >
            Uji koneksi
          </button>
        </section>

        {/* Migrasi sekali jalan */}
        <section className="l-staf-card" aria-label="Migrasi data ke server">
          <div className="l-staf-card-head">
            <div>
              <h2>Migrasi sekali jalan ke server</h2>
              <p>
                Data demo di browser ini akan diimpor ke server saat pertama
                kali memakai versi baru. Pratinjau dulu, baru kirim.
              </p>
            </div>
            <span
              className="l-staf-chip"
              data-tone={migrated ? "positive" : "plain"}
            >
              {migrated ? "Sudah dikirim (arsip)" : "Belum dimigrasi"}
            </span>
          </div>
          <div className="l-staf-card-body">
            <div className="d-nums d-migrate">
              <div>
                <span>Pesanan</span>
                <strong>
                  {orders.orders.length}
                  <small>{` · ${counts.ordersPaid} lunas · ${counts.ordersActive} aktif`}</small>
                </strong>
              </div>
              <div>
                <span>Shift</span>
                <strong>
                  {shifts.shifts.length}
                  <small>{` · ${counts.shiftsClosed} ditutup`}</small>
                </strong>
              </div>
              <div>
                <span>Menu</span>
                <strong>
                  {counts.menus}
                  <small>{` · ${counts.categories} kategori`}</small>
                </strong>
              </div>
              <div>
                <span>Meja</span>
                <strong>
                  {counts.tables}
                  <small>{` · ${counts.tablesActive} aktif`}</small>
                </strong>
              </div>
            </div>
            <div className="d-actions">
              <button
                type="button"
                className="l-staf-btn"
                data-variant="primary"
                onClick={() => setPreview(true)}
              >
                <UploadCloud aria-hidden="true" />
                Pratinjau &amp; kirim ke server
              </button>
            </div>
            <p className="l-staf-hint">
              Setelah server aktif, tombol ini mengirim seluruh data di atas
              sekali jalan; data di browser hanya menjadi arsip.
            </p>
          </div>
        </section>

        {/* Isi data */}
        <section className="d-cards" aria-label="Isi data lokal">
          <div className="l-staf-card">
            <div className="l-staf-card-head">
              <div>
                <h2>Pesanan</h2>
                <p>Transaksi &amp; pembayaran di penyimpanan browser.</p>
              </div>
              <span className="l-staf-chip" data-tone="plain">
                localStorage
              </span>
            </div>
            <div className="l-staf-card-body">
              <div className="d-nums">
                <div>
                  <span>Aktif</span>
                  <strong>{counts.ordersActive}</strong>
                </div>
                <div>
                  <span>Lunas</span>
                  <strong>{counts.ordersPaid}</strong>
                </div>
                <div>
                  <span>Batal</span>
                  <strong>{counts.ordersCancelled}</strong>
                </div>
              </div>
              <p className="l-staf-hint">
                Nomor pesanan berikutnya: {orders.orders.length ? "lanjut dari data terakhir" : "A-108"}
              </p>
            </div>
          </div>

          <div className="l-staf-card">
            <div className="l-staf-card-head">
              <div>
                <h2>Shift</h2>
                <p>Kas awal/akhir &amp; riwayat tutup shift.</p>
              </div>
              <span className="l-staf-chip" data-tone="plain">
                localStorage
              </span>
            </div>
            <div className="l-staf-card-body">
              <div className="d-nums">
                <div>
                  <span>Aktif</span>
                  <strong>{counts.shiftsOpen}</strong>
                </div>
                <div>
                  <span>Ditutup</span>
                  <strong>{counts.shiftsClosed}</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="l-staf-card">
            <div className="l-staf-card-head">
              <div>
                <h2>Menu &amp; Meja</h2>
                <p>Kategori, menu + stok, meja + token QR.</p>
              </div>
              <span className="l-staf-chip" data-tone="plain">
                data contoh
              </span>
            </div>
            <div className="l-staf-card-body">
              <div className="d-nums">
                <div>
                  <span>Kategori</span>
                  <strong>{counts.categories}</strong>
                </div>
                <div>
                  <span>Menu</span>
                  <strong>
                    {counts.menus}
                    <small> · {counts.menusOff} habis</small>
                  </strong>
                </div>
                <div>
                  <span>Meja</span>
                  <strong>
                    {counts.tables}
                    <small> · {counts.tablesActive} aktif</small>
                  </strong>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Cadangan & pemeliharaan */}
        <section className="l-staf-card" aria-label="Cadangan data">
          <div className="l-staf-card-head">
            <div>
              <h2>Cadangan &amp; pemulihan</h2>
              <p>
                Selagi menunggu server, data demo bisa disimpan sebagai file
                dan dikembalikan kapan saja — pola yang sama dipakai backup
                harian database nantinya.
              </p>
            </div>
            <span className="l-staf-chip" data-tone="positive">
              <ShieldCheck aria-hidden="true" />
              Aman lokal
            </span>
          </div>
          <div className="l-staf-card-body d-actions">
            <button
              type="button"
              className="l-staf-btn"
              data-variant="primary"
              onClick={exportJson}
            >
              <Download aria-hidden="true" />
              Unduh cadangan (JSON)
            </button>
            <button
              type="button"
              className="l-staf-btn"
              onClick={() => fileRef.current?.click()}
            >
              <Upload aria-hidden="true" />
              Impor cadangan
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importJson(f);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              className="l-staf-btn"
              onClick={refresh}
              title="Baca ulang isi penyimpanan"
            >
              <RefreshCw aria-hidden="true" />
              Segarkan
            </button>
            <button
              type="button"
              className="l-staf-btn"
              data-variant="danger"
              onClick={() => setConfirmReset(true)}
            >
              <Trash2 aria-hidden="true" />
              Reset semua data demo
            </button>
          </div>
        </section>

        <p className="l-staf-hint d-note">
          <Database aria-hidden="true" style={{ fontSize: 14 }} />
          Rencana server: PostgreSQL 16 + Drizzle ORM, autentikasi Better Auth,
          dan API internal di aplikasi Next.js ini (PRD Plan 2 §5).
        </p>

        <Dialog
          open={confirmReset}
          onClose={() => setConfirmReset(false)}
          size="sm"
          labelledBy="data-reset-title"
        >
          <div className="l-staf-dialog-head">
            <div>
              <h2 id="data-reset-title">Reset semua data demo?</h2>
              <p>Pesanan, shift, dan isi menu &amp; meja kembali ke contoh awal.</p>
            </div>
          </div>
          <div className="l-staf-dialog-body">
            <p className="l-staf-hint">
              Sesi login tidak ikut dihapus. Data yang sudah diekspor sebagai
              file tidak terpengaruh.
            </p>
          </div>
          <div className="l-staf-dialog-foot">
            <button
              className="l-staf-btn"
              type="button"
              onClick={() => setConfirmReset(false)}
            >
              Batal
            </button>
            <button
              className="l-staf-btn"
              data-variant="danger"
              type="button"
              onClick={resetAll}
            >
              <Trash2 aria-hidden="true" />
              Ya, reset
            </button>
          </div>
        </Dialog>

        {/* Pratinjau migrasi */}
        <Dialog
          open={preview}
          onClose={() => setPreview(false)}
          size="sm"
          labelledBy="data-mig-title"
        >
          <div className="l-staf-dialog-head">
            <div>
              <h2 id="data-mig-title">Kirim data ke server?</h2>
              <p>Pratinjau isi yang akan diimpor sekali jalan.</p>
            </div>
          </div>
          <div className="l-staf-dialog-body">
            <div className="d-nums d-migrate">
              <div>
                <span>Pesanan</span>
                <strong>{orders.orders.length}</strong>
              </div>
              <div>
                <span>Shift</span>
                <strong>{shifts.shifts.length}</strong>
              </div>
              <div>
                <span>Kategori &amp; menu</span>
                <strong>{`${counts.categories} · ${counts.menus}`}</strong>
              </div>
              <div>
                <span>Meja &amp; QR</span>
                <strong>{counts.tables}</strong>
              </div>
            </div>
            <p className="l-staf-hint" style={{ marginTop: "var(--space-3)" }}>
              Konfirmasi mengirim seluruh data di atas ke database server;
              browser ini menjadi arsip. Data dengan nomor yang sudah ada
              dilewati.
            </p>
          </div>
          <div className="l-staf-dialog-foot">
            <button
              className="l-staf-btn"
              type="button"
              onClick={() => setPreview(false)}
            >
              Kembali
            </button>
            <button
              className="l-staf-btn"
              data-variant="primary"
              type="button"
              disabled={busy}
              onClick={() => void migrateNow()}
            >
              <UploadCloud aria-hidden="true" />
              {busy ? "Mengimpor…" : "Kirim ke server"}
            </button>
          </div>
        </Dialog>
      </main>
    </StafPage>
  );
}
