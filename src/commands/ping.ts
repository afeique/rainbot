import { SlashCommandBuilder, MessageFlags } from "discord.js";
import type { Command } from "../types.js";

export const ping: Command = {
  data: new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Check the bot's responsiveness and gateway latency."),

  async execute(interaction) {
    const start = Date.now();
    await interaction.reply({ content: "🏓 Pinging…", flags: MessageFlags.Ephemeral });
    const roundTrip = Date.now() - start;
    const gateway = interaction.client.ws.ping; // -1 until the first heartbeat

    await interaction.editReply(
      [
        "Pong!",
        `• Round-trip: \`${roundTrip}ms\``,
        `• Gateway: \`${gateway < 0 ? "measuring…" : `${Math.round(gateway)}ms`}\``,
      ].join("\n"),
    );
  },
};
