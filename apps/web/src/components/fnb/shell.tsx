"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  ChartColumn,
  ClipboardList,
  Contact,
  Database,
  History,
  LogOut,
  Package,
  QrCode,
  SlidersHorizontal,
  Sunrise,
  Timer,
  Users,
  Utensils,
  type LucideIcon,
} from "lucide-react";

import { initials } from "@/lib/domain";
import { SETTINGS } from "@/features/kasir/settings";
import {
  clearSession,
  getSession,
  ROLE_LABEL,
  type Session,
} from "@/lib/session";
import { useToast } from "./dialog";

// Port dari design/src/layouts/staf.layout.html (layout "staf").
// Halaman selain Pesanan menyusul di task berikutnya; nav-nya tetap tampil
// tapi belum aktif. Kartu user mengikuti sesi stub (lib/session).

export type NavItem = {
  to: string;
  label: string;
  title: string;
  icon: LucideIcon;
  /** Juga aktif di sub-path (/kasir/manual, /kasir/bayar). */
  prefix?: boolean;
  /** Halaman belum dibangun pada fase ini. */
  soon?: boolean;
};

export const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: "Operasional",
    items: [
      {
        to: "/kasir",
        label: "Pesanan",
        title: "Pesanan",
        icon: ClipboardList,
        prefix: true,
      },
      {
        to: "/shift",
        label: "Shift kasir",
        title: "Shift kasir",
        icon: Timer,
      },
      {
        to: "/riwayat",
        label: "Riwayat transaksi",
        title: "Riwayat transaksi",
        icon: History,
      },
      {
        to: "/member",
        label: "Member",
        title: "Member",
        icon: Contact,
      },
      {
        to: "/stok",
        label: "Stok Bahan",
        title: "Stok Bahan",
        icon: Package,
        soon: true,
      },
    ],
  },
  {
    group: "Kelola",
    items: [
      {
        to: "/menu-meja",
        label: "Menu & Meja",
        title: "Menu & Meja",
        icon: Utensils,
      },
      {
        to: "/data",
        label: "Data & Sinkron",
        title: "Data & Sinkron",
        icon: Database,
      },
    ],
  },
  {
    group: "Insight & akun",
    items: [
      {
        to: "/hari-ini",
        label: "Hari ini",
        title: "Hari ini",
        icon: Sunrise,
      },
      {
        to: "/penjualan",
        label: "Penjualan",
        title: "Penjualan",
        icon: ChartColumn,
      },
      {
        to: "/staf",
        label: "Akun & Staf",
        title: "Akun & Staf",
        icon: Users,
        soon: true,
      },
      {
        to: "/pengaturan",
        label: "Pengaturan",
        title: "Pengaturan",
        icon: SlidersHorizontal,
        soon: true,
      },
    ],
  },
];

const isCurrent = (item: NavItem, pathname: string) =>
  pathname === item.to || (!!item.prefix && pathname.startsWith(item.to + "/"));

export function StafRail() {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const cafeName = SETTINGS.cafeName;
  const [session, setSessionState] = useState<Session | null>(null);

  // Sesi stub dibaca setelah mount (localStorage tidak tersedia saat SSR).
  useEffect(() => setSessionState(getSession()), []);
  const user = session ?? {
    role: "OWNER" as const,
    name: "Iul Rahman",
    email: "owner@kedaisenja.id",
  };

  const nav = (item: NavItem) =>
    toast(`${item.label} — halaman ini menyusul di fase berikutnya`);

  function signOut() {
    clearSession();
    toast("Keluar — kembali ke halaman masuk");
    router.push("/login");
  }

  return (
    <aside className="l-staf-rail" aria-label="Navigasi aplikasi kasir">
      <Link className="l-staf-brand" href="/kasir" aria-label={`${cafeName} — FnB POS`}>
        <span className="l-staf-mono" aria-hidden="true">
          {initials(cafeName)}
        </span>
        <span>
          <strong>{cafeName}</strong>
          <small>FnB · POS</small>
        </span>
      </Link>

      <nav className="l-staf-nav" aria-label="Menu utama">
        {NAV.map((g) => (
          <NavGroup key={g.group} group={g.group}>
            {g.items.map((i) => {
              const icon = <i.icon aria-hidden="true" />;
              const label = <span className="l-staf-label">{i.label}</span>;
              if (i.soon) {
                return (
                  <button
                    key={i.to}
                    type="button"
                    className="l-staf-link"
                    title={`${i.title} (segera)`}
                    onClick={() => nav(i)}
                  >
                    {icon}
                    {label}
                  </button>
                );
              }
              return (
                <Link
                  key={i.to}
                  className="l-staf-link"
                  href={i.to}
                  title={i.title}
                  aria-current={isCurrent(i, pathname) ? "page" : undefined}
                >
                  {icon}
                  {label}
                </Link>
              );
            })}
          </NavGroup>
        ))}
      </nav>

      <div className="l-staf-foot">
        <div className="l-staf-user">
          <span className="l-staf-avatar" aria-hidden="true">
            {initials(user.name)}
          </span>
          <span className="l-staf-who">
            <strong>{user.name}</strong>
            <small>{ROLE_LABEL[user.role]}</small>
          </span>
          <button
            type="button"
            className="l-staf-out"
            aria-label="Keluar"
            title="Keluar"
            onClick={signOut}
          >
            <LogOut aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}

function NavGroup({ group, children }: { group: string; children: ReactNode }) {
  return (
    <>
      <p className="l-staf-group">{group}</p>
      {children}
    </>
  );
}

/**
 * Satu halaman layout staf: mengisi slot title / headerActions / content.
 * Semua dibungkus [data-page="<id>"] agar CSS halaman (styles/pages/<id>.css)
 * berlaku untuk header, konten, dan dialog-nya.
 */
export function StafPage({
  id,
  title,
  actions,
  children,
}: {
  id: string;
  title: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div data-page={id} style={{ display: "contents" }}>
      <header className="l-staf-head">
        <h1 className="l-staf-title">{title}</h1>
        <div className="l-staf-actions">{actions}</div>
      </header>
      <div className="l-staf-content">{children}</div>
    </div>
  );
}
