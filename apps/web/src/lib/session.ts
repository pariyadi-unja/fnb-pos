// Sesi login (Plan 4): siapa yang masuk dan perannya. Stub frontend menyimpan
// di localStorage; Better Auth + cookie sesi server menggantikan ini.

export type StaffRole = "OWNER" | "CASHIER";

export type Session = {
  role: StaffRole;
  name: string;
  email: string;
};

const KEY = "fnbpos:session:v1";

export const ROLE_LABEL: Record<StaffRole, string> = {
  OWNER: "Pemilik",
  CASHIER: "Kasir",
};

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

export function getSession(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Session | null;
    return s && (s.role === "OWNER" || s.role === "CASHIER") ? s : null;
  } catch {
    return null;
  }
}

export function setSession(s: Session) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* abaikan */
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* abaikan */
  }
}
