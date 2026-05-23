import path from "node:path";
import { fileURLToPath } from "node:url";

// Resolve project paths relative to this module (works under both tsx in dev
// and compiled dist/ in prod), so it doesn't depend on the current directory.
// src|dist /features/welcome -> project root
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

export const PLAY_URL = "https://rainboids.com/";
export const GITHUB_URL = "https://github.com/afeique/rainboids";

export const BANNER_PATH = path.join(projectRoot, "assets", "banner.png");

/** Embed footer text used to identify (and clean up) the bot's welcome posts. */
export const WELCOME_MARKER = "rainbot · welcome";

export const RAINBOIDS_PURPLE = 0x8b5cf6;
