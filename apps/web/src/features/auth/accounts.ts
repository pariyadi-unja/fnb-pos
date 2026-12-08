// Akun pengguna (Plan 4, skema PRD §6 tabel users + sessions).
// Stub frontend: tersimpan di localStorage dengan password polos —
// diganti Better Auth + password_hash di database saat fase backend.

export type Role = "owner" | "cashier";

export type UserAccount = {
  id: string;
  name: string;
  email: string;
  password: string; // stub; hash di server nanti
  role: Role;
  isActive: boolean;
  createdAt: string;
};

export type AccountStore = { v: 1; users: UserAccount[] };

const KEY = "fnbpos:users:v1";

const ls = {
  get(k: string) {
    try {
      return JSON.parse(localStorage.getItem(k) ?? "null");
    } catch {
      return null;
    }
  },
  set(k: string, v: unknown) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {
      /* abaikan */
    }
  },
};

export function seedAccounts(): AccountStore {
  const now = new Date().toISOString();
  return {
    v: 1,
    users: [
      {
        id: "u-owner",
        name: "Iul Rahman",
        email: "owner@kedaisenja.id",
        password: "owner123",
        role: "owner",
        isActive: true,
        createdAt: now,
      },
      {
        id: "u-kasir",
        name: "Rina Kartika",
        email: "kasir@kedaisenja.id",
        password: "kasir123",
        role: "cashier",
        isActive: true,
        createdAt: now,
      },
    ],
  };
}

export function loadAccounts(): AccountStore {
  const s = ls.get(KEY) as AccountStore | null;
  if (!s || s.v !== 1 || !Array.isArray(s.users) || !s.users.length) {
    const fresh = seedAccounts();
    ls.set(KEY, fresh);
    return fresh;
  }
  return s;
}

export function saveAccounts(s: AccountStore) {
  ls.set(KEY, s);
}

export function resetAccounts() {
  ls.set(KEY, seedAccounts());
  return seedAccounts();
}

export const activeUsers = (s: AccountStore) =>
  s.users.filter((u) => u.isActive);

export type LoginResult =
  | { ok: true; user: UserAccount }
  | { ok: false; reason: "not-found" | "wrong-password" | "inactive" };

/** Validasi email + password (stub; Better Auth menggantikan ini). */
export function validateLogin(email: string, password: string): LoginResult {
  const users = loadAccounts().users;
  const u = users.find(
    (x) => x.email.toLowerCase() === email.trim().toLowerCase(),
  );
  if (!u) return { ok: false, reason: "not-found" };
  if (u.password !== password) return { ok: false, reason: "wrong-password" };
  if (!u.isActive) return { ok: false, reason: "inactive" };
  return { ok: true, user: u };
}
