import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Check,
  Printer,
  QrCode,
  ShieldCheck,
  Smartphone,
  Users,
  Wallet,
} from "lucide-react";
import { serverSession } from "@/lib/auth-server";

// Landing publik di route awal — storytelling + paket harga, sebelum masuk.

export const metadata = {
  title: "FnB POS — Kasir modern untuk kafe & warung",
};

const PAKET = [
  {
    name: "Starter",
    tagline: "Untuk warung yang baru mulai rapi",
    price: "149",
    fitur: [
      "1 perangkat kasir",
      "Papan pesanan 4 jalur",
      "Struk thermal 58/80 mm",
      "Laporan penjualan harian",
    ],
    cta: "Mulai gratis 14 hari",
    unggulan: false,
    ref: "hemat vs Qasir Lite",
  },
  {
    name: "Bisnis",
    tagline: "Paling dipilih kafe & kedai",
    price: "299",
    fitur: [
      "Semua fitur Starter",
      "Self-order QR di meja tamu",
      "Member, poin & promo",
      "Multi-perangkat & multi-kasir",
      "Laporan menu terlaris & jam tersibuk",
    ],
    cta: "Mulai gratis 14 hari",
    unggulan: true,
    ref: "±40% di bawah Moka/Majoo",
  },
  {
    name: "Outlet",
    tagline: "Untuk kedai yang serius skala",
    price: "499",
    fitur: [
      "Semua fitur Bisnis",
      "Kasir tanpa batas perangkat",
      "Kendali stok & bahan",
      "Data di server milikmu sendiri",
    ],
    cta: "Hubungi kami",
    unggulan: false,
    ref: "tetap 1 outlet, tanpa biaya cabang",
  },
];

export default async function LandingPage() {
  const session = await serverSession();

  return (
    <main className="pl-app" data-page="landing">
      <header className="lp-nav">
        <span className="lp-brand">
          <span className="l-staf-mono" aria-hidden="true">
            KS
          </span>
          <b>FnB POS</b>
        </span>
        <nav className="lp-navlinks">
          <a href="#fitur">Fitur</a>
          <a href="#harga">Harga</a>
          {session ? (
            <Link className="l-staf-btn" data-variant="primary" href="/kasir">
              Buka aplikasi
              <ArrowRight aria-hidden="true" />
            </Link>
          ) : (
            <Link className="l-staf-btn" data-variant="primary" href="/login">
              Masuk
              <ArrowRight aria-hidden="true" />
            </Link>
          )}
        </nav>
      </header>

      {/* Hero — storytelling */}
      <section className="lp-hero">
        <span className="lp-kicker">
          <Smartphone aria-hidden="true" />
          Dibuat untuk satu outlet: kafe, kedai, warung
        </span>
        <h1 className="lp-thesis">
          Antrean kasir tidak harus jadi hambatan. Catat, antar, terima uang —
          satu layar, tanpa kerja manual.
        </h1>
        <p className="lp-lede">
          Pesanan dari tamu yang scan QR di meja masuk otomatis ke papan kasir.
          Kasir tinggal geser jalurnya: diproses → siap → diantar → lunas, lalu
          struk keluar dari printer thermal. Owner memantau omzet dari HP di
          rumah — data yang sama, tanpa refresh manual, tanpa data hilang saat
          browser ditutup.
        </p>
        <div className="lp-hero-cta">
          {session ? (
            <Link className="l-staf-btn" data-variant="primary" data-size="lg" href="/kasir">
              Buka papan pesanan
              <ArrowRight aria-hidden="true" />
            </Link>
          ) : (
            <Link className="l-staf-btn" data-variant="primary" data-size="lg" href="/login">
              Coba masuk sekarang
              <ArrowRight aria-hidden="true" />
            </Link>
          )}
          <a className="l-staf-btn" data-size="lg" href="#harga">
            Lihat paket harga
          </a>
        </div>
        <p className="lp-micro">
          Tanpa install aplikasi untuk tamu · Struk thermal 58/80 mm · Data di
          server milik sendiri
        </p>
      </section>

      {/* Masalah → solusi */}
      <section className="lp-section" id="fitur">
        <h2 className="lp-h2">Dibangun dari masalah nyata di lapangan</h2>
        <div className="lp-grid">
          <article className="l-staf-card lp-card">
            <QrCode aria-hidden="true" />
            <h3>Tamu memesan sendiri</h3>
            <p>
              QR di meja membuka menu publik. Tamu pilih menu, tulis catatan
              (tanpa gula, ekstra pedas), kirim — kasir tidak mengetik apa pun.
              Meja yang masih punya pesanan aktif diberi peringatan.
            </p>
          </article>
          <article className="l-staf-card lp-card">
            <Wallet aria-hidden="true" />
            <h3>Bayar tanpa salah hitung</h3>
            <p>
              Kasir masukkan uang diterima, sistem langsung menghitung
              kembalian dan menolak nominal kurang. Tunai atau QRIS manual —
              semua tercatat dengan nomor struk unik.
            </p>
          </article>
          <article className="l-staf-card lp-card">
            <Printer aria-hidden="true" />
            <h3>Struk thermal keluar dalam detik</h3>
            <p>
              Struk 58/80 mm memuat item + catatan, pajak, service charge, uang
              diterima dan kembalian. Cetak ulang kapan saja — waktu dan jumlah
              cetak tercatat.
            </p>
          </article>
          <article className="l-staf-card lp-card">
            <Users aria-hidden="true" />
            <h3>Member & promo yang dipakai sungguhan</h3>
            <p>
              Nomor HP jadi identitas member: harga khusus otomatis, poin
              bertambah tiap belanja, tukar jadi potongan. Promo jam sepi dengan
              jadwal hari + jam — dipakai berapa kali, tercatat.
            </p>
          </article>
          <article className="l-staf-card lp-card">
            <BarChart3 aria-hidden="true" />
            <h3>Laporan yang bisa dipercaya</h3>
            <p>
              Menu terlaris, jam tersibuk, perbandingan antarhari — dihitung dari
              transaksi server, bukan perkiraan. Buka dari HP kapan saja.
            </p>
          </article>
          <article className="l-staf-card lp-card">
            <ShieldCheck aria-hidden="true" />
            <h3>Data milikmu, di servermu</h3>
            <p>
              Bukan data yang tinggal di browser kasir. PostgreSQL dengan backup
              harian otomatis; kasir dan owner melihat data yang sama persis,
              dari perangkat apa pun.
            </p>
          </article>
        </div>
      </section>

      {/* Paket harga */}
      <section className="lp-section" id="harga">
        <h2 className="lp-h2">Harga yang masuk akal untuk satu outlet</h2>
        <p className="lp-sub">
          POS sejenis di Indonesia umumnya Rp 250–350 ribu/bulan. Kami mulai
          lebih rendah — dan QR self-order tidak dijual terpisah.
        </p>
        <div className="lp-paket">
          {PAKET.map((p) => (
            <article
              key={p.name}
              className={`l-staf-card lp-price${p.unggulan ? " lp-unggulan" : ""}`}
            >
              {p.unggulan ? (
                <span className="l-staf-chip" data-tone="accent">
                  Paling dipilih
                </span>
              ) : null}
              <h3>{p.name}</h3>
              <p className="lp-tagline">{p.tagline}</p>
              <p className="lp-harga">
                <b>Rp {p.price}rb</b>
                <span>/bulan</span>
              </p>
              <small className="lp-ref">{p.ref}</small>
              <ul>
                {p.fitur.map((f) => (
                  <li key={f}>
                    <Check aria-hidden="true" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                className="l-staf-btn"
                data-variant={p.unggulan ? "primary" : undefined}
                data-block=""
                href="/login"
              >
                {p.cta}
              </Link>
            </article>
          ))}
        </div>
        <p className="lp-micro lp-tengah">
          Semua paket: satu outlet · backup harian otomatis · tanpa kontrak
          tahunan.
        </p>
      </section>

      <footer className="lp-footer">
        <span>
          FnB POS — dibangun bersama kafe &amp; warung di Yogyakarta.
        </span>
        <span className="lp-sep">·</span>
        <span>Butuh onboarding? Hubungi pemilik akun.</span>
      </footer>
    </main>
  );
}
