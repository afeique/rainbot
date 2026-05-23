# rainbot

Discord bot to monitor and administer the [Rainboids](https://github.com/afeique/rainboids)
community. Node.js + [discord.js](https://discord.js.org) (TypeScript).

It runs as a **Gateway bot** — it dials *out* to Discord over a WebSocket, so it
needs no inbound ports and runs anywhere a Node process can stay alive (your
Mac, a $4 VPS, or co-located on the Rainboids MP server box).

## Prerequisites

- Node.js 22+ (24 recommended — see `.tool-versions`)
- A Discord application + bot: <https://discord.com/developers/applications>
  - **General Information** → copy the *Application ID* → `DISCORD_CLIENT_ID`
  - **Bot** → *Reset Token* → `DISCORD_TOKEN`
  - Invite the bot to your server with the `bot` and `applications.commands`
    scopes (OAuth2 → URL Generator).

## Setup

```bash
npm install
cp env.example .env      # then fill in DISCORD_TOKEN, DISCORD_CLIENT_ID, DISCORD_GUILD_ID
npm run deploy-commands  # register slash commands (instant if DISCORD_GUILD_ID is set)
```

## Running

### Local development (hot reload)

```bash
npm run dev
```

### Local 24/7 without Docker (pm2)

```bash
npm run build
npx pm2 start dist/index.js --name rainbot
npx pm2 save && npx pm2 startup   # restart on reboot
```

### Docker (recommended for 24/7 + VPS)

```bash
docker compose up -d        # build + run, restarts automatically
docker compose logs -f      # follow logs
docker compose down         # stop
```

Moving to a VPS later is then just: copy the repo + `.env`, run
`docker compose up -d`. Same image, same behavior. Or drop the `rainbot`
service into the MP server's compose stack.

### VPS without Docker (systemd)

`deploy/rainbot.service` mirrors the MP server's hardened unit. Build, copy
`dist/` + `node_modules` to `/opt/rainbot`, put env vars in `/etc/rainbot/env`,
then `systemctl enable --now rainbot`.

## Commands

| Command       | Description                                                          |
| ------------- | ------------------------------------------------------------------- |
| `/ping`       | Round-trip and gateway latency (health check)                        |
| `/serverinfo` | Member/channel/role counts, owner, boosts                            |
| `/welcome`    | Publish/refresh the welcome page (banner, rules, links). Manage Server only. Optional `channel:` defaults to the current channel. |
| `/roles`      | Publish/refresh the Rain-role selector. Run it in `#roles`. Manage Server only. Optional `channel:` defaults to the current channel. |

## Features

### Welcome page (`#welcome`)

`/welcome` posts a maintainable welcome page sourced from **`content/welcome.md`**:

- The **banner** (`assets/banner.png`) with **Play** (rainboids.com) and **GitHub** link buttons at the top.
- The welcome blurb + **server rules** from the markdown file.

Edit `content/welcome.md` and re-run `/welcome` to update — it deletes its own
previous post (matched by an embed footer marker) so it refreshes rather than
duplicates.

### Rain-role selector (`#roles`)

`/roles` posts a dropdown that lets members self-assign one of the `Rain*` roles
(`Rainboid`, `Rainbow`, `Rain Man`, `Rain ???` — edit the list in
`src/features/roles/config.ts`). Selection is **exclusive**: choosing a new role
swaps out the old one, and **None** clears it. Roles are matched by **exact
name**, so the bot uses your existing roles — it never creates them. Same
idempotent refresh behavior as the welcome page.

### Web dashboard (optional)

A browser admin panel to edit and publish the welcome page and role selector
without redeploying. It's **disabled by default** and turns on only when
`DASHBOARD_PORT`, `DISCORD_CLIENT_SECRET`, and `SESSION_SECRET` are all set.

- **Auth:** log in with Discord (OAuth2), gated to members with **Manage Server**
  in the guild — same bar as the slash commands. Sessions are signed cookies;
  writes are CSRF-protected.
- **Pages:** dashboard (status), welcome editor, roles editor. Edits are saved to
  `data/welcome.md`, `data/roles.json`, and `data/settings.json` (the same source
  the bot reads), so changes take effect without a restart.

Setup:

1. In the Discord Developer Portal → your app → **OAuth2**, add the redirect URL
   `<DASHBOARD_BASE_URL>/auth/callback` (e.g. `http://localhost:3000/auth/callback`)
   and copy the **Client Secret** into `DISCORD_CLIENT_SECRET`.
2. Set `SESSION_SECRET` to a long random string (`openssl rand -hex 32`).
3. `npm run dev` (or `docker compose up -d`) and open `DASHBOARD_BASE_URL`.

**Hosting:** locally it binds to `127.0.0.1` — open it in your browser, nothing
exposed. In Docker the port is mapped to `127.0.0.1` on the host. On a VPS, put it
behind **nginx + HTTPS** (your MP server's `nginx.conf.example` is a template),
proxy to the dashboard port, and set `DASHBOARD_BASE_URL` to the public https URL.

## Bot permissions & setup

The bot needs no privileged gateway intents. In the server it needs:

- **Send Messages**, **Embed Links**, **Attach Files** — to post the welcome page.
- **Manage Roles** — to assign Rain roles. Its own role must sit **above** every
  `Rain*` role in Server Settings → Roles.

Re-run `npm run deploy-commands` after adding/removing commands.

## Health endpoint

If `HEALTH_PORT` is set (default `9091`), the bot serves `GET /health` returning
JSON status — used by the Docker healthcheck and any uptime monitor. Leave it
blank to disable.

## Project layout

```
src/
├── index.ts                entry: client, health server, dashboard, signals
├── config.ts               env loading + validation (zod), dashboard config
├── logger.ts               pino logger (pretty in dev, JSON in prod)
├── client.ts               Client construction, intents, event wiring
├── health.ts               optional HTTP /health endpoint
├── deploy-commands.ts       slash-command registration script
├── types.ts                Command interface
├── commands/               one file per slash command (+ index registry)
├── events/                 gateway event handlers (ready, interactionCreate)
├── features/
│   ├── util.ts             shared idempotent message cleanup
│   ├── roles/              Rain-role selector (config, menu, handler, publish)
│   └── welcome/            welcome page (config, content→embeds, publish)
├── store/                  writable state in data/ (roles, welcome md, settings)
└── web/                    Fastify dashboard (auth, views, server)

assets/banner.png           welcome banner (shipped in the image)
content/welcome.md          default welcome content (seeds data/welcome.md)
data/                       runtime state, editable via the dashboard (gitignored)
```

### Adding a command

1. Create `src/commands/<name>.ts` exporting a `Command` (`data` + `execute`).
2. Add it to `commandList` in `src/commands/index.ts`.
3. Run `npm run deploy-commands`.

### Adding moderation / logging features

The starter uses only the `Guilds` intent. Member-join logging, message
auto-moderation, and ban tracking each need additional (privileged) intents —
see the notes in `src/client.ts`.
