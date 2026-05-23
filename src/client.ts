import { Client, Events, GatewayIntentBits } from "discord.js";
import { logger } from "./logger.js";
import { onReady } from "./events/ready.js";
import { onInteractionCreate } from "./events/interactionCreate.js";

/**
 * Builds and wires up the Discord client.
 *
 * Intents control which gateway events we receive. The starter only needs
 * `Guilds` (covers slash commands and guild metadata). When you add features:
 *   - member join/leave logging or welcome flows -> GatewayIntentBits.GuildMembers
 *   - message-content auto-moderation             -> GatewayIntentBits.MessageContent
 *   - ban/unban tracking                          -> GatewayIntentBits.GuildModeration
 * GuildMembers and MessageContent are *privileged* and must also be enabled in
 * the Discord Developer Portal (Bot tab) or login will fail.
 */
export function createClient(): Client {
  const client = new Client({
    intents: [GatewayIntentBits.Guilds],
  });

  client.once(Events.ClientReady, onReady);
  client.on(Events.InteractionCreate, onInteractionCreate);

  client.on(Events.Error, (err) => logger.error({ err }, "discord client error"));
  client.on(Events.Warn, (msg) => logger.warn(msg));

  return client;
}
