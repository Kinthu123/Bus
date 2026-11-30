import "server-only";

// Validates required environment variables once, on first use, and fails fast with a clear message.
// Local values live in .env.local (see .env.example); production values live in Vercel project settings.

export interface Env {
  DB_HOST: string;
  DB_PORT: number;
  DB_USERNAME: string;
  DB_PASSWORD: string;
  DB_DATABASE: string;
  DB_SSL: boolean;
  JWT_SECRET: string;
}

const REQUIRED = ["DB_HOST", "DB_PORT", "DB_USERNAME", "DB_DATABASE", "JWT_SECRET"] as const;

function readEnv(): Env {
  const missing = REQUIRED.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(
      `Missing environment variables: ${missing.join(", ")}. Copy .env.example to .env.local and fill them in.`,
    );
  }
  const port = Number(process.env.DB_PORT);
  if (!Number.isInteger(port) || port <= 0) {
    throw new Error(`DB_PORT must be a number, got "${process.env.DB_PORT}".`);
  }
  const secret = process.env.JWT_SECRET as string;
  if (secret.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters long.");
  }
  return {
    DB_HOST: process.env.DB_HOST as string,
    DB_PORT: port,
    DB_USERNAME: process.env.DB_USERNAME as string,
    DB_PASSWORD: process.env.DB_PASSWORD ?? "",
    DB_DATABASE: process.env.DB_DATABASE as string,
    DB_SSL: process.env.DB_SSL === "true",
    JWT_SECRET: secret,
  };
}

let cached: Env | undefined;

export function env(): Env {
  cached ??= readEnv();
  return cached;
}
