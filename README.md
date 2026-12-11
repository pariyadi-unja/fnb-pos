# FnB POS Digital

Aplikasi web POS (Point of Sale) untuk kafe/warung satu outlet: papan pesanan kasir, pesanan manual & pembayaran dengan struk thermal, shift kasir, laporan owner, kelola menu/meja/QR, member & poin, serta self-order QR tamu — dibangun dengan **Next.js 15 (App Router) + React 19 + TypeScript**.

## Status

**Backend nyata sudah berjalan**: PostgreSQL 16 (Drizzle ORM), login & peran di server (Better Auth), API internal tervalidasi, self-order QR tamu, member & poin, SSE papan kasir, dan deployment Docker Compose. Data tiruan hanya tersisa sebagai fallback di layar lama yang belum ditukar penuh.

### Produksi (VPS)
- URL: `http://stage-fnb1.netclean.id:8080` (HTTPS menyusul; port 80/443 masih dipakai layanan lama di VPS)
- Stack: `compose.prod.yaml` — web (Dockerfile) + PostgreSQL 16 + Caddy
- Backup harian otomatis `pg_dump` (jam 02:15, disimpan 14 hari di `~/fnb-pos/backups/`)
- Migrasi skema: `docker compose -f compose.prod.yaml exec web npx drizzle-kit migrate`
- Seed data awal & akun owner: `scripts/seed.ts`

## Halaman

| Halaman | Route | Peran |
|---|---|---|
| Login email & password | `/login` | semua |
| Papan pesanan kasir (4 jalur) | `/kasir` | kasir & owner |
| Pesanan manual | `/kasir/manual` | kasir & owner |
| Pembayaran + struk 58/80 mm | `/kasir/bayar?order=A-xxx` | kasir & owner |
| Shift kasir (buka/tutup) | `/shift` | kasir & owner |
| Riwayat transaksi | `/riwayat` | kasir & owner |
| Laporan penjualan | `/penjualan` | owner |
| Pantauan "Hari ini" | `/hari-ini` | owner |
| Kelola menu, meja & QR | `/menu-meja` | owner |
| Member & poin | `/member` | kasir & owner |
| Data: migrasi & backup | `/data` | owner |
| **Menu publik self-order** | `/t/<token QR meja>` | tamu (tanpa login) |

## Menjalankan

```bash
cd apps/web
npm install
npm run dev        # http://localhost:3000
npm run build      # verifikasi typecheck + build produksi
```

### Akun demo (mode frontend saja)

| Peran | Email | Password |
|---|---|---|
| Pemilik | `owner@kedaisenja.id` | `owner123` |
| Kasir | `kasir@kedaisenja.id` | `kasir123` |

Alur cepat untuk mencoba: login → buka shift di `/shift` → terima pesanan di `/kasir` (tombol *Simulasi pesanan QR*) → bayar → struk → tutup shift → lihat `/penjualan` & `/riwayat`.

### Uji self-order tamu

Buka `/menu-meja` → *Lihat QR* pada sebuah meja → salin token dari tautan (`/t/<token>`) → buka di tab lain → pilih menu, catatan, (opsional) nomor HP → **Kirim pesanan** → pesanan muncul otomatis di papan `/kasir` (sinkron antar-tab; kanal push server menyusul).

## Struktur

```
apps/web/
  src/
    app/                  # App Router: grup (app) staf, (auth) login, /t/<token> publik
    components/           # kasir, manual, bayar, shift, riwayat, sales, menu, guest, member, dataops, auth, fnb (kit)
    features/             # lapisan data per fitur (kasir, menu, shift, sales, riwayat, member, promo, guest, manual, auth)
    lib/                  # domain (aturan & format), sesi, hook waktu/koneksi
    styles/               # design tokens (Sunlit Ledger) + kit komponen + CSS per halaman
```

Desain mengikuti tema **Sunlit Ledger** (canvas krem, tombol pil hitam, aksen oranye) yang diadopsi dari repo referensi `iul-fnb`.

## QA

E2E Playwright (lokal, PostgreSQL dev): `npx playwright test`
- `login → papan kasir`
- `pesanan tamu via API → muncul di papan (SSE + fallback polling 30 detik)`

## Konvensi penting

- Semua data demo memakai `localStorage` dengan kunci berversi (`fnbpos:orders:v2`, `fnbpos:shifts:v1`, `fnbpos:members:v1`, dst.) — tombol reset tersedia di halaman masing-masing.
- Bentuk hook data (`useOrders`, dst.) dirancang agar penukaran ke API server tidak mengubah komponen.
- Nomor pesanan (`A-xxx`) dan nomor struk (`R-YYYYMMDD-xxx`) unik per hari; perhitungan total memakai `computeTotals` (subtotal − diskon + pajak + service charge).

## Roadmap (dari PRD)

1. **Backend nyata**: PostgreSQL 16 + Drizzle ORM, Better Auth (sesi & peran di server), API internal tervalidasi, Docker Compose (web + DB + reverse proxy).
2. **Push realtime**: SSE dengan cadangan polling 10 detik + penanda "terputus".
3. **Mesin promo & poin di server**: validasi jadwal/minimal belanja, satu promo per pesanan, pencatatan pemakaian.
4. Halaman status pesanan tamu (tautan unik, tanpa data keuangan).

## Laporan masalah & kontribusi

Repo internal proyek — gunakan issue GitHub atau hubungi pemilik repo.
