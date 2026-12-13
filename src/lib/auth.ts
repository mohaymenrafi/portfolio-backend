import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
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
  trustedOrigins: [process.env.CORS_ORIGIN ?? "http://localhost:3000"],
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
