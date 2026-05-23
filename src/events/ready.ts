import type { Client } from "discord.js";
import { logger } from "../logger.js";

/** Fires once when the gateway connection is established and ready. */
export function onReady(client: Client<true>): void {
  logger.info(
    {
      user: client.user.tag,
      id: client.user.id,
      guilds: client.guilds.cache.size,
    },
    "logged in and ready",
  );
}
