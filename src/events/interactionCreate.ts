import { type Interaction, type InteractionReplyOptions, MessageFlags } from "discord.js";
import { commands } from "../commands/index.js";
import { ROLE_SELECT_ID } from "../features/roles/config.js";
import { handleRoleSelect } from "../features/roles/handler.js";
import { logger } from "../logger.js";

/** Routes incoming interactions to slash commands and component handlers. */
export async function onInteractionCreate(interaction: Interaction): Promise<void> {
  if (interaction.isStringSelectMenu() && interaction.customId === ROLE_SELECT_ID) {
    await handleRoleSelect(interaction);
    return;
  }

  if (!interaction.isChatInputCommand()) return;

  const command = commands.get(interaction.commandName);
  if (!command) {
    logger.warn({ command: interaction.commandName }, "received unknown command");
    return;
  }

  try {
    await command.execute(interaction);
  } catch (err) {
    logger.error(
      { err, command: interaction.commandName, user: interaction.user.id },
      "command execution failed",
    );
    const errorReply: InteractionReplyOptions = {
      content: "Something went wrong running that command.",
      flags: MessageFlags.Ephemeral,
    };
    if (interaction.deferred || interaction.replied) {
      await interaction.followUp(errorReply).catch(() => undefined);
    } else {
      await interaction.reply(errorReply).catch(() => undefined);
    }
  }
}
