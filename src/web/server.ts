import { randomUUID } from "node:crypto";
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from "fastify";
import fastifyCookie from "@fastify/cookie";
import formbody from "@fastify/formbody";
import {
  ChannelType,
  type Client,
  type Guild,
  type GuildTextBasedChannel,
} from "discord.js";
import type { DashboardConfig } from "../config.js";
import { logger } from "../logger.js";
import {
  SESSION_COOKIE,
  STATE_COOKIE,
  type SessionUser,
  buildAuthorizeUrl,
  displayName,
  exchangeCode,
  fetchUser,
  userCanManage,
} from "./auth.js";
import {
  type Channel,
  dashboardPage,
  loginPage,
  rolesPage,
  welcomePage,
} from "./views.js";
import {
  getRainRoles,
  getSettings,
  getWelcomeMarkdown,
  setRainRoles,
  setSettings,
  setWelcomeMarkdown,
} from "../store/state.js";
import type { RainRole } from "../features/roles/config.js";
import { publishWelcome } from "../features/welcome/publish.js";
import { publishRoleMenu } from "../features/roles/publish.js";

export async function startDashboard(
  client: Client,
  cfg: DashboardConfig,
): Promise<FastifyInstance> {
  const app = Fastify({ logger: false });
  await app.register(fastifyCookie, { secret: cfg.sessionSecret });
  await app.register(formbody);

  const isHttps = cfg.baseUrl.startsWith("https://");
  const cookieOpts = {
    signed: true as const,
    httpOnly: true as const,
    sameSite: "lax" as const,
    secure: isHttps,
    path: "/",
  };

  // --- session helpers ---
  function setSession(reply: FastifyReply, user: SessionUser): void {
    reply.setCookie(SESSION_COOKIE, JSON.stringify(user), { ...cookieOpts, maxAge: 60 * 60 * 24 * 7 });
  }
  function getSession(request: FastifyRequest): SessionUser | null {
    const raw = request.cookies[SESSION_COOKIE];
    if (!raw) return null;
    const un = request.unsignCookie(raw);
    if (!un.valid || !un.value) return null;
    try {
      return JSON.parse(un.value) as SessionUser;
    } catch {
      return null;
    }
  }

  // --- discord helpers ---
  function managedGuild(): Guild | undefined {
    return cfg.guildId ? client.guilds.cache.get(cfg.guildId) : client.guilds.cache.first();
  }
  function listTextChannels(guild: Guild | undefined): Channel[] {
    if (!guild) return [];
    return guild.channels.cache
      .filter(
        (c) => c.type === ChannelType.GuildText || c.type === ChannelType.GuildAnnouncement,
      )
      .map((c) => ({ id: c.id, name: c.name, position: c.rawPosition }))
      .sort((a, b) => a.position - b.position)
      .map(({ id, name }) => ({ id, name }));
  }
  function channelLabel(guild: Guild | undefined, id: string | undefined): string {
    if (!id) return "(not set)";
    const ch = guild?.channels.cache.get(id);
    return ch ? `#${ch.name}` : "(unknown)";
  }
  function resolveTextChannel(id: string | undefined): GuildTextBasedChannel | null {
    if (!id) return null;
    const ch = managedGuild()?.channels.cache.get(id);
    if (ch && ch.isTextBased() && !ch.isDMBased()) return ch;
    return null;
  }

  // --- security headers + auth gate ---
  app.addHook("onRequest", async (_req, reply) => {
    reply.header("X-Frame-Options", "DENY");
    reply.header("X-Content-Type-Options", "nosniff");
    reply.header("Referrer-Policy", "no-referrer");
  });
  app.addHook("preHandler", async (request, reply) => {
    const path = request.url.split("?")[0];
    if (path === "/auth/login" || path === "/auth/callback" || path === "/logout") return;
    if (!getSession(request)) {
      reply.redirect("/auth/login");
    }
  });

  function redirectMsg(reply: FastifyReply, base: string, msg: string): void {
    reply.redirect(`${base}?msg=${encodeURIComponent(msg)}`);
  }

  // --- auth routes ---
  app.get("/auth/login", async (_req, reply) => {
    const state = randomUUID();
    reply.setCookie(STATE_COOKIE, state, { ...cookieOpts, maxAge: 600 });
    reply.redirect(buildAuthorizeUrl(cfg, state));
  });

  app.get("/auth/callback", async (request, reply) => {
    const query = request.query as { code?: string; state?: string };
    const stateRaw = request.cookies[STATE_COOKIE];
    const expected = stateRaw ? request.unsignCookie(stateRaw) : null;
    reply.clearCookie(STATE_COOKIE, { path: "/" });

    if (
      !query.code ||
      !query.state ||
      !expected?.valid ||
      expected.value !== query.state
    ) {
      reply.code(400).type("text/html").send(loginPage("Login failed (bad state). Please try again."));
      return;
    }

    try {
      const token = await exchangeCode(cfg, query.code);
      const user = await fetchUser(token);
      if (!(await userCanManage(token, cfg.guildId))) {
        reply.code(403).type("text/html").send(loginPage("You need Manage Server in the Rainboids guild."));
        return;
      }
      setSession(reply, { uid: user.id, name: displayName(user), csrf: randomUUID() });
      logger.info({ uid: user.id }, "dashboard login");
      reply.redirect("/");
    } catch (err) {
      logger.error({ err }, "oauth callback failed");
      reply.code(500).type("text/html").send(loginPage("Login error. Please try again."));
    }
  });

  app.get("/logout", async (_req, reply) => {
    reply.clearCookie(SESSION_COOKIE, { path: "/" });
    reply.redirect("/auth/login");
  });

  // --- dashboard ---
  app.get("/", async (request, reply) => {
    const user = getSession(request)!;
    const guild = managedGuild();
    const settings = await getSettings();
    reply.type("text/html").send(
      dashboardPage({
        user,
        botTag: client.user?.tag ?? "(starting)",
        guildName: guild?.name ?? "(bot not in a guild yet)",
        uptime: formatUptime(process.uptime()),
        welcomeChannel: channelLabel(guild, settings.welcomeChannelId),
        rolesChannel: channelLabel(guild, settings.rolesChannelId),
        msg: (request.query as { msg?: string }).msg,
      }),
    );
  });

  // --- welcome editor ---
  app.get("/welcome", async (request, reply) => {
    const user = getSession(request)!;
    const settings = await getSettings();
    reply.type("text/html").send(
      welcomePage({
        user,
        csrf: user.csrf,
        markdown: await getWelcomeMarkdown(),
        channels: listTextChannels(managedGuild()),
        selectedChannelId: settings.welcomeChannelId,
        msg: (request.query as { msg?: string }).msg,
      }),
    );
  });

  app.post("/welcome", async (request, reply) => {
    const user = getSession(request)!;
    const body = request.body as { _csrf?: string; markdown?: string; channelId?: string; action?: string };
    if (body._csrf !== user.csrf) {
      reply.code(403).send("Invalid CSRF token.");
      return;
    }
    await setWelcomeMarkdown(body.markdown ?? "");
    if (body.channelId) await setSettings({ welcomeChannelId: body.channelId });

    if (body.action === "publish") {
      const channel = resolveTextChannel(body.channelId);
      if (!channel) {
        redirectMsg(reply, "/welcome", "Saved, but pick a valid channel to publish.");
        return;
      }
      try {
        await publishWelcome(channel);
        redirectMsg(reply, "/welcome", "Saved and published to the welcome channel.");
      } catch (err) {
        logger.error({ err }, "dashboard welcome publish failed");
        redirectMsg(reply, "/welcome", "Saved, but publishing failed — check the bot's channel permissions.");
      }
      return;
    }
    redirectMsg(reply, "/welcome", "Saved.");
  });

  // --- roles editor ---
  app.get("/roles", async (request, reply) => {
    const user = getSession(request)!;
    const settings = await getSettings();
    reply.type("text/html").send(
      rolesPage({
        user,
        csrf: user.csrf,
        rolesText: rolesToText(await getRainRoles()),
        channels: listTextChannels(managedGuild()),
        selectedChannelId: settings.rolesChannelId,
        msg: (request.query as { msg?: string }).msg,
      }),
    );
  });

  app.post("/roles", async (request, reply) => {
    const user = getSession(request)!;
    const body = request.body as { _csrf?: string; roles?: string; channelId?: string; action?: string };
    if (body._csrf !== user.csrf) {
      reply.code(403).send("Invalid CSRF token.");
      return;
    }
    await setRainRoles(parseRolesText(body.roles ?? ""));
    if (body.channelId) await setSettings({ rolesChannelId: body.channelId });

    if (body.action === "publish") {
      const channel = resolveTextChannel(body.channelId);
      if (!channel) {
        redirectMsg(reply, "/roles", "Saved, but pick a valid channel to publish.");
        return;
      }
      try {
        await publishRoleMenu(channel);
        redirectMsg(reply, "/roles", "Saved and published the role selector.");
      } catch (err) {
        logger.error({ err }, "dashboard roles publish failed");
        redirectMsg(reply, "/roles", "Saved, but publishing failed — check the bot's channel permissions.");
      }
      return;
    }
    redirectMsg(reply, "/roles", "Saved.");
  });

  await app.listen({ port: cfg.port, host: cfg.host });
  logger.info(`dashboard listening on ${cfg.baseUrl}`);
  return app;
}

// --- role text <-> list ---

function rolesToText(roles: RainRole[]): string {
  return roles
    .map((r) => {
      const parts = [r.name, r.emoji ?? "", r.description ?? ""];
      while (parts.length > 1 && parts[parts.length - 1] === "") parts.pop();
      return parts.join(" | ");
    })
    .join("\n");
}

function parseRolesText(text: string): RainRole[] {
  const roles: RainRole[] = [];
  for (const line of text.split("\n")) {
    const parts = line.split("|").map((p) => p.trim());
    const name = parts[0];
    if (!name) continue;
    const role: RainRole = { name };
    if (parts[1]) role.emoji = parts[1];
    const desc = parts.slice(2).join(" | ").trim();
    if (desc) role.description = desc;
    roles.push(role);
  }
  return roles;
}

function formatUptime(totalSeconds: number): string {
  let s = Math.floor(totalSeconds);
  const d = Math.floor(s / 86400);
  s %= 86400;
  const h = Math.floor(s / 3600);
  s %= 3600;
  const m = Math.floor(s / 60);
  const parts: string[] = [];
  if (d) parts.push(`${d}d`);
  if (h || d) parts.push(`${h}h`);
  parts.push(`${m}m`);
  return parts.join(" ");
}
