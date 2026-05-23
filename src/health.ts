import http from "node:http";
import type { Client } from "discord.js";
import { config } from "./config.js";
import { logger } from "./logger.js";

/**
 * Optional HTTP health endpoint, enabled only when HEALTH_PORT is set. Returns
 * 200 with JSON status once the bot is connected, 503 while it is still
 * starting. Used by the Docker healthcheck and any external uptime monitor.
 *
 * Note: a Discord Gateway bot needs no inbound ports to function — this
 * endpoint is purely for observability and binds to 127.0.0.1 by default.
 */
export function startHealthServer(client: Client): http.Server | undefined {
  if (config.HEALTH_PORT === undefined) return undefined;

  const server = http.createServer((req, res) => {
    if (req.url === "/health" || req.url === "/") {
      const ready = client.isReady();
      res.writeHead(ready ? 200 : 503, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          status: ready ? "ok" : "starting",
          uptimeSeconds: Math.floor(process.uptime()),
          gatewayPing: ready ? Math.round(client.ws.ping) : null,
          guilds: client.guilds.cache.size,
        }),
      );
      return;
    }
    res.writeHead(404);
    res.end();
  });

  server.listen(config.HEALTH_PORT, config.HEALTH_HOST, () => {
    logger.info(
      `health endpoint listening on http://${config.HEALTH_HOST}:${config.HEALTH_PORT}/health`,
    );
  });

  return server;
}
