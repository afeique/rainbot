import {
  ActionRowBuilder,
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  type GuildTextBasedChannel,
  type Message,
} from "discord.js";
import {
  BANNER_PATH,
  GITHUB_URL,
  PLAY_URL,
  RAINBOIDS_PURPLE,
  WELCOME_MARKER,
} from "./config.js";
import { loadWelcomeMarkdown, markdownToEmbeds } from "./content.js";
import { deleteOwnMarkedMessages } from "../util.js";
import { logger } from "../../logger.js";

/**
 * Publishes (or refreshes) the welcome page in the given channel:
 *   - A banner image + tagline, with Play / GitHub link buttons at the top.
 *   - The welcome + rules body, sourced from content/welcome.md.
 *
 * The Rain-role selector lives separately in #roles (see /roles).
 *
 * Idempotent: deletes the bot's own previous welcome post (matched by an embed
 * footer marker), so re-running refreshes rather than duplicates.
 */
export async function publishWelcome(channel: GuildTextBasedChannel): Promise<Message> {
  const markdown = await loadWelcomeMarkdown();
  const contentEmbeds = markdownToEmbeds(markdown);

  const banner = new AttachmentBuilder(BANNER_PATH, { name: "banner.png" });
  const bannerEmbed = new EmbedBuilder()
    .setColor(RAINBOIDS_PURPLE)
    .setTitle("RAINBOIDS")
    .setURL(PLAY_URL)
    .setDescription(
      `**A looter-shooter that fuses twin-stick arcade combat with deep itemization.**\n\n▶ Play free in your browser at **[rainboids.com](${PLAY_URL})** — no install.`,
    )
    .setImage("attachment://banner.png")
    .setFooter({ text: WELCOME_MARKER });

  const linkRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel("▶ Play Rainboids").setURL(PLAY_URL),
    new ButtonBuilder()
      .setStyle(ButtonStyle.Link)
      .setLabel("Source on GitHub")
      .setEmoji("⚙️")
      .setURL(GITHUB_URL),
  );

  await deleteOwnMarkedMessages(channel, WELCOME_MARKER);

  const message = await channel.send({
    files: [banner],
    embeds: [bannerEmbed, ...contentEmbeds],
    components: [linkRow],
  });

  logger.info({ channel: channel.id, guild: channel.guildId }, "published welcome page");
  return message;
}
