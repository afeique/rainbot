import { EmbedBuilder } from "discord.js";
import { RAINBOIDS_PURPLE } from "./config.js";
import { getWelcomeMarkdown } from "../../store/state.js";

const EMBED_DESCRIPTION_LIMIT = 4096;
const MAX_CONTENT_EMBEDS = 8; // leaves room for the banner embed (10 max per message)

/** Reads the live welcome markdown (data/welcome.md, seeded from content/welcome.md). */
export async function loadWelcomeMarkdown(): Promise<string> {
  return getWelcomeMarkdown();
}

/**
 * Splits the markdown into embeds. Sections are separated by a line containing
 * only `---`; any section longer than the embed limit is further chunked on
 * paragraph boundaries.
 */
export function markdownToEmbeds(markdown: string): EmbedBuilder[] {
  const sections = markdown
    .split(/\n-{3,}\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  for (const section of sections) {
    if (section.length <= EMBED_DESCRIPTION_LIMIT) {
      chunks.push(section);
      continue;
    }
    // Oversized section: pack paragraphs until the limit.
    let buf = "";
    for (const para of section.split(/\n{2,}/)) {
      const candidate = buf ? `${buf}\n\n${para}` : para;
      if (candidate.length > EMBED_DESCRIPTION_LIMIT && buf) {
        chunks.push(buf);
        buf = para;
      } else {
        buf = candidate;
      }
    }
    if (buf) chunks.push(buf);
  }

  return chunks
    .slice(0, MAX_CONTENT_EMBEDS)
    .map((c) => new EmbedBuilder().setColor(RAINBOIDS_PURPLE).setDescription(c.slice(0, EMBED_DESCRIPTION_LIMIT)));
}
