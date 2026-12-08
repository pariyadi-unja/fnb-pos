import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL belum diisi (apps/web/.env.local)");

// Bukan edge runtime: klien postgres dengan pool kecil.
const client = postgres(url, { max: 10, idle_timeout: 20, connect_timeout: 10 });

export const db = drizzle(client, { schema });
export { schema };
