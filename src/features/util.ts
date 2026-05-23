import type { GuildTextBasedChannel } from "discord.js";
import { logger } from "../logger.js";

/**
 * Deletes the bot's own recent messages in `channel` whose embeds carry the
 * given footer `marker`. Used to make publish commands idempotent — re-running
 * refreshes the post instead of duplicating it. Best-effort: delete failures
 * are logged and skipped.
 */
export async function deleteOwnMarkedMessages(
  channel: GuildTextBasedChannel,
  marker: string,
): Promise<void> {
  const selfId = channel.client.user?.id;
  if (!selfId) return;

  const recent = await channel.messages.fetch({ limit: 30 }).catch(() => null);
  if (!recent) return;

  const mine = recent.filter(
    (m) => m.author.id === selfId && m.embeds.some((e) => e.footer?.text === marker),
  );

  for (const message of mine.values()) {
    await message
      .delete()
      .catch((err) => logger.warn({ err }, "could not delete old managed message"));
  }
}
