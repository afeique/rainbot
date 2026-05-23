import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Project root relative to this module (works under tsx in dev and dist/ in prod).
// src|dist /store -> project root
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** Writable runtime state, mounted as a Docker volume in production. */
export const DATA_DIR = path.join(projectRoot, "data");
/** Committed default content used to seed `data/` on first run. */
export const CONTENT_DIR = path.join(projectRoot, "content");

export function dataPath(file: string): string {
  return path.join(DATA_DIR, file);
}

async function ensureDataDir(): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
}

/** Reads a JSON file from data/, returning `fallback` if it doesn't exist yet. */
export async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    const raw = await readFile(dataPath(file), "utf8");
    return JSON.parse(raw) as T;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return fallback;
    throw err;
  }
}

/** Writes a JSON file to data/ atomically (write temp then rename). */
export async function writeJson(file: string, value: unknown): Promise<void> {
  await ensureDataDir();
  const target = dataPath(file);
  const tmp = `${target}.tmp`;
  await writeFile(tmp, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  await rename(tmp, target);
}

/** Reads a text file from data/, returning `fallback` if it doesn't exist yet. */
export async function readText(file: string, fallback: string): Promise<string> {
  try {
    return await readFile(dataPath(file), "utf8");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return fallback;
    throw err;
  }
}

/** Writes a text file to data/ atomically. */
export async function writeText(file: string, value: string): Promise<void> {
  await ensureDataDir();
  const target = dataPath(file);
  const tmp = `${target}.tmp`;
  await writeFile(tmp, value, "utf8");
  await rename(tmp, target);
}
