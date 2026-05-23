import { SlashCommandBuilder, EmbedBuilder, MessageFlags } from "discord.js";
import type { Command } from "../types.js";

export const serverinfo: Command = {
  data: new SlashCommandBuilder()
    .setName("serverinfo")
    .setDescription("Show information about this server."),

  async execute(interaction) {
    if (!interaction.inGuild() || !interaction.guild) {
      await interaction.reply({
        content: "This command only works inside a server.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const g = interaction.guild;
    const createdUnix = Math.floor(g.createdTimestamp / 1000);

    const embed = new EmbedBuilder()
      .setTitle(g.name)
      .setThumbnail(g.iconURL())
      .setColor(0x5865f2)
      .addFields(
        { name: "Members", value: `${g.memberCount}`, inline: true },
        { name: "Channels", value: `${g.channels.cache.size}`, inline: true },
        { name: "Roles", value: `${g.roles.cache.size}`, inline: true },
        { name: "Owner", value: `<@${g.ownerId}>`, inline: true },
        {
          name: "Boosts",
          value: `${g.premiumSubscriptionCount ?? 0} (Tier ${g.premiumTier})`,
          inline: true,
        },
        { name: "Created", value: `<t:${createdUnix}:R>`, inline: true },
      )
      .setFooter({ text: `Server ID: ${g.id}` });

    await interaction.reply({ embeds: [embed] });
  },
};
