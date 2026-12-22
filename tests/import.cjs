const assert = require("node:assert/strict");
const { buildSync } = require("esbuild");
const script = buildSync({
  stdin: {
    contents: 'export * from "./client/importPrompt"; export * from "./shared/shaders";export * from "./shared/packed"',
    resolveDir: process.cwd(),
  },
  bundle: true,
  platform: "node",
  write: false,
}).outputFiles[0].text;
const mod = { exports: {} };
new Function("module", "exports", script)(mod, mod.exports);
const { parsePrompt, selectedRecipe, defaults, shaderSchema, FRAG, SMOKE, currentShader } = mod.exports;
const prompt = `Add an animated WebGL shader background to my app.
Style: "Silk" (flow shader).
Cursor: off.
//   u_colors[8] (first 5 used)
//   vec3(0.078, 0.043, 0.180)
//   vec3(0.235, 0.008, 0.643)
//   vec3(0.427, 0.290, 1.000)
//   vec3(0.235, 0.008, 0.643)
//   vec3(0.078, 0.043, 0.180)
//   u_scene = vec4(canvas width, canvas height, seconds * 0.33, 5.0)
//   u_shape = vec4(1.20, 0.40, 0.50, 0.00)
//   u_surface = vec4(2.40, 1.00, 0.00, 1.00)
//   u_finish = vec4(0.00, 0.35, 0.000, 0.03)
//   u_transform = vec4(7.0, 0.00, 0.02, 1.0)
//   u_space = vec4(0.00, 0.00, pointer x, pointer y)
//   u_cursor = vec4(presence, 2.0, 0.65, 0.46)
${FRAG}
- Feed u_colors plus the packed uniforms.`;
const item = parsePrompt(prompt);
assert.equal(item.cursorEnabled, false);
assert.equal(item.colors[1], "3C02A4");
assert.equal(item.timeScale, 0.33);
const smoke = parsePrompt(prompt.replace(FRAG, SMOKE).replace("Cursor: off", "Cursor: repel").replace("0.33", "-1.03"));
assert.equal(smoke.cursorEnabled, true);
assert.equal(smoke.timeScale, -1.03);
const cfg = shaderSchema.parse(
  JSON.parse(
    JSON.stringify({
      ...defaults,
      preset: item.id,
      imports: [item, smoke],
      favorites: [item.id, smoke.id],
      rotation: "1",
    }),
  ),
);
assert.equal(selectedRecipe(cfg).fragment, FRAG);
assert.equal(selectedRecipe(currentShader(cfg, 60000).shader).fragment, SMOKE);
assert.throws(() => parsePrompt(prompt.replace("void main()", "void unknown()")));
assert.throws(() => parsePrompt(prompt.replace("0.33", "Infinity")));
assert.throws(() => parsePrompt("<script>alert(1)</script>"));
module.exports = prompt;
