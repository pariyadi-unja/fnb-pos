// Tipe sesi & label peran (murni, dipakai server & klien). Penyimpanan sesi
// ditangani Better Auth (cookie httpOnly di server) — klien tidak menyimpan.

export type StaffRole = "owner" | "cashier";

export type Session = {
  role: StaffRole;
  name: string;
  email: string;
};

export const ROLE_LABEL: Record<StaffRole, string> = {
  owner: "Pemilik",
  cashier: "Kasir",
};

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
