import { Events } from "discord.js";
import type { FastifyInstance } from "fastify";
import { config, dashboard } from "./config.js";
import { createClient } from "./client.js";
import { startHealthServer } from "./health.js";
import { startDashboard } from "./web/server.js";
import { logger } from "./logger.js";

const client = createClient();
const healthServer = startHealthServer(client);
let dashboardServer: FastifyInstance | undefined;

if (dashboard) {
  const cfg = dashboard;
  // Start once the guild cache is populated so channel pickers work immediately.
  client.once(Events.ClientReady, () => {
    startDashboard(client, cfg)
      .then((app) => {
        dashboardServer = app;
      })
      .catch((err) => logger.error({ err }, "failed to start dashboard"));
  });
} else if (config.DASHBOARD_PORT) {
  logger.warn(
    "DASHBOARD_PORT is set but the dashboard is disabled — also set DISCORD_CLIENT_SECRET and SESSION_SECRET",
  );
}

async function shutdown(signal: NodeJS.Signals): Promise<void> {
  logger.info({ signal }, "shutting down");
  healthServer?.close();
  if (dashboardServer) await dashboardServer.close().catch(() => undefined);
  await client.destroy();
  process.exit(0);
}

process.once("SIGINT", (s) => void shutdown(s));
process.once("SIGTERM", (s) => void shutdown(s));

/** Exit non-zero after giving the (async) log transport a moment to flush. */
function fatalExit(): void {
  setTimeout(() => process.exit(1), 100);
}

process.on("unhandledRejection", (reason) =>
  logger.error({ reason }, "unhandled promise rejection"),
);
process.on("uncaughtException", (err) => {
  logger.fatal({ err }, "uncaught exception");
  fatalExit();
});

client.login(config.DISCORD_TOKEN).catch((err) => {
  logger.fatal({ err }, "failed to log in to Discord");
  fatalExit();
});
