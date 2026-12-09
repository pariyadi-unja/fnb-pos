import { defineConfig } from "drizzle-kit";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// Baca .env root (tanpa dep dotenv) bila env proses belum memuat POSTGRES_*.
try {
for (const line of readFileSync(resolve(__dirname, "../../.env"), "utf8").split("\n")) {
  const m = /^([A-Z_]+)=(.*)$/.exec(line.trim());
  if (m && !(m[1] in process.env)) process.env[m[1]] = m[2];
}
} catch {
  /* .env root opsional (docker: env sudah lewat DATABASE_URL) */
}
const pw = process.env.POSTGRES_PASSWORD ?? "";
const port = process.env.POSTGRES_PORT ?? "5433";
const url =
  process.env.DATABASE_URL ??
  `postgresql://${process.env.POSTGRES_USER ?? "fnbpos"}:${pw}@localhost:${port}/${process.env.POSTGRES_DB ?? "fnbpos"}`;

if (!pw && !process.env.DATABASE_URL) {
  console.error(
    "Jalankan scripts/gen-env.sh dulu (butuh POSTGRES_PASSWORD di .env).",
  );
  process.exit(1);
}

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url },
  strict: true,
});
