import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { createAuthMiddleware, APIError } from "better-auth/api";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";

export const auth = betterAuth({
  trustedOrigins: (process.env.TRUSTED_ORIGINS ?? "http://localhost:3000,http://localhost:3300,http://localhost:3301")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
    usePlural: true, // tabel: users, sessions, accounts
  }),
  emailAndPassword: {
    enabled: true,
    // Pendaftaran mandiri ditutup: akun dibuat owner via /staf & seed.
    disableSignUp: true,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: true,
        defaultValue: "cashier",
        input: false, // peran tidak bisa diisi dari pendaftaran
      },
      outletId: { type: "string", required: false, input: false },
      isActive: { type: "boolean", defaultValue: true, input: false },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 hari
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-in/email") return;
      const email = (ctx.body as { email?: string } | undefined)?.email;
      if (!email) return;
      const [u] = await db
        .select({ isActive: schema.users.isActive })
        .from(schema.users)
        .where(eq(schema.users.email, email.toLowerCase()))
        .limit(1);
      if (u && !u.isActive) {
        throw new APIError("FORBIDDEN", {
          message: "Akun ini dinonaktifkan. Hubungi pemilik.",
        });
      }
    }),
  },
});

export type AuthSession = Awaited<
  ReturnType<typeof auth.api.getSession>
> & {
  user: {
    id: string;
    name: string;
    email: string;
    role: "owner" | "cashier";
    isActive: boolean;
    outletId: string | null;
  };
};
