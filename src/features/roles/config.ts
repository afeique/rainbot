/**
 * Self-assignable "Rain*" roles. The bot resolves each `name` to a role in the
 * guild at runtime (by exact name), so you just need a role with a matching
 * name and the bot's role positioned *above* it. Edit this list to add/rename
 * roles — no other code changes needed.
 *
 * Selection is exclusive: choosing one role removes any other role in this list
 * that the member already has.
 */
export const ROLE_SELECT_ID = "rain-role-select";

/** Sentinel option value for "remove my Rain role". */
export const ROLE_NONE_VALUE = "__rain_none__";

/** Embed footer text used to identify (and refresh) the bot's role-menu post. */
export const ROLE_MENU_MARKER = "rainbot · roles";

export interface RainRole {
  /** Exact role name as it appears in the server. */
  name: string;
  emoji?: string;
  description?: string;
}

/**
 * Default role list used to seed `data/roles.json` on first run. After that,
 * the live list is read from (and edited via the dashboard into) data/roles.json
 * — see src/store/state.ts. Edit these defaults for fresh installs only.
 */
export const DEFAULT_RAIN_ROLES: RainRole[] = [
  { name: "Rainboid", emoji: "🌧️", description: "One of us. One of us." },
  { name: "Rainbow", emoji: "🌈", description: "Bringing color to the void." },
  { name: "Rain Man", emoji: "☔", description: "Definitely counts the asteroids." },
  { name: "Rain ???", emoji: "❓", description: "A mystery, even to itself." },
];
