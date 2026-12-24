/// <reference lib="dom" />
import type { Shader } from "../shared/shaders";
import { VERT } from "../shared/packed";
import { selectedRecipe } from "./importPrompt";
import { scheduleShader } from "./shaderPower";

const palettes = {
  violet: ["02010A", "04052E", "3D2C8D", "916BBF"],
  ocean: ["020915", "082554", "006d88", "70e6f4"],
  sunset: ["0c0316", "380e41", "b83258", "ffc588"],
  mint: ["010810", "06283c", "137973", "97ffd2"],
};
export function mountShader(canvas: HTMLCanvasElement, config: Shader, preview = false, onFrame?: () => void) {
  const { fragment, packed, colors: original, timeScale = 0.765 } = selectedRecipe(config);
  const palette = config.palette === "original" ? original : palettes[config.palette];
  canvas.style.background = "linear-gradient(135deg," + palette.map((hex) => "#" + hex).join(",") + ")";
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) return;
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  const dispose = () => {
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.width = canvas.height = 1;
  };
  if (!program || !buffer) {
    dispose();
    return;
  }
  const zoom = config.zoom ?? 1;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      dispose();
      return;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("[app-wallpaper]", gl.getProgramInfoLog(program));
    dispose();
    return;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "a_position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const uniform = (name: string) => gl.getUniformLocation(program, "u_" + name);
  const colors = [...palette];
  if (packed) {
    while (colors.length < 8) colors.push(palette[palette.length - 1]);
    const [scale, intensity, paramA, warp] = packed.shape;
    gl.uniform4f(uniform("shape"), scale / zoom, intensity, paramA, warp);
    gl.uniform4f(uniform("surface"), ...packed.surface);
    gl.uniform4f(uniform("finish"), ...packed.finish);
    gl.uniform4f(uniform("transform"), ...packed.transform);
    gl.uniform4f(uniform("space"), ...(packed.offset ?? ([0, 0] as const)), 0, 0);
  }
  gl.uniform3fv(
    uniform("colors[0]"),
    new Float32Array(
      colors.flatMap((hex) =>
        [0, 2, 4].map((i) => {
          const component = parseInt(hex.slice(i, i + 2), 16) / 255;
          // Some recipes specify WebGL colour components to three decimal places.
          return packed?.roundedColors && config.palette === "original"
            ? Math.round(component * 1000) / 1000
            : component;
        }),
      ),
    ),
  );
  const scene = uniform("scene");
  const space = uniform("space"),
    cursor = uniform("cursor");
  const stop = scheduleShader(canvas, config, preview, (time, pointer) => {
    if (gl.isContextLost()) return;
    if (packed?.cursor) {
      const [x, y] = packed.offset ?? [0, 0];
      gl.uniform4f(space, x, y, pointer?.x ?? 0, pointer?.y ?? 0);
      gl.uniform4f(cursor, pointer && packed.cursorEnabled !== false ? 1 : 0, ...packed.cursor);
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform4f(scene, canvas.width, canvas.height, time * timeScale, packed ? palette.length : zoom);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    onFrame?.();
  });
  return () => {
    stop();
    dispose();
  };
}

export function wallpaperShader(config: Shader) {
  const canvas = document.createElement("canvas");
  canvas.id = "app-wallpaper-shader";
  const layer = document.createElement("div");
  layer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:-3";
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  layer.appendChild(canvas);
  document.documentElement.appendChild(layer);
  const stop = mountShader(canvas, config);
  return {
    supported: !!stop,
    stop() {
      stop?.();
      layer.remove();
    },
  };
}
