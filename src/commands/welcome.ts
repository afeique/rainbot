import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  MessageFlags,
  type GuildTextBasedChannel,
} from "discord.js";
import type { Command } from "../types.js";
import { publishWelcome } from "../features/welcome/publish.js";
import { logger } from "../logger.js";

export const welcome: Command = {
  data: new SlashCommandBuilder()
    .setName("welcome")
    .setDescription("Publish or refresh the welcome page (banner, rules, links, role selector).")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setDMPermission(false)
    .addChannelOption((opt) =>
      opt
        .setName("channel")
        .setDescription("Where to post (defaults to this channel).")
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
    ),

  async execute(interaction) {
    if (!interaction.inGuild()) {
      await interaction.reply({
        content: "This command only works inside a server.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const target = (interaction.options.getChannel("channel") ?? interaction.channel) as
      | GuildTextBasedChannel
      | null;

    if (!target || !target.isTextBased() || target.isDMBased()) {
      await interaction.reply({
        content: "Pick a text channel to publish the welcome page in.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    try {
      await publishWelcome(target);
      await interaction.editReply(
        `Published the welcome page in <#${target.id}>. Edit \`content/welcome.md\` and re-run to update.`,
      );
    } catch (err) {
      logger.error({ err, channel: target.id }, "failed to publish welcome page");
      await interaction.editReply(
        "Failed to publish the welcome page. Check that I can **View Channel**, **Send Messages**, **Embed Links**, and **Attach Files** there.",
      );
    }
  },
};
