// Muat apps/web/.env.local ke process.env (dieksekusi sebelum import db).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const envPath = resolve(__dirname, "..", ".env.local");
try {
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const m = /^([A-Z_]+)=(.*)$/.exec(line.trim());
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2];
  }
} catch {
  if (!process.env.DATABASE_URL) {
    console.error(
      "apps/web/.env.local tidak ada — jalankan scripts/gen-env.sh dari root.",
    );
    process.exit(1);
  }
}
