import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.resolve(here, "../data/db.json");

export async function readDB() {
  try {
    const raw = await fs.readFile(DB_PATH, "utf8");
    return JSON.parse(raw);
  } catch {
    const initial = { films: [], posts: [] };
    await writeDB(initial);
    return initial;
  }
}

export async function writeDB(data) {
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
  const temp = `${DB_PATH}.tmp`;
  await fs.writeFile(temp, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(temp, DB_PATH);
}

export const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
