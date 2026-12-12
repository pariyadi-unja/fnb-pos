import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  CreditCard,
  PackageCheck,
  Printer,
  QrCode,
  Smartphone,
  Users,
  Wallet,
} from "lucide-react";
import { serverSession } from "@/lib/auth-server";

export const metadata = {
  title: "FnB POS — Kasir untuk kafe, kedai & warung",
  description:
    "Satukan pesanan QR dan kasir, pembayaran, struk, serta laporan penjualan dalam satu POS untuk usaha kuliner satu outlet.",
};

const PAKET = [
  {
    name: "Starter",
    tagline: "Untuk mulai tertib di satu kasir",
    price: "149",
    fitur: [
      "1 perangkat kasir",
      "Papan pesanan 4 jalur",
      "Struk thermal 58/80 mm",
      "Laporan penjualan harian",
    ],
    badge: "",
  },
  {
    name: "Bisnis",
    tagline: "Untuk layanan meja dan pelanggan tetap",
    price: "299",
    fitur: [
      "Semua fitur Starter",
      "Self-order QR di meja tamu",
      "Member, poin & promo",
      "Multi-perangkat & multi-kasir",
      "Laporan menu terlaris & jam tersibuk",
    ],
    badge: "Self-order QR",
  },
  {
    name: "Outlet",
    tagline: "Untuk tim dengan kebutuhan perangkat lebih luas",
    price: "499",
    fitur: [
      "Semua fitur Bisnis",
      "Kasir tanpa batas perangkat",
      "Kendali stok & bahan",
      "Data di server yang dikelola sendiri",
    ],
    badge: "Kontrol stok",
  },
];

// Tinggi batang ilustrasi pada pratinjau dashboard.
const MOCK_BARS = [18, 26, 22, 38, 52, 46, 64, 58, 78, 92, 70, 40];

export default async function LandingPage() {
  const session = await serverSession();

  return (
    <main className="pl-app" data-page="landing">
      <header className="lp-nav">
        <Link className="lp-brand" href="/" aria-label="FnB POS beranda">
          <span className="l-staf-mono" aria-hidden="true">
            F
          </span>
          <span>
            <b>FnB POS</b>
            <small>Kasir untuk usaha kuliner</small>
          </span>
        </Link>
        <nav className="lp-navlinks" aria-label="Navigasi utama">
          <a href="#cara-kerja">Cara kerja</a>
          <a href="#fitur">Fitur</a>
          <a href="#harga">Paket &amp; harga</a>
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

      <section className="lp-hero" aria-labelledby="lp-hero-title">
        <div className="lp-hero-copy">
          <span className="lp-kicker">
            <Smartphone aria-hidden="true" />
            POS untuk kafe, kedai &amp; warung satu outlet
          </span>
          <h1 className="lp-thesis" id="lp-hero-title">
            Pesanan rapi. <span>Pelayanan sigap.</span> Penjualan lebih jelas.
          </h1>
          <p className="lp-lede">
            Satukan pesanan dari kasir dan QR meja, proses pembayaran, cetak
            struk, lalu pantau penjualan dari satu aplikasi. Tim fokus melayani;
            kamu punya gambaran yang lebih jelas tentang operasional kedai.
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
              <a
                className="l-staf-btn"
                data-variant="primary"
                data-size="lg"
                href="#harga"
              >
                Lihat paket &amp; harga
                <ArrowRight aria-hidden="true" />
              </a>
            )}
            <a className="l-staf-btn" data-size="lg" href="#cara-kerja">
              Lihat cara kerja
            </a>
          </div>
          <ul className="lp-hero-assurances" aria-label="Ringkasan manfaat">
            <li>
              <Check aria-hidden="true" /> Tamu pesan dari browser
            </li>
            <li>
              <Check aria-hidden="true" /> Mulai Rp149rb/bulan
            </li>
          </ul>
        </div>

        <aside
          className="lp-mock"
          aria-label="Ilustrasi tampilan ringkasan penjualan FnB POS"
        >
          <div className="lp-mock-top">
            <span className="lp-mock-label">Contoh tampilan</span>
            <span className="lp-mock-context">Kasir &amp; owner</span>
          </div>
          <div className="lp-mock-head">
            <div>
              <small>RINGKASAN OUTLET</small>
              <strong>Penjualan hari ini</strong>
            </div>
            <span>Ilustrasi</span>
          </div>
          <div
            className="lp-chart"
            role="img"
            aria-label="Ilustrasi grafik penjualan per jam"
          >
            {MOCK_BARS.map((height, index) => (
              <i
                key={index}
                style={{ height: `${height}%` }}
                data-hot={height >= 90 ? "" : undefined}
              />
            ))}
          </div>
          <div className="lp-order-chip">
            <span className="lp-order-icon" aria-hidden="true">
              <QrCode />
            </span>
            <span className="lp-order-copy">
              <b>Pesanan baru · Meja 07</b>
              <small>2× Kopi Susu · 1× Croissant</small>
            </span>
            <small className="lp-order-status">Masuk</small>
          </div>
          <div className="lp-mock-rows">
            <div>
              <span>Omzet hari ini</span>
              <b>Rp 1.840.000</b>
            </div>
            <div>
              <span>Menu terlaris</span>
              <b>Kopi Susu Gula Aren</b>
            </div>
            <div>
              <span>Waktu ramai</span>
              <b>19.00</b>
            </div>
          </div>
          <small className="lp-mock-note">
            Angka dan pesanan di atas hanya ilustrasi.
          </small>
        </aside>
      </section>

      <div className="lp-proofbar" aria-label="Manfaat utama FnB POS">
        <div className="lp-proofitem">
          <span className="lp-proof-icon" aria-hidden="true">
            <QrCode />
          </span>
          <span>
            <b>Pesanan dalam satu papan</b>
            <small>QR meja dan pesanan kasir terlihat dalam satu alur.</small>
          </span>
        </div>
        <div className="lp-proofitem">
          <span className="lp-proof-icon" aria-hidden="true">
            <CreditCard />
          </span>
          <span>
            <b>Pembayaran lebih tertib</b>
            <small>Transaksi, kembalian, dan struk tercatat per pesanan.</small>
          </span>
        </div>
        <div className="lp-proofitem">
          <span className="lp-proof-icon" aria-hidden="true">
            <BarChart3 />
          </span>
          <span>
            <b>Laporan siap ditinjau</b>
            <small>Pantau penjualan dan menu yang paling diminati.</small>
          </span>
        </div>
      </div>

      <section className="lp-section lp-how" id="cara-kerja">
        <div className="lp-section-head">
          <div>
            <span className="lp-eyebrow">Alur simpel untuk tim</span>
            <h2 className="lp-h2">Dari pesanan masuk sampai evaluasi harian.</h2>
          </div>
          <p className="lp-sub">
            Semua dimulai dari alur kerja yang sudah akrab bagi kedai—dengan
            pencatatan yang lebih rapi untuk kasir maupun pemilik.
          </p>
        </div>
        <div className="lp-steps">
          <article className="l-staf-card lp-step">
            <div className="lp-step-top">
              <span className="lp-step-number">01</span>
              <Smartphone aria-hidden="true" />
            </div>
            <h3>Siapkan menu &amp; meja</h3>
            <p>
              Atur menu dan meja, lalu tampilkan QR agar tamu bisa membuka menu
              dari browser ponsel.
            </p>
          </article>
          <article className="l-staf-card lp-step">
            <div className="lp-step-top">
              <span className="lp-step-number">02</span>
              <ClipboardList aria-hidden="true" />
            </div>
            <h3>Terima dan proses pesanan</h3>
            <p>
              Pesanan QR maupun pesanan yang dibuat kasir masuk ke papan yang
              sama, lengkap dengan meja dan catatan item.
            </p>
          </article>
          <article className="l-staf-card lp-step">
            <div className="lp-step-top">
              <span className="lp-step-number">03</span>
              <BarChart3 aria-hidden="true" />
            </div>
            <h3>Tinjau hasil penjualan</h3>
            <p>
              Lihat ringkasan transaksi, menu terlaris, dan performa shift untuk
              menentukan langkah berikutnya.
            </p>
          </article>
        </div>
      </section>

      <section className="lp-section lp-features" id="fitur">
        <div className="lp-section-head">
          <div>
            <span className="lp-eyebrow">Dibuat untuk operasional harian</span>
            <h2 className="lp-h2">
              Hal penting kedai, terhubung dalam satu sistem.
            </h2>
          </div>
          <p className="lp-sub">
            Kurangi bolak-balik mencatat dan satukan kebutuhan layanan, kasir,
            serta kontrol pemilik outlet.
          </p>
        </div>
        <div className="lp-grid">
          <article className="l-staf-card lp-card">
            <span className="lp-card-icon" aria-hidden="true">
              <QrCode />
            </span>
            <h3>Pesanan tidak tercecer</h3>
            <p>
              Pesanan QR masuk ke papan kasir, sementara pesanan langsung dari
              kasir tetap tercatat dalam alur yang sama.
            </p>
          </article>
          <article className="l-staf-card lp-card">
            <span className="lp-card-icon" aria-hidden="true">
              <Wallet />
            </span>
            <h3>Bayar dan cetak dengan jelas</h3>
            <p>
              Catat pembayaran, hitung kembalian, dan cetak struk thermal 58/80
              mm dari alur pesanan.
            </p>
          </article>
          <article className="l-staf-card lp-card">
            <span className="lp-card-icon" aria-hidden="true">
              <BarChart3 />
            </span>
            <h3>Tahu apa yang perlu ditingkatkan</h3>
            <p>
              Tinjau penjualan, menu terlaris, dan jam tersibuk berdasarkan
              catatan transaksi.
            </p>
          </article>
          <article className="l-staf-card lp-card">
            <span className="lp-card-icon" aria-hidden="true">
              <Users />
            </span>
            <h3>Beri alasan pelanggan kembali</h3>
            <p>
              Kelola member, poin, harga khusus, dan promo untuk menjaga
              hubungan dengan pelanggan tetap.
            </p>
          </article>
          <article className="l-staf-card lp-card">
            <span className="lp-card-icon" aria-hidden="true">
              <PackageCheck />
            </span>
            <h3>Jaga operasional tetap terkendali</h3>
            <p>
              Kelola menu, stok, meja, dan shift dari halaman kerja yang sama.
            </p>
          </article>
          <article className="l-staf-card lp-card lp-card-note">
            <span className="lp-card-icon" aria-hidden="true">
              <Printer />
            </span>
            <h3>Tetap cocok dengan alur kedai</h3>
            <p>
              Gunakan pesanan manual maupun QR dan dukung printer thermal yang
              sudah dipakai di outlet.
            </p>
          </article>
        </div>
      </section>

      <section className="lp-section lp-pricing-section" id="harga">
        <div className="lp-section-head lp-pricing-head">
          <div>
            <span className="lp-eyebrow">Paket &amp; harga</span>
            <h2 className="lp-h2">Pilih sesuai kebutuhan satu outlet.</h2>
          </div>
          <p className="lp-sub">
            Mulai dari kebutuhan kasir utama, lalu pilih fitur tambahan saat
            outlet membutuhkan QR meja, member, atau kendali stok.
          </p>
        </div>
        <div className="lp-paket">
          {PAKET.map((paket) => (
            <article
              key={paket.name}
              className={`l-staf-card lp-price${paket.name === "Bisnis" ? " lp-unggulan" : ""}`}
            >
              <div className="lp-plan-top">
                <h3>{paket.name}</h3>
                {paket.badge ? (
                  <span className="l-staf-chip" data-tone="accent">
                    {paket.badge}
                  </span>
                ) : null}
              </div>
              <p className="lp-tagline">{paket.tagline}</p>
              <p className="lp-harga">
                <b>Rp {paket.price}rb</b>
                <span>/bulan</span>
              </p>
              <ul>
                {paket.fitur.map((fitur) => (
                  <li key={fitur}>
                    <Check aria-hidden="true" />
                    {fitur}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
        <div className="lp-price-note">
          <span>
            Harga per bulan untuk satu outlet. Tanpa kontrak tahunan.
          </span>
          <Link className="lp-inline-link" href="/login">
            Sudah punya akun? Masuk ke aplikasi <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="lp-section lp-faq" id="faq">
        <div className="lp-section-head">
          <div>
            <span className="lp-eyebrow">Sebelum memilih</span>
            <h2 className="lp-h2">Jawaban untuk hal yang sering ditanyakan.</h2>
          </div>
          <CircleHelp className="lp-faq-mark" aria-hidden="true" />
        </div>
        <div className="lp-faq-grid">
          <article>
            <h3>Apakah tamu perlu mengunduh aplikasi?</h3>
            <p>
              Tidak. Tamu memindai QR meja dan membuka menu melalui browser di
              ponsel.
            </p>
          </article>
          <article>
            <h3>Bisa menerima pesanan tanpa QR?</h3>
            <p>
              Bisa. Kasir dapat membuat pesanan langsung, dan pesanan tersebut
              tetap masuk ke papan kasir.
            </p>
          </article>
          <article>
            <h3>Printer struk apa yang didukung?</h3>
            <p>
              FnB POS mendukung printer thermal 58 mm dan 80 mm melalui browser
              kasir.
            </p>
          </article>
          <article>
            <h3>Apa perbedaan tiap paket?</h3>
            <p>
              Starter mencakup alur kasir utama. Bisnis menambahkan QR, member,
              dan multi-perangkat; Outlet menambahkan kendali stok serta
              perangkat kasir tanpa batas. <a href="#harga">Bandingkan paket</a>.
            </p>
          </article>
        </div>
      </section>

      <section className="lp-section lp-closing-wrap" aria-labelledby="lp-closing-title">
        <div className="lp-closing">
          <div>
            <span className="lp-eyebrow">Operasional lebih tertata dimulai di sini</span>
            <h2 id="lp-closing-title">
              Siapkan alur yang lebih nyaman untuk tim dan pelanggan.
            </h2>
            <p>
              Lihat paket yang sesuai, lalu mulai dari kebutuhan outlet yang
              paling penting.
            </p>
          </div>
          <div className="lp-closing-actions">
            <a className="l-staf-btn" data-variant="primary" href="#harga">
              Bandingkan paket
              <ArrowRight aria-hidden="true" />
            </a>
            {session ? (
              <Link className="l-staf-btn" href="/kasir">
                Buka aplikasi
                <ChevronRight aria-hidden="true" />
              </Link>
            ) : (
              <Link className="l-staf-btn" href="/login">
                Sudah punya akun? Masuk
                <ChevronRight aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      </section>

      <footer className="lp-footer">
        <span>
          <b>FnB POS</b> · Pesanan, kasir, dan laporan dalam satu alur.
        </span>
        <nav aria-label="Navigasi footer">
          <a href="#fitur">Fitur</a>
          <a href="#harga">Paket &amp; harga</a>
          <Link href="/login">Masuk</Link>
        </nav>
      </footer>
    </main>
  );
}
