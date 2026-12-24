import { z } from "zod";
import { ids, recipeFor, type Recipe } from "./catalog";

const number = z.number().finite().min(-65535).max(65535);
const vec4 = z.tuple([number, number, number, number]);
export const customId = z.string().regex(/^local-[a-f0-9]{16}$/);
export const importedSchema = z.object({
  id: customId,
  name: z.string().trim().min(1).max(80),
  base: z.enum(ids).refine((id) => !!recipeFor(id).packed),
  colors: z
    .array(z.string().regex(/^[A-F0-9]{6}$/))
    .min(2)
    .max(8),
  timeScale: z.number().min(-10).max(10),
  shape: vec4,
  surface: vec4,
  finish: vec4,
  transform: vec4,
  offset: z.tuple([number, number]),
  cursor: z.tuple([number, number, number]),
  cursorEnabled: z.boolean(),
});
export type Imported = z.infer<typeof importedSchema>;
export function importedRecipe(item: Imported): Recipe {
  const { name, base, colors, timeScale, id, ...packed } = item;
  return {
    name,
    fragment: recipeFor(base).fragment,
    colors,
    timeScale,
    packed: { ...packed, roundedColors: true },
    credit: "21st.dev",
  };
}
