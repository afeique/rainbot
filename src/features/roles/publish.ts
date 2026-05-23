import type { GuildTextBasedChannel, Message } from "discord.js";
import { buildRoleMenu } from "./menu.js";
import { ROLE_MENU_MARKER } from "./config.js";
import { deleteOwnMarkedMessages } from "../util.js";
import { getRainRoles } from "../../store/state.js";
import { logger } from "../../logger.js";

/**
 * Publishes (or refreshes) the Rain-role selector in the given channel —
 * intended for #roles. Idempotent via the embed footer marker.
 */
export async function publishRoleMenu(channel: GuildTextBasedChannel): Promise<Message> {
  const { embed, row } = buildRoleMenu(await getRainRoles());
  embed.setFooter({ text: ROLE_MENU_MARKER });

  await deleteOwnMarkedMessages(channel, ROLE_MENU_MARKER);

  const message = await channel.send({ embeds: [embed], components: [row] });
  logger.info({ channel: channel.id, guild: channel.guildId }, "published role menu");
  return message;
}
