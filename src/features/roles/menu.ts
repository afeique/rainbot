import {
  ActionRowBuilder,
  EmbedBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} from "discord.js";
import { ROLE_NONE_VALUE, ROLE_SELECT_ID, type RainRole } from "./config.js";

/** Builds the role-selector embed + select-menu action row for the given roles. */
export function buildRoleMenu(rainRoles: RainRole[]): {
  embed: EmbedBuilder;
  row: ActionRowBuilder<StringSelectMenuBuilder>;
} {
  const options = rainRoles.map((r) => {
    const opt = new StringSelectMenuOptionBuilder().setLabel(r.name).setValue(r.name);
    if (r.emoji) opt.setEmoji(r.emoji);
    if (r.description) opt.setDescription(r.description);
    return opt;
  });

  options.push(
    new StringSelectMenuOptionBuilder()
      .setLabel("None")
      .setValue(ROLE_NONE_VALUE)
      .setEmoji("🚫")
      .setDescription("Remove my Rain role."),
  );

  const menu = new StringSelectMenuBuilder()
    .setCustomId(ROLE_SELECT_ID)
    .setPlaceholder("Choose your Rain role…")
    .setMinValues(1)
    .setMaxValues(1)
    .addOptions(options);

  const embed = new EmbedBuilder()
    .setColor(0x8b5cf6)
    .setTitle("🎭 Pick your Rain role")
    .setDescription(
      "Choose one below. Picking a new one swaps out your current Rain role, and **None** clears it.",
    );

  const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu);
  return { embed, row };
}
