import { ids, recipeFor } from "../shared/catalog";
import { importedRecipe, importedSchema } from "../shared/imports";
import type { Shader } from "../shared/shaders";

export function selectedRecipe(config: Shader) {
  const item = config.imports?.find((x) => x.id === config.preset);
  return item ? importedRecipe(item) : recipeFor(ids.find((id) => id === config.preset) ?? "violet");
}

// Match against bundled GLSL. No part of the pasted program is compiled or evaluated.
function normalize(text: string) {
  return text.replace(/\/\/[^\n]*/g, "").replace(/\s/g, "");
}
export function parsePrompt(text: string) {
  if (text.length > 64000) throw Error("size");
  const start = text.indexOf("#ifdef GL_FRAGMENT_PRECISION_HIGH");
  const end = text.indexOf("gl_FragColor", start);
  if (start < 0 || end < 0) throw Error("format");
  const header = text.slice(0, start);
  const source = normalize(text.slice(start, text.indexOf("}", end) + 1));
  const base = ids.find((id) => {
    const r = recipeFor(id);
    return r.packed && normalize(r.fragment) === source;
  });
  if (!base) throw Error("effect");
  const read = (name: string) => {
    const v = header
      .match(new RegExp("u_" + name + "\\s*=\\s*vec4\\(([^)]+)\\)"))?.[1]
      .split(",")
      .map((x) => x.trim());
    if (v?.length !== 4 || v.some((x) => !x)) throw Error("format");
    return v;
  };
  const scene = read("scene");
  const colors = Array.from(header.matchAll(/vec3\(([^)]+)\)/g), (m) => {
    const rgb = m[1].split(",").map(Number);
    if (rgb.length !== 3 || rgb.some((x) => !Number.isFinite(x) || x < 0 || x > 1)) throw Error("color");
    return rgb
      .map((x) =>
        Math.round(x * 255)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
      .toUpperCase();
  });
  if (colors.length !== Number(scene[3])) throw Error("count");
  const name =
    header.match(/^Style:\s*"([^"\n]+)"/m)?.[1] ?? header.match(/\/\/\s*"([^"\n]+)"/)?.[1] ?? recipeFor(base).name;
  const id =
    "local-" + Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => n.toString(16).padStart(2, "0")).join("");
  return importedSchema.parse({
    id,
    name,
    base,
    colors,
    timeScale: Number(scene[2].replace(/^seconds\s*\*\s*/, "")),
    shape: read("shape").map(Number),
    surface: read("surface").map(Number),
    finish: read("finish").map(Number),
    transform: read("transform").map(Number),
    offset: read("space").slice(0, 2).map(Number),
    cursor: read("cursor").slice(1).map(Number),
    cursorEnabled: !/^Cursor:\s*off/i.test(header.match(/^Cursor:.*$/im)?.[0] ?? "Cursor: off"),
  });
}
