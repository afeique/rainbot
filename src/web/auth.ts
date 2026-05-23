import type { DashboardConfig } from "../config.js";

const AUTHORIZE_URL = "https://discord.com/oauth2/authorize";
const TOKEN_URL = "https://discord.com/api/v10/oauth2/token";
const API_BASE = "https://discord.com/api/v10";

const OAUTH_SCOPES = "identify guilds";

// Discord permission bits.
const ADMINISTRATOR = 1n << 3n;
const MANAGE_GUILD = 1n << 5n;

export const SESSION_COOKIE = "rb_session";
export const STATE_COOKIE = "rb_oauth_state";

export interface SessionUser {
  /** Discord user id. */
  uid: string;
  /** Display name, for the UI. */
  name: string;
  /** CSRF token tied to this session. */
  csrf: string;
}

interface DiscordUser {
  id: string;
  username: string;
  global_name?: string | null;
}

interface PartialGuild {
  id: string;
  name: string;
  owner?: boolean;
  permissions?: string;
}

export function redirectUri(cfg: DashboardConfig): string {
  return `${cfg.baseUrl}/auth/callback`;
}

export function buildAuthorizeUrl(cfg: DashboardConfig, state: string): string {
  const params = new URLSearchParams({
    client_id: cfg.clientId,
    redirect_uri: redirectUri(cfg),
    response_type: "code",
    scope: OAUTH_SCOPES,
    state,
    prompt: "none",
  });
  return `${AUTHORIZE_URL}?${params.toString()}`;
}

export async function exchangeCode(cfg: DashboardConfig, code: string): Promise<string> {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri(cfg),
    }),
  });
  if (!res.ok) {
    throw new Error(`token exchange failed: ${res.status} ${await res.text()}`);
  }
  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

export async function fetchUser(accessToken: string): Promise<DiscordUser> {
  const res = await fetch(`${API_BASE}/users/@me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`fetch user failed: ${res.status}`);
  return (await res.json()) as DiscordUser;
}

async function fetchUserGuilds(accessToken: string): Promise<PartialGuild[]> {
  const res = await fetch(`${API_BASE}/users/@me/guilds`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`fetch guilds failed: ${res.status}`);
  return (await res.json()) as PartialGuild[];
}

/**
 * Returns true if the user has Manage Server (or Administrator/ownership) in the
 * managed guild. If no specific guild is configured, accepts that permission in
 * any guild the user shares (the bot will still only act in its own guild).
 */
export async function userCanManage(
  accessToken: string,
  guildId: string | undefined,
): Promise<boolean> {
  const guilds = await fetchUserGuilds(accessToken);
  const candidates = guildId ? guilds.filter((g) => g.id === guildId) : guilds;
  return candidates.some((g) => {
    if (g.owner) return true;
    const perms = BigInt(g.permissions ?? "0");
    return (perms & (ADMINISTRATOR | MANAGE_GUILD)) !== 0n;
  });
}

export function displayName(user: DiscordUser): string {
  return user.global_name || user.username;
}
