import type { SessionUser } from "./auth.js";

/** Escape text for safe interpolation into HTML. */
export function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface Channel {
  id: string;
  name: string;
}

const STYLE = `
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body { margin: 0; font: 15px/1.5 ui-sans-serif, system-ui, sans-serif;
    background: #0f0f17; color: #e6e6f0; }
  a { color: #a78bfa; }
  header { display: flex; align-items: center; gap: 1.25rem; padding: .9rem 1.5rem;
    background: #16161f; border-bottom: 1px solid #26263a; }
  header .brand { font-weight: 700; letter-spacing: .05em; color: #c4b5fd; }
  header nav { display: flex; gap: 1rem; flex: 1; }
  header .who { color: #9a9ab0; font-size: .85rem; }
  main { max-width: 820px; margin: 0 auto; padding: 1.75rem 1.5rem; }
  h1 { font-size: 1.4rem; margin: 0 0 1rem; }
  h2 { font-size: 1.05rem; margin: 1.5rem 0 .6rem; color: #c4b5fd; }
  .card { background: #16161f; border: 1px solid #26263a; border-radius: 10px;
    padding: 1.25rem; margin-bottom: 1.25rem; }
  label { display: block; font-size: .85rem; color: #9a9ab0; margin: .8rem 0 .3rem; }
  textarea, select, input[type=text] { width: 100%; background: #0f0f17; color: #e6e6f0;
    border: 1px solid #34344a; border-radius: 8px; padding: .6rem .7rem; font-size: .9rem; }
  textarea { min-height: 320px; font-family: ui-monospace, Menlo, monospace; resize: vertical; }
  .row { display: flex; gap: .6rem; flex-wrap: wrap; margin-top: 1rem; }
  button { background: #7c3aed; color: #fff; border: 0; border-radius: 8px;
    padding: .6rem 1.1rem; font-size: .9rem; font-weight: 600; cursor: pointer; }
  button.secondary { background: #2a2a3c; color: #d6d6e6; }
  button:hover { filter: brightness(1.1); }
  .flash { background: #14532d; border: 1px solid #22c55e; color: #bbf7d0;
    padding: .6rem .9rem; border-radius: 8px; margin-bottom: 1rem; }
  .muted { color: #74748a; font-size: .85rem; }
  .stat { display: flex; justify-content: space-between; padding: .4rem 0;
    border-bottom: 1px solid #20202e; }
  .stat:last-child { border-bottom: 0; }
  .hint { font-family: ui-monospace, monospace; color: #9a9ab0; }
  .login { max-width: 420px; margin: 18vh auto; text-align: center; }
`;

function layout(title: string, body: string, user?: SessionUser): string {
  const nav = user
    ? `<nav>
        <a href="/">Dashboard</a>
        <a href="/welcome">Welcome</a>
        <a href="/roles">Roles</a>
      </nav>
      <span class="who">${esc(user.name)}</span>
      <a href="/logout" class="who">Log out</a>`
    : "";
  return `<!doctype html>
<html lang="en"><head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)} · rainbot</title>
  <style>${STYLE}</style>
</head><body>
  <header><span class="brand">🌧️ rainbot</span>${nav}</header>
  <main>${body}</main>
</body></html>`;
}

function flash(msg?: string): string {
  return msg ? `<div class="flash">${esc(msg)}</div>` : "";
}

export function loginPage(error?: string): string {
  const body = `<div class="login card">
    <h1>🌧️ rainbot dashboard</h1>
    <p class="muted">Sign in with Discord. You need <strong>Manage Server</strong> in the Rainboids guild.</p>
    ${error ? `<div class="flash" style="background:#4c1d1d;border-color:#ef4444;color:#fecaca">${esc(error)}</div>` : ""}
    <div class="row" style="justify-content:center">
      <a href="/auth/login"><button>Log in with Discord</button></a>
    </div>
  </div>`;
  return layout("Login", body);
}

function channelSelect(channels: Channel[], selectedId: string | undefined): string {
  const opts = channels
    .map(
      (c) =>
        `<option value="${esc(c.id)}"${c.id === selectedId ? " selected" : ""}>#${esc(c.name)}</option>`,
    )
    .join("");
  return `<select name="channelId"><option value="">— choose a channel —</option>${opts}</select>`;
}

export interface DashboardData {
  user: SessionUser;
  botTag: string;
  guildName: string;
  uptime: string;
  welcomeChannel: string;
  rolesChannel: string;
  msg?: string;
}

export function dashboardPage(d: DashboardData): string {
  const body = `${flash(d.msg)}
  <h1>Dashboard</h1>
  <div class="card">
    <div class="stat"><span class="muted">Bot</span><span>${esc(d.botTag)}</span></div>
    <div class="stat"><span class="muted">Guild</span><span>${esc(d.guildName)}</span></div>
    <div class="stat"><span class="muted">Uptime</span><span>${esc(d.uptime)}</span></div>
    <div class="stat"><span class="muted">Welcome channel</span><span>${esc(d.welcomeChannel)}</span></div>
    <div class="stat"><span class="muted">Roles channel</span><span>${esc(d.rolesChannel)}</span></div>
  </div>
  <div class="card">
    <h2>Manage</h2>
    <p class="muted">Edit and publish the <a href="/welcome">welcome page</a> and the <a href="/roles">role selector</a>.</p>
  </div>`;
  return layout("Dashboard", body, d.user);
}

export interface WelcomeData {
  user: SessionUser;
  csrf: string;
  markdown: string;
  channels: Channel[];
  selectedChannelId?: string;
  msg?: string;
}

export function welcomePage(d: WelcomeData): string {
  const body = `${flash(d.msg)}
  <h1>Welcome page</h1>
  <p class="muted">Markdown body for <span class="hint">#welcome</span>. The banner and Play/GitHub buttons are added automatically. Use <strong>bold</strong> headers (not <span class="hint">#</span>) — it renders in embeds. Split sections with a line of <span class="hint">---</span>.</p>
  <form method="post" action="/welcome">
    <input type="hidden" name="_csrf" value="${esc(d.csrf)}">
    <label>Content (data/welcome.md)</label>
    <textarea name="markdown">${esc(d.markdown)}</textarea>
    <label>Publish to channel</label>
    ${channelSelect(d.channels, d.selectedChannelId)}
    <div class="row">
      <button name="action" value="save" class="secondary">Save</button>
      <button name="action" value="publish">Save &amp; Publish</button>
    </div>
  </form>`;
  return layout("Welcome", body, d.user);
}

export interface RolesData {
  user: SessionUser;
  csrf: string;
  rolesText: string;
  channels: Channel[];
  selectedChannelId?: string;
  msg?: string;
}

export function rolesPage(d: RolesData): string {
  const body = `${flash(d.msg)}
  <h1>Rain-role selector</h1>
  <p class="muted">One role per line, as <span class="hint">Name | emoji | description</span> (emoji and description optional). Names must match existing server roles exactly — the bot never creates roles.</p>
  <form method="post" action="/roles">
    <input type="hidden" name="_csrf" value="${esc(d.csrf)}">
    <label>Roles (data/roles.json)</label>
    <textarea name="roles" style="min-height:180px">${esc(d.rolesText)}</textarea>
    <label>Publish selector to channel</label>
    ${channelSelect(d.channels, d.selectedChannelId)}
    <div class="row">
      <button name="action" value="save" class="secondary">Save</button>
      <button name="action" value="publish">Save &amp; Publish</button>
    </div>
  </form>`;
  return layout("Roles", body, d.user);
}
