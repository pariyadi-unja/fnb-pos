import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Check,
  CircleAlert,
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

// Tinggi batang grafik mock (persen) — omzet naik sepanjang hari.
const MOCK_BARS = [18, 26, 22, 38, 52, 46, 64, 58, 78, 92, 70, 40];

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
          <a href="#masalah">Masalah</a>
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

      {/* Hero — dua kolom: cerita + mock dashboard */}
      <section className="lp-hero">
        <div>
          <span className="lp-kicker">
            <Smartphone aria-hidden="true" />
            Dibuat untuk satu outlet: kafe, kedai, warung
          </span>
          <h1 className="lp-thesis">
            Jam paling ramai justru jam paling berisiko: salah hitung, pesanan
            hilang, omzet tak tercatat. Rapikan semuanya di satu layar.
          </h1>
          <p className="lp-lede">
            Tamu scan QR di meja → pesanan masuk papan kasir otomatis. Kasir
            geser jalurnya sampai lunas, struk keluar dari printer thermal.
            Owner lihat omzet &amp; menu terlaris dari HP — datanya nyata, bukan
            tebakan.
          </p>
          <div className="lp-hero-cta">
            {session ? (
              <Link
                className="l-staf-btn"
                data-variant="primary"
                data-size="lg"
                href="/kasir"
              >
                Buka papan pesanan
                <ArrowRight aria-hidden="true" />
              </Link>
            ) : (
              <Link
                className="l-staf-btn"
                data-variant="primary"
                data-size="lg"
                href="/login"
              >
                Coba gratis 14 hari
                <ArrowRight aria-hidden="true" />
              </Link>
            )}
            <a className="l-staf-btn" data-size="lg" href="#harga">
              Bandingkan paket
            </a>
          </div>
          <ul className="lp-pain">
            <li>
              <CircleAlert aria-hidden="true" />
              Antrean menumpuk saat jam makan siang?
            </li>
            <li>
              <CircleAlert aria-hidden="true" />
              Sering salah hitung kembalian?
            </li>
            <li>
              <CircleAlert aria-hidden="true" />
              Tidak tahu menu apa yang paling laku?
            </li>
            <li>
              <CircleAlert aria-hidden="true" />
              Catatan omzet hilang saat browser dibersihkan?
            </li>
          </ul>
        </div>

        {/* Mock dashboard: grafik omzet + pesanan masuk */}
        <aside className="lp-mock" aria-label="Contoh tampilan laporan FnB POS">
          <div className="lp-mock-head">
            <strong>Penjualan hari ini</strong>
            <span>▲ naik</span>
          </div>
          <div className="lp-chart" role="img" aria-label="Grafik omzet per jam, jam makan malam paling tinggi">
            {MOCK_BARS.map((h, i) => (
              <i key={i} style={{ height: `${h}%` }} data-hot={h >= 90 ? "" : undefined} />
            ))}
          </div>
          <div className="lp-order-chip">
            <QrCode aria-hidden="true" />
            Meja 07 · 2× Kopi Susu, 1× Croissant
            <small>baru masuk</small>
          </div>
          <div className="lp-mock-rows">
            <div>
              <span>Lunas hari ini</span>
              <b data-up="">Rp 1.840.000</b>
            </div>
            <div>
              <span>Menu terlaris</span>
              <b>Kopi Susu Gula Aren</b>
            </div>
            <div>
              <span>Jam tersibuk</span>
              <b>19.00</b>
            </div>
          </div>
        </aside>
      </section>

      {/* Statistik kepercayaan */}
      <div className="lp-stats">
        <div className="lp-stat">
          <b>
            &lt; 3 <em>dtk</em>
          </b>
          <span>halaman menu tamu terbuka di jaringan seluler</span>
        </div>
        <div className="lp-stat">
          <b>
            0 <em>tulis ulang</em>
          </b>
          <span>pesanan QR masuk papan kasir tanpa diketik ulang</span>
        </div>
        <div className="lp-stat">
          <b>
            24/7 <em>backup</em>
          </b>
          <span>database dibackup harian otomatis di server sendiri</span>
        </div>
      </div>

      {/* Masalah → solusi */}
      <section className="lp-section" id="masalah">
        <h2 className="lp-h2">
          Empat masalah yang kami dengar terus dari pemilik kedai — dan cara
          FnB POS menutupnya
        </h2>
        <div className="lp-grid">
          <article className="l-staf-card lp-card">
            <QrCode aria-hidden="true" />
            <h3>“Kasir jadi botol leher saat ramai”</h3>
            <p>
              Tamu memesan sendiri lewat QR meja — lengkap dengan catatan pribadi
              seperti “tanpa gula”. Pesanan masuk papan dengan bunyi; kasir
              cukup konfirmasi dan geser status.
            </p>
          </article>
          <article className="l-staf-card lp-card">
            <Wallet aria-hidden="true" />
            <h3>“Salah hitung kembalian itu mahal”</h3>
            <p>
              Masukkan uang diterima, kembalian keluar otomatis — nominal kurang
              ditolak sebelum tersimpan. Setiap pembayaran punya nomor struk
              unik yang tak bisa bentrok, bahkan dua kasir bersamaan.
            </p>
          </article>
          <article className="l-staf-card lp-card">
            <BarChart3 aria-hidden="true" />
            <h3>“Aku tidak tahu menu mana yang beneran laku”</h3>
            <p>
              Menu terlaris, jam tersibuk, dan perbandingan antarhari dihitung
              dari transaksi nyata. Promo jam sepi bisa dibuat besok pagi dan
              langsung tahu berapa kali terpakai.
            </p>
          </article>
          <article className="l-staf-card lp-card">
            <ShieldCheck aria-hidden="true" />
            <h3>“Data hilang saat browser dibersihkan”</h3>
            <p>
              Pesanan, shift, dan member tersimpan di PostgreSQL — di-backup
              harian otomatis. Kasir ganti perangkat, owner buka dari rumah:
              data yang sama persis.
            </p>
          </article>
          <article className="l-staf-card lp-card">
            <Printer aria-hidden="true" />
            <h3>“Struk harus keluar dari printer yang sudah ada”</h3>
            <p>
              Thermal 58/80 mm langsung dari browser kasir, plus cadangan PDF.
              Cetak ulang kapan saja — siapa, kapan, berapa kali: tercatat.
            </p>
          </article>
          <article className="l-staf-card lp-card">
            <Users aria-hidden="true" />
            <h3>“Pelanggan setia tidak dikenali”</h3>
            <p>
              Nomor HP tamu otomatis jadi member: harga khusus per menu, poin
              bertambah tiap belanja, dan bisa ditukar jadi potongan di kasir.
            </p>
          </article>
        </div>
      </section>

      {/* Cerita owner */}
      <section className="lp-section">
        <blockquote className="lp-quote">
          <p>
            “Dulu jam ramai kasir kami nulis ulang semua pesanan QR ke buku.
            Sekarang tamu kirim sendiri, kami tinggal geser status — dan jam
            19.00 tahu persis menu apa yang harus disiapkan lebih banyak.”
          </p>
          <cite>Pemilik kedai kopi — pilot awal FnB POS</cite>
        </blockquote>
      </section>

      {/* Paket harga */}
      <section className="lp-section" id="fitur">
        <h2 className="lp-h2">Semua yang dibutuhkan satu outlet — tidak dijual pecahan</h2>
        <div className="lp-grid">
          <article className="l-staf-card lp-card">
            <QrCode aria-hidden="true" />
            <h3>Self-order QR termasuk</h3>
            <p>
              Menu publik per meja, keranjang, catatan per item — banyak
              kompetitor menjual ini sebagai add-on.
            </p>
          </article>
          <article className="l-staf-card lp-card">
            <Users aria-hidden="true" />
            <h3>Member &amp; promo termasuk</h3>
            <p>
              Poin, harga khusus member, dan promo jam sepi — bukan paket
              “marketing suite” terpisah.
            </p>
          </article>
          <article className="l-staf-card lp-card">
            <ShieldCheck aria-hidden="true" />
            <h3>Data di server milikmu</h3>
            <p>
              Bukan terkunci di cloud vendor. Backup harian otomatis, bisa
              dibawa pindah.
            </p>
          </article>
        </div>
      </section>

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
        <span>FnB POS — dibangun bersama kafe &amp; warung di Yogyakarta.</span>
        <span className="lp-sep">·</span>
        <span>Butuh onboarding? Hubungi pemilik akun.</span>
      </footer>
    </main>
  );
}
