"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChartColumn,
  Clock,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Package,
  QrCode,
  StickyNote,
  X,
  Zap,
} from "lucide-react";
import { useToast } from "@/components/fnb/dialog";
import { Dialog } from "@/components/fnb/dialog";
import {
  ROLE_LABEL,
  setSession,
  type Session,
} from "@/lib/session";
import { validateLogin } from "@/features/auth/accounts";

// Halaman login email & password (Plan 4). Sesi server (Better Auth) menyusul
// di fase backend; validasi kini memakai store akun lokal (stub).

export function LoginScreen() {
  const router = useRouter();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<{ email?: string; pw?: string }>({});
  const [alert, setAlert] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [clock, setClock] = useState<string>("");

  useEffect(() => {
    const tick = () =>
      setClock(
        new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      );
    tick();
    const t = setInterval(tick, 15_000);
    try {
      const saved = localStorage.getItem("fnbpos:remember-email");
      if (saved) setEmail(saved);
    } catch {
      /* abaikan */
    }
    return () => clearInterval(t);
  }, []);

  function login(s: Session) {
    setBusy(true);
    setSession(s);
    // "Ingat saya" menyimpan email untuk prefill di kunjungan berikutnya.
    if (remember) {
      try {
        localStorage.setItem("fnbpos:remember-email", s.email);
      } catch {
        /* abaikan */
      }
    }
    setBusy(false);
    toast(`Masuk sebagai ${ROLE_LABEL[s.role]} — ${s.name}`);
    router.push("/kasir");
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: typeof errors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      errs.email = "Masukkan email yang valid.";
    if (!pw) errs.pw = "Masukkan kata sandi.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const res = validateLogin(email, pw);
    if (!res.ok) {
      setAlert(
        res.reason === "inactive"
          ? "Akun ini dinonaktifkan. Hubungi pemilik untuk mengaktifkannya lagi."
          : "Email atau kata sandi salah. Hubungi pemilik bila lupa.",
      );
      return;
    }
    setAlert(null);
    login({
      role: res.user.role === "owner" ? "OWNER" : "CASHIER",
      name: res.user.name,
      email: res.user.email,
    });
  }

  function sendReset() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(forgotEmail)) {
      toast("Masukkan email yang valid.");
      return;
    }
    setForgotOpen(false);
    setForgotEmail("");
    toast("Tautan atur ulang dikirim (demo).");
  }

  return (
    <main aria-label="Masuk" className="p-login" data-page="login">
      <aside className="lg-brand" aria-label="Tentang Kedai Senja">
        <div className="lg-brand-top">
          <span className="lg-mono" aria-hidden="true">
            KS
          </span>
          <div>
            <strong>Kedai Senja</strong>
            <small>Kasir &amp; Pemilik · FnB POS</small>
          </div>
        </div>
        <div className="lg-brand-mid">
          <span className="lg-chip lg-kicker" data-tone="plain">
            <Zap aria-hidden="true" />
            Aplikasi kasir
          </span>
          <p className="lg-thesis">Semua pesanan di satu layar.</p>
          <p className="lg-lede">
            Pesanan dari QR meja dan dari kasir masuk ke tempat yang sama. Rapi,
            cepat, dan tidak ada yang terlewat.
          </p>
          <ul className="lg-props">
            <li>
              <span className="lg-pi" aria-hidden="true">
                <QrCode />
              </span>
              <div>
                <strong>Pesanan QR langsung masuk ke kasir</strong>
                <small>Lengkap dengan nomor meja dan catatan pelanggan.</small>
              </div>
            </li>
            <li>
              <span className="lg-pi" aria-hidden="true">
                <Package />
              </span>
              <div>
                <strong>Stok sederhana ikut berkurang</strong>
                <small>Menu habis dan stok menipis terlihat dari back-office.</small>
              </div>
            </li>
            <li>
              <span className="lg-pi" aria-hidden="true">
                <ChartColumn />
              </span>
              <div>
                <strong>Laporan harian tanpa hitung manual</strong>
                <small>Penjualan, menu terlaris, dan pembayaran tersaji otomatis.</small>
              </div>
            </li>
          </ul>
          <div
            className="lg-proof"
            role="img"
            aria-label="Contoh kartu pesanan baru: Meja 07, 2 Nasi Goreng Kampung tidak pedas dan 1 Kopi Susu Gula Aren"
          >
            <div className="lg-proof-head">
              <span className="lg-chip" data-tone="accent">
                Pesanan baru
              </span>
              <span className="lg-proof-time">
                <Clock aria-hidden="true" />
                {clock || "baru saja"}
              </span>
            </div>
            <div className="lg-proof-title">
              <strong>Meja 07</strong>
              <span>
                A-027 · <QrCode aria-hidden="true" /> Pesanan QR
              </span>
            </div>
            <ul>
              <li>
                <b>2×</b>Nasi Goreng Kampung
                <span className="lg-proof-note">
                  <StickyNote aria-hidden="true" />
                  Tidak pedas
                </span>
              </li>
              <li>
                <b>1×</b>Kopi Susu Gula Aren
              </li>
            </ul>
            <div className="lg-proof-foot">
              <strong>Rp 94.600</strong>
              <span className="lg-chip" data-tone="warning">
                Belum bayar
              </span>
            </div>
            <span className="lg-proof-act">Terima &amp; proses</span>
          </div>
        </div>
        <p className="lg-brand-foot">
          Didukung oleh <strong>FnB POS</strong>
        </p>
      </aside>

      <div className="lg-main">
        <div className="lg-card">
          <h1>Masuk ke akun</h1>
          <p className="lg-sub">Untuk kasir dan pemilik Kedai Senja</p>

          {alert ? (
            <div className="lg-alert" role="alert">
              <Lock aria-hidden="true" />
              {alert}
            </div>
          ) : null}

          <form className="lg-form" noValidate onSubmit={submit}>
            <div className="lg-field">
              <label htmlFor="login-email">Email</label>
              <div className="lg-affix" data-invalid={errors.email ? "" : undefined}>
                <Mail aria-hidden="true" />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  autoCapitalize="off"
                  spellCheck={false}
                  placeholder="nama@kedaisenja.id"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <p className="lg-err" id="login-email-err" hidden={!errors.email}>
                {errors.email}
              </p>
            </div>
            <div className="lg-field">
              <label htmlFor="login-pw">Kata sandi</label>
              <div className="lg-affix" data-invalid={errors.pw ? "" : undefined}>
                <Lock aria-hidden="true" />
                <input
                  id="login-pw"
                  name="password"
                  type={showPw ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Masukkan kata sandi"
                  required
                  value={pw}
                  onChange={(e) => setPw(e.target.value)}
                />
                <button
                  type="button"
                  className="lg-pw-toggle"
                  aria-label={showPw ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  aria-pressed={showPw}
                  onClick={() => setShowPw((v) => !v)}
                >
                  {showPw ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                </button>
              </div>
              <p className="lg-err" id="login-pw-err" hidden={!errors.pw}>
                {errors.pw}
              </p>
            </div>
            <div className="lg-row">
              <label className="lg-check">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                Ingat saya
              </label>
              <button
                type="button"
                className="lg-link"
                aria-haspopup="dialog"
                onClick={() => setForgotOpen(true)}
              >
                Lupa kata sandi?
              </button>
            </div>
            <button
              type="submit"
              className="lg-btn lg-submit"
              data-variant="primary"
              data-size="lg"
              data-block=""
              disabled={busy}
            >
              {busy ? "Memeriksa…" : "Masuk"}
            </button>
          </form>

          <p className="l-staf-hint" style={{ marginTop: 18, textAlign: "center" }}>
            Mode demo: masuk dengan <b>owner@kedaisenja.id / owner123</b> atau{" "}
            <b>kasir@kedaisenja.id / kasir123</b>. Catatan ini hilang saat
            autentikasi server aktif.
          </p>
          <p className="lg-foot">
            Didukung oleh <strong>FnB POS</strong>
          </p>
        </div>
      </div>

      <Dialog
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        size="sm"
        labelledBy="login-f-title"
      >
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            sendReset();
          }}
        >
          <div className="l-staf-dialog-head">
            <div>
              <h2 id="login-f-title">Atur ulang kata sandi</h2>
              <p>
                Masukkan email akunmu. Kami kirim tautan untuk membuat kata
                sandi baru.
              </p>
            </div>
            <button
              type="button"
              className="l-staf-iconbtn"
              aria-label="Tutup"
              onClick={() => setForgotOpen(false)}
            >
              <X aria-hidden="true" />
            </button>
          </div>
          <div className="l-staf-dialog-body">
            <label className="l-staf-field">
              <span className="l-staf-label-text">Email</span>
              <input
                className="l-staf-input"
                type="email"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="nama@kedaisenja.id"
                data-autofocus=""
              />
            </label>
          </div>
          <div className="l-staf-dialog-foot">
            <button
              type="button"
              className="l-staf-btn"
              onClick={() => setForgotOpen(false)}
            >
              Batal
            </button>
            <button
              type="submit"
              className="l-staf-btn"
              data-variant="primary"
            >
              Kirim tautan
            </button>
          </div>
        </form>
      </Dialog>
    </main>
  );
}
