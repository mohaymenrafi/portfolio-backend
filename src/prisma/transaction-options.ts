// Neon suspends the database after a few idle minutes, and waking it takes
// longer than Prisma's default 2 s wait to start a transaction (maxWait).
// Without this, the first request after a quiet spell fails with P2028.
export const transactionOptions = {
  maxWait: 15_000,
  timeout: 20_000,
};
