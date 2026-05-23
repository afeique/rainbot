import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  MessageFlags,
  type GuildTextBasedChannel,
} from "discord.js";
import type { Command } from "../types.js";
import { publishRoleMenu } from "../features/roles/publish.js";
import { logger } from "../logger.js";

export const roles: Command = {
  data: new SlashCommandBuilder()
    .setName("roles")
    .setDescription("Publish or refresh the Rain-role selector (run this in #roles).")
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
        content: "Pick a text channel to publish the role selector in.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    try {
      await publishRoleMenu(target);
      await interaction.editReply(
        `Published the Rain-role selector in <#${target.id}>. Make sure my role sits **above** the Rain roles and I have **Manage Roles**.`,
      );
    } catch (err) {
      logger.error({ err, channel: target.id }, "failed to publish role menu");
      await interaction.editReply(
        "Failed to publish the role selector. Check that I can **View Channel**, **Send Messages**, and **Embed Links** there.",
      );
    }
  },
};
