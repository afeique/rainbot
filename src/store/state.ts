import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  CONTENT_DIR,
  readJson,
  readText,
  writeJson,
  writeText,
} from "./data.js";
import { DEFAULT_RAIN_ROLES, type RainRole } from "../features/roles/config.js";

const ROLES_FILE = "roles.json";
const WELCOME_FILE = "welcome.md";
const SETTINGS_FILE = "settings.json";

/** Persisted channel selections set from the dashboard. */
export interface Settings {
  welcomeChannelId?: string;
  rolesChannelId?: string;
}

// --- Rain roles ---------------------------------------------------------------

export async function getRainRoles(): Promise<RainRole[]> {
  return readJson<RainRole[]>(ROLES_FILE, DEFAULT_RAIN_ROLES);
}

export async function setRainRoles(roles: RainRole[]): Promise<void> {
  await writeJson(ROLES_FILE, roles);
}

// --- Welcome content ----------------------------------------------------------

async function defaultWelcomeMarkdown(): Promise<string> {
  try {
    return (await readFile(path.join(CONTENT_DIR, "welcome.md"), "utf8")).trim();
  } catch {
    return "**👋 Welcome!**";
  }
}

export async function getWelcomeMarkdown(): Promise<string> {
  const seed = await defaultWelcomeMarkdown();
  return (await readText(WELCOME_FILE, seed)).trim();
}

export async function setWelcomeMarkdown(markdown: string): Promise<void> {
  await writeText(WELCOME_FILE, markdown.trim());
}

// --- Settings -----------------------------------------------------------------

export async function getSettings(): Promise<Settings> {
  return readJson<Settings>(SETTINGS_FILE, {});
}

export async function setSettings(patch: Partial<Settings>): Promise<Settings> {
  const current = await getSettings();
  const next = { ...current, ...patch };
  await writeJson(SETTINGS_FILE, next);
  return next;
}
