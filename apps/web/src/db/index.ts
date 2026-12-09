import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// Klien dibuat malas (lazy): docker build tanpa DATABASE_URL tetap lolos
// pengumpulan metadata halaman.
let realDb: ReturnType<typeof drizzle<typeof schema>> | null = null;

function make() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL belum diisi (apps/web/.env.local)");
  const client = postgres(url, { max: 10, idle_timeout: 20, connect_timeout: 10 });
  return drizzle(client, { schema });
}

const lazy = new Proxy(
  {},
  {
    get(_t, prop) {
      realDb ??= make();
      return (realDb as unknown as Record<string | symbol, unknown>)[prop];
    },
  },
);

type Db = ReturnType<typeof drizzle<typeof schema>>;
export const db = lazy as unknown as Db;
export { schema };
