import { REST, Routes } from "discord.js";
import { config } from "./config.js";
import { commandList } from "./commands/index.js";
import { logger } from "./logger.js";

/**
 * Registers slash commands with Discord. Run this whenever you add, remove, or
 * change a command's definition (not needed for behavior-only changes).
 *
 *   npm run deploy-commands          (dev, via tsx)
 *   npm run deploy-commands:prod     (after `npm run build`)
 *
 * If DISCORD_GUILD_ID is set, commands register to that guild instantly. With
 * no guild set, they register globally and can take up to ~1 hour to appear.
 */
async function main(): Promise<void> {
  const body = commandList.map((c) => c.data.toJSON());
  const rest = new REST().setToken(config.DISCORD_TOKEN);

  if (config.DISCORD_GUILD_ID) {
    await rest.put(
      Routes.applicationGuildCommands(config.DISCORD_CLIENT_ID, config.DISCORD_GUILD_ID),
      { body },
    );
    logger.info(
      { count: body.length, guild: config.DISCORD_GUILD_ID },
      "registered guild commands (instant)",
    );
  } else {
    await rest.put(Routes.applicationCommands(config.DISCORD_CLIENT_ID), { body });
    logger.info(
      { count: body.length },
      "registered global commands (may take up to ~1h to propagate)",
    );
  }
}

main().catch((err) => {
  logger.error({ err }, "failed to register commands");
  process.exit(1);
});
