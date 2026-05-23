import { Collection } from "discord.js";
import type { Command } from "../types.js";
import { ping } from "./ping.js";
import { serverinfo } from "./serverinfo.js";
import { welcome } from "./welcome.js";
import { roles } from "./roles.js";

/**
 * Add new commands here. `commandList` is used to register them with Discord
 * (see deploy-commands.ts); `commands` is the runtime lookup table keyed by
 * command name.
 */
export const commandList: Command[] = [ping, serverinfo, welcome, roles];

export const commands = new Collection<string, Command>(
  commandList.map((c) => [c.data.name, c]),
);
