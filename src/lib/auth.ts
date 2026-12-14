import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { bearer } from "better-auth/plugins";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { transactionOptions } from "../prisma/transaction-options";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  transactionOptions,
});

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
  },
  // Keep a signed copy of the session in a short-lived cookie, so guarded
  // requests don't need a database lookup just to check who is calling.
  // Trade-off: a revoked session stays usable for up to maxAge.
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,
    },
  },
  trustedOrigins: [
    process.env.CORS_ORIGIN ?? "http://localhost:3000",
    // The new-tab extension (chrome-extension://<id>), when configured.
    ...(process.env.EXTENSION_ORIGIN ? [process.env.EXTENSION_ORIGIN] : []),
  ],
  // Lets the browser extension authenticate with
  // "Authorization: Bearer <session token>" instead of the site's cookie.
  plugins: [bearer()],
  // The frontend checks the session server-side on its own host (e.g. the
  // Next.js proxy on www.mhrafi.dev), so the cookie set by the API host
  // (portfolio-api.mhrafi.dev) must be shared across the parent domain.
  // Leave COOKIE_DOMAIN unset locally: localhost cookies work as they are.
  advanced: process.env.COOKIE_DOMAIN
    ? {
        crossSubDomainCookies: {
          enabled: true,
          domain: process.env.COOKIE_DOMAIN,
        },
      }
    : undefined,
});

export type Auth = typeof auth;
