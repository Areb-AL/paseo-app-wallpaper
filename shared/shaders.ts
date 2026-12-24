import { z } from "zod";

import { customId, importedSchema } from "./imports";
import { ids } from "./catalog";
export { names } from "./catalog";
const preset = z.union([z.enum(ids), customId]);
export const shaderSchema = z.object({
  preset,
  imports: z.array(importedSchema).max(50).optional(),
  zoom: z.number().min(0.5).max(2).optional(),
  speed: z.enum(["0", "0.5", "1", "1.5", "2"]),
  palette: z.enum(["original", "violet", "ocean", "sunset", "mint"]),
  fps: z.enum(["15", "30", "60"]),
  eco: z.boolean(),
  idleDelay: z.enum(["10", "30", "60", "120", "300", "off"]).optional(),
  favorites: z.array(preset).max(ids.length + 50),
  rotation: z.enum(["off", "1", "5", "15", "60", "1440"]),
});
export type Shader = z.infer<typeof shaderSchema>;
export const defaults: Shader = {
  preset: "violet",
  speed: "1",
  palette: "original",
  fps: "15",
  eco: false,
  idleDelay: "off",
  favorites: [],
  rotation: "off",
};

export function currentShader(config: Shader, now: number) {
  const cycle = config.favorites.length ? config.favorites : [...ids, ...(config.imports ?? []).map((item) => item.id)];
  if (config.rotation === "off" || cycle.length < 2) return { shader: config, nextChangeAt: null };
  const period = Number(config.rotation) * 60000;
  const slot = Math.floor(now / period);
  return { shader: { ...config, preset: cycle[slot % cycle.length] }, nextChangeAt: (slot + 1) * period };
}
