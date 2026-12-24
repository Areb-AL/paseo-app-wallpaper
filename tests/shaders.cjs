// Run with esbuild, playwright and Chrome installed. No Paseo session required.
const assert = require("node:assert/strict");
const { buildSync } = require("esbuild");
const { chromium } = require("playwright");

async function test() {
  const script = buildSync({
    stdin: { contents: 'export * from "./client/shader"; export * from "./shared/shaders"', resolveDir: process.cwd() },
    bundle: true,
    write: false,
    globalName: "wallpaper",
  }).outputFiles[0].text;
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 480, height: 300 } });
    await page.addScriptTag({ content: script });
    const report = await page.evaluate(async () => {
      const battery = Object.assign(new EventTarget(), { charging: true });
      Object.defineProperty(navigator, "getBattery", { value: async () => battery });
      const { defaults, currentShader, wallpaperShader } = wallpaper;
      const config = { ...defaults, favorites: ["aurora", "violet"], rotation: "1" };
      const cycle = [0, 60000, 120000].map((t) => currentShader(config, t).shader.preset);
      const results = [];
      const gl = WebGLRenderingContext.prototype;
      const draw = gl.drawArrays;
      let frames = 0;
      gl.drawArrays = function (...args) {
        frames++;
        return draw.apply(this, args);
      };
      const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const cases = [
        ["violet", "30", false],
        ["smoke", "15", true],
        ["aurora", "15", false],
        ["eclipse", "60", false],
        ["eclipse", "60", true],
      ];
      for (const preset of Object.keys(wallpaper.names)) {
        if (!cases.some(([id]) => id === preset)) cases.push([preset, "15", false]);
        wallpaper.shaderSchema.parse({ ...defaults, preset, favorites: Object.keys(wallpaper.names) });
      }
      for (const [preset, fps, eco] of cases) {
        const handle = wallpaperShader({ ...defaults, preset, fps, eco });
        if (!handle.supported) throw Error(preset + " failed to compile");
        const canvas = document.querySelector("canvas");
        const context = canvas.getContext("webgl");
        await delay(350);
        if (preset === "smoke" || preset === "silk") {
          window.dispatchEvent(new PointerEvent("pointermove", { clientX: 360, clientY: 75 }));
          await delay(240);
          const program = context.getParameter(context.CURRENT_PROGRAM);
          const read = (name) => context.getUniform(program, context.getUniformLocation(program, "u_" + name));
          for (const [name, values] of Object.entries(preset === "silk" ? {
            "colors[0]": [0.078, 0.043, 0.18],
            "colors[1]": [0.235, 0.008, 0.643],
            "colors[2]": [0.427, 0.29, 1],
            "colors[3]": [0.235, 0.008, 0.643],
            "colors[4]": [0.078, 0.043, 0.18],
            space: [0, 0, 0.5, 0.5],
            cursor: [0, 2, 0.65, 0.46],
            shape: [1.2, 0.4, 0.5, 0],
            surface: [2.4, 1, 0, 1],
            finish: [0, 0.35, 0, 0.03],
            transform: [7, 0, 0.02, 1],
          } : {
            "colors[0]": [0.012, 0.071, 0.055],
            "colors[1]": [0.055, 0.486, 0.353],
            "colors[2]": [0.486, 0.898, 0.467],
            "colors[3]": [0.957, 1, 0.78],
            space: [0.11, 0.08, 0.5, 0.5],
            cursor: [1, 1, 0.36, 0.68],
            shape: [1.74, 0.83, 0.29, 0.05],
            surface: [1.92, 1.18, -0.04, 1.04],
            finish: [3.75, 0.38, 0.005, 0.02],
            transform: [9539, 1.75, 0.12, 1],
          })) {
            const actual = read(name);
            if (values.some((x, i) => Math.abs(x - actual[i]) > 0.0001)) throw Error(name + " " + actual);
          }
          const [, , time, count] = read("scene");
          if (preset === "silk" ? time <= 0 || count !== 5 : time >= 0 || count !== 4) throw Error(preset + " scene");
        }
        frames = 0;
        const start = performance.now();
        await delay(1100);
        const rate = Math.round((frames * 1000) / (performance.now() - start));
        const error = context.getError();
        Object.defineProperty(document, "hidden", { configurable: true, value: true });
        document.dispatchEvent(new Event("visibilitychange"));
        frames = 0;
        await delay(120);
        const paused = frames === 0;
        delete document.hidden;
        document.dispatchEvent(new Event("visibilitychange"));
        await delay(180);
        const resumed = frames > 0;
        window.dispatchEvent(new Event("blur"));
        frames = 0;
        await delay(160);
        if (frames) throw Error("Rendering after blur: " + preset);
        window.dispatchEvent(new Event("focus"));
        await delay(220);
        if (!frames) throw Error("Did not resume: " + preset);
        handle.stop();
        results.push({
          preset,
          fps,
          eco,
          rate,
          error,
          paused,
          resumed,
          released: context.isContextLost() && !document.querySelector("canvas"),
        });
      }
      if (defaults.idleDelay !== "off") throw Error("Expected Never by default");
      const bg = wallpaperShader({ ...defaults, fps: "60", idleDelay: "10" });
      const canvas = document.querySelector("canvas");
      canvas.style.width = "1200px";
      canvas.style.height = "700px";
      await delay(300);
      battery.charging = false;
      battery.dispatchEvent(new Event("chargingchange"));
      await delay(180);
      if (canvas.width * canvas.height > 288000) throw Error("Battery resolution");
      frames = 0;
      await delay(1000);
      if (frames < 1 || frames > 11) throw Error("Battery FPS " + frames);
      const thumb = document.createElement("canvas");
      thumb.style.cssText = "position:fixed;inset:0;width:256px;height:128px";
      document.body.appendChild(thumb);
      const stop = wallpaper.mountShader(thumb, defaults, true);
      await delay(350);
      const original = gl.drawArrays;
      let backgroundFrames = 0;
      gl.drawArrays = function (...args) {
        if (this.canvas === canvas) backgroundFrames++;
        return original.apply(this, args);
      };
      await delay(300);
      if (backgroundFrames) throw Error("Duplicate renderer");
      stop();
      thumb.remove();
      await delay(300);
      if (!backgroundFrames) throw Error("Background failed to wake");
      battery.charging = true;
      battery.dispatchEvent(new Event("chargingchange"));
      await delay(200);
      frames = 0;
      await delay(450);
      if (frames < 6) throw Error("AC power failed to resume");
      // Jump past the idle threshold without spending ten seconds at full rate.
      const clock = performance.now.bind(performance);
      performance.now = () => clock() + 10500;
      await delay(350);
      frames = 0;
      await delay(1050);
      if (frames < 2 || frames > 5) throw Error("Idle limit " + frames);
      window.dispatchEvent(new KeyboardEvent("keydown"));
      await delay(100);
      frames = 0;
      await delay(420);
      if (frames < 6) throw Error("Input did not resume animation");
      delete performance.now;
      bg.stop();
      for (const idleDelay of ["120", "off", undefined]) {
        const handle = wallpaperShader(wallpaper.shaderSchema.parse({ ...defaults, idleDelay }));
        await delay(250);
        for (const elapsed of [11000, 301000]) {
          performance.now = () => clock() + elapsed;
          await delay(350);
          frames = 0;
          await delay(1000);
          const slow = idleDelay === "120" && elapsed > 120000;
          if (slow ? frames < 2 || frames > 5 : frames < 7) throw Error("Idle " + idleDelay + " " + frames);
        }
        delete performance.now;
        handle.stop();
      }
      return { cycle, results };
    });
    console.table(report.results);
    assert.deepEqual(report.cycle, ["aurora", "violet", "aurora"]);
    for (const row of report.results) {
      assert(row.rate > 0 && row.rate <= (row.eco ? 10 : +row.fps) + 1);
      assert(row.paused && row.resumed && row.released && !row.error);
    }
  } finally {
    await browser.close();
  }
}
test().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
