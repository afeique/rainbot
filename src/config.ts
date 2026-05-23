import "dotenv/config";
import { z } from "zod";

/** Treat empty-string env vars (common in .env files) as "unset". */
const emptyToUndefined = (v: unknown) => (v === "" ? undefined : v);

const schema = z.object({
  DISCORD_TOKEN: z.string().min(1, "DISCORD_TOKEN is required"),
  DISCORD_CLIENT_ID: z.string().min(1, "DISCORD_CLIENT_ID is required"),
  DISCORD_GUILD_ID: z.preprocess(emptyToUndefined, z.string().optional()),

  NODE_ENV: z.preprocess(
    emptyToUndefined,
    z.enum(["development", "production", "test"]).default("development"),
  ),
  LOG_LEVEL: z.preprocess(
    emptyToUndefined,
    z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
  ),

  HEALTH_PORT: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().positive().optional(),
  ),
  HEALTH_HOST: z.preprocess(emptyToUndefined, z.string().default("127.0.0.1")),

  // --- Web dashboard (optional; enabled only when all three are set) ---
  DISCORD_CLIENT_SECRET: z.preprocess(emptyToUndefined, z.string().optional()),
  SESSION_SECRET: z.preprocess(emptyToUndefined, z.string().min(16).optional()),
  DASHBOARD_PORT: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().positive().optional(),
  ),
  DASHBOARD_HOST: z.preprocess(emptyToUndefined, z.string().default("127.0.0.1")),
  DASHBOARD_BASE_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`)
    .join("\n");
  console.error(
    `Invalid environment configuration:\n${issues}\n\nCopy env.example to .env and fill in the required values.`,
  );
  process.exit(1);
}

export const config = parsed.data;
export type Config = typeof config;

/**
 * Resolved dashboard settings, or `null` when the dashboard is disabled. It's
 * enabled only when DASHBOARD_PORT, DISCORD_CLIENT_SECRET, and SESSION_SECRET
 * are all set. `baseUrl` is used to build the OAuth redirect URI, so it must
 * match a redirect registered in the Discord app (default derived from host:port).
 */
export const dashboard =
  config.DASHBOARD_PORT && config.DISCORD_CLIENT_SECRET && config.SESSION_SECRET
    ? {
        port: config.DASHBOARD_PORT,
        host: config.DASHBOARD_HOST,
        baseUrl: (
          config.DASHBOARD_BASE_URL ??
          `http://${config.DASHBOARD_HOST}:${config.DASHBOARD_PORT}`
        ).replace(/\/+$/, ""),
        clientId: config.DISCORD_CLIENT_ID,
        clientSecret: config.DISCORD_CLIENT_SECRET,
        sessionSecret: config.SESSION_SECRET,
        guildId: config.DISCORD_GUILD_ID,
      }
    : null;

export type DashboardConfig = NonNullable<typeof dashboard>;
