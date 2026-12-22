import { execFile } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, open, readdir, rename, rm, stat } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const pending = new Map<string, Promise<string>>();
type Screen = { width: number; height: number };

// Ne convertir que les PNG RGB opaques, sans animation ni orientation EXIF.
async function dimensions(path: string) {
  const file = await open(path, "r");
  try {
    const data = Buffer.alloc(65536);
    const { bytesRead } = await file.read(data);
    if (bytesRead < 33 || data.toString("hex", 0, 8) !== "89504e470d0a1a0a" || data[24] !== 8 || data[25] !== 2) return;
    for (let i = 8; i + 8 <= bytesRead; i += data.readUInt32BE(i) + 12) {
      const type = data.toString("ascii", i + 4, i + 8);
      if (["acTL", "tRNS", "eXIf"].includes(type)) return;
      if (type === "IDAT") return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
    }
  } finally {
    await file.close();
  }
}

async function convert(dir: string, path: string, target: string, screen: Screen) {
  const size = await dimensions(path);
  if (!size || !size.width || !size.height || size.width * size.height > 100_000_000) return path;
  // Conserver le cadrage CSS et 8 % de marge pour le mouvement.
  const scale = Math.min(1, 1.08 * Math.max(screen.width / size.width, screen.height / size.height));
  const edge = Math.ceil(Math.max(size.width, size.height) * scale);
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const temp = join(dir, randomUUID() + ".jpg");
  try {
    await run(
      "/usr/bin/sips",
      ["-Z", String(edge), "-s", "format", "jpeg", "-s", "formatOptions", "92", path, "--out", temp],
      { timeout: 20000 },
    );
    if (!(await stat(temp)).size) return path;
    await rename(temp, target);
    return target;
  } finally {
    await rm(temp, { force: true });
  }
}

export async function preview(home: string, path: string, key: string, screen: Screen) {
  if (process.platform !== "darwin") return path;
  const dir = join(home, "cache", "app-wallpaper");
  const id = createHash("sha256")
    .update(JSON.stringify([key, screen.width, screen.height]))
    .digest("hex");
  const target = join(dir, id + ".jpg");
  if (await stat(target).catch(() => null)) return target;
  const existing = pending.get(target);
  if (existing) return existing;
  const job = convert(dir, path, target, screen)
    .catch(() => path)
    .finally(() => pending.delete(target));
  pending.set(target, job);
  return job;
}

// Ne jamais retirer un fichier dont les morceaux peuvent encore être demandés.
export async function prune(home: string, active: () => Set<string>) {
  const dir = join(home, "cache", "app-wallpaper");
  for (const name of await readdir(dir)) {
    const path = join(dir, name);
    if (/^[a-f0-9]{64}\.jpg$/.test(name) && !active().has(path) && !pending.has(path)) {
      await rm(path, { force: true });
    }
  }
}
