import { type StringSelectMenuInteraction, MessageFlags, type Role } from "discord.js";
import { ROLE_NONE_VALUE } from "./config.js";
import { getRainRoles } from "../../store/state.js";
import { logger } from "../../logger.js";

/**
 * Handles a selection from the Rain-role menu. Exclusive: assigns the chosen
 * role and removes any other managed Rain role the member already has.
 *
 * Requires the bot to have the Manage Roles permission and a role positioned
 * above every Rain role. No privileged gateway intents are needed — the member
 * and their roles come from the interaction payload.
 */
export async function handleRoleSelect(
  interaction: StringSelectMenuInteraction,
): Promise<void> {
  if (!interaction.inCachedGuild()) {
    await interaction.reply({
      content: "Roles can only be selected inside the server.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const member = interaction.member;
  const guild = interaction.guild;
  const choice = interaction.values[0];
  const rainRoles = await getRainRoles();

  // Resolve managed roles that actually exist in this guild.
  const managed = rainRoles
    .map((r) => guild.roles.cache.find((role) => role.name === r.name))
    .filter((r): r is Role => Boolean(r));

  const toRemove = managed.filter((r) => member.roles.cache.has(r.id));

  try {
    if (choice === ROLE_NONE_VALUE) {
      if (toRemove.length === 0) {
        await interaction.reply({
          content: "You don't have a Rain role to remove.",
          flags: MessageFlags.Ephemeral,
        });
        return;
      }
      await member.roles.remove(toRemove, "Rain role self-service: cleared");
      await interaction.reply({
        content: "Removed your Rain role. 🚫",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const target = managed.find((r) => r.name === choice);
    if (!target) {
      logger.warn({ choice, guild: guild.id }, "selected Rain role not found in guild");
      await interaction.reply({
        content: `The **${choice}** role doesn't exist on this server yet — an admin needs to create it.`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (member.roles.cache.has(target.id)) {
      await interaction.reply({
        content: `You already have **${target.name}**.`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const others = toRemove.filter((r) => r.id !== target.id);
    if (others.length > 0) {
      await member.roles.remove(others, "Rain role self-service: switching");
    }
    await member.roles.add(target, "Rain role self-service: selected");

    await interaction.reply({
      content: `You're now **${target.name}**. ${rainRoles.find((r) => r.name === target.name)?.emoji ?? ""}`.trim(),
      flags: MessageFlags.Ephemeral,
    });
  } catch (err) {
    logger.error({ err, choice, user: member.id }, "failed to update Rain role");
    await interaction
      .reply({
        content:
          "I couldn't update your role. An admin should check that I have **Manage Roles** and that my role sits **above** the Rain roles.",
        flags: MessageFlags.Ephemeral,
      })
      .catch(() => undefined);
  }
}
