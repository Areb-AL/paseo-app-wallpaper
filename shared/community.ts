// 21st.dev Shader Builder exports. Only the effect-specific GLSL differs.
import { packedFragment } from "./packed";
import type { Recipe } from "./catalog";

export const community = {
  // https://21st.dev/community/shaders/prism-aurora-veil-dcd811aa-ef33-45cf-8969-29da25d84f81
  "prism-aurora-veil": {
    name: "Prism Aurora Veil",
    credit: "21st.dev · @moonshot",
    colors: ["1E3A8A", "2563EB", "06B6D4", "10B981", "34D399"],
    timeScale: 0.67,
    packed: {
      shape: [1.5, 0.5, 0.5, 0.0],
      surface: [2.4, 1.05, 0.0, 1.0],
      finish: [0.0, 0.15, 0.0, 0.035],
      transform: [1.0, 0.0, 0.0, 1.0],
      offset: [0.0, 0.0],
      cursor: [4.0, 0.0, 0.46],
      cursorEnabled: false,
    },
    fragment:
      packedFragment(`// Prism Aurora Veil: a soft, calm aurora flows across the top of the page and leans toward the cursor.
// Its lower hem splits into a faint spectral fringe, like light leaving a prism.
float veil(vec2 s, float t, float shift) {
  float hem = 0.05 + 0.08 * sin(s.x * 1.1 + t * 0.18) + 0.04 * sin(s.x * 2.6 - t * 0.23) + shift;
  float d = s.y - hem;
  float rays = 0.65 + 0.35 * sin(s.x * 7.0 + 1.8 * sin(s.x * 1.7 + t * 0.21) + t * 0.1);
  return smoothstep(-0.16, 0.22, d) * rays;
}
vec3 shade(vec2 uv, vec2 p, float t) {
  float m = min(u_resolution.x, u_resolution.y);
  vec2 s = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / m;
  s.x -= 0.25 * u_mouse.x * clamp(u_cursorPresence, 0.0, 1.0);
  float hue = 0.5 + 0.32 * sin(s.x * (2.2 + u_intensity * 2.0) + t * 0.11) + 0.18 * sin(s.x * 4.1 - t * 0.17);
  float spread = 0.01 + u_paramA * 0.025;
  vec3 v = vec3(veil(s, t, -spread), veil(s, t, 0.0), veil(s, t, spread));
  vec3 col = palette(clamp(hue, 0.0, 1.0)) * v.g + (v - v.g) * 0.8;
  float top = smoothstep(0.75, 0.2, s.y);                                                 // light thins toward the top edge
  return vec3(0.01, 0.01, 0.014) + col * mix(0.75, 1.0, top);
}

`),
  },
  // https://21st.dev/community/shaders/warmth-ripple-4e121c2b-b059-4f05-83f5-a1626b294cad
  "warmth-ripple": {
    name: "Warmth Ripple",
    credit: "21st.dev · @serafimcloud",
    colors: ["160B0B", "C2402A", "F49D37", "FFE8C2"],
    timeScale: 0.765,
    packed: {
      shape: [1.64, 0.3, 0.5, 0.0],
      surface: [2.4, 1.005, 0.0, 1.0],
      finish: [0.0, 0.0, 0.0, 0.028],
      transform: [948.0, 0.0, 0.0, 0.0],
      offset: [0.0, 0.0],
    },
    fragment: packedFragment(`vec3 shade(vec2 uv, vec2 p, float t) {
  float k = 2.0 + u_intensity * 6.0;
  float v = sin(p.x * k + t) + sin(p.y * k * 0.8 - t * 0.7)
    + sin((p.x + p.y) * k * 0.6 + t * 0.5)
    + sin(length(p) * k * 1.2 - t);
  return palette(0.5 + 0.5 * sin(v + u_seed));
}
`),
  },
  // https://21st.dev/community/shaders/prism-fluted-orb-1b5436e4-62d2-44ae-a2b8-8c51d0f3e3c2
  "prism-fluted-orb": {
    name: "Prism Fluted Orb",
    credit: "21st.dev · @moonshot",
    colors: ["1B0B3A", "6D28D9", "F472B6", "FDBA74", "FFF7ED"],
    timeScale: 1.525,
    packed: {
      shape: [1.5, 0.4, 0.45, 0.0],
      surface: [2.4, 1.05, 0.0, 1.0],
      finish: [0.0, 0.0, 0.0, 0.028],
      transform: [1.0, 0.0, 0.0, 1.0],
      offset: [0.0, 0.0],
    },
    fragment:
      packedFragment(`// Prism Fluted Orb: a soft glowing orb drifts behind fluted glass; every flute refracts it and splits its edge into RGB.
vec3 orb(vec2 s, float t) {
  vec2 c = vec2(0.38 * sin(t * 0.36), 0.14 * sin(t * 0.52));
  float r = length(s - c);
  return palette(clamp(1.0 - r * 1.6, 0.0, 1.0)) * exp(-r * r * 6.0) + palette(0.3) * 0.06;
}
vec3 shade(vec2 uv, vec2 p, float t) {
  float m = min(u_resolution.x, u_resolution.y);
  vec2 s = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / m;
  float n = 10.0 + floor(u_intensity * 22.0);
  float f = fract(s.x * n + 0.5) - 0.5;
  float off = -f / n * (1.5 + 3.0 * u_paramA);
  float disp = 0.12 + 0.3 * abs(f);
  vec3 col = vec3(orb(s + vec2(off * (1.0 - disp), 0.0), t).r, orb(s + vec2(off, 0.0), t).g, orb(s + vec2(off * (1.0 + disp), 0.0), t).b);
  float groove = pow(abs(f) * 2.0, 8.0);
  float spec = exp(-pow((f + 0.25) * 10.0, 2.0)) * 0.06;
  return vec3(0.006) + col * (1.0 - 0.5 * groove) + spec;
}

`),
  },
  // https://21st.dev/community/shaders/prism-liquid-chrome-d22d6caf-1d3f-4d58-aceb-9fc00eae3ac2
  "prism-liquid-chrome": {
    name: "Prism Liquid Chrome",
    credit: "21st.dev · @moonshot",
    colors: ["05050A", "2A2D3A", "8A90A8", "E8EAF2", "FFFFFF"],
    timeScale: 0.86,
    packed: {
      shape: [1.5, 0.5, 0.5, 0.0],
      surface: [2.4, 1.05, 0.0, 1.0],
      finish: [0.0, 0.0, 0.0, 0.028],
      transform: [1.0, 0.0, 0.0, 1.0],
      offset: [0.0, 0.0],
    },
    fragment:
      packedFragment(`// Prism Liquid Chrome: a slow molten-metal surface; reflections band like chrome and the grazing edges turn iridescent.
float surf(vec2 q, float t) { return fbm(q + 1.4 * fbm(q * 0.8 + vec2(t * 0.05, -t * 0.04) + u_seed) + t * 0.02); }
vec3 shade(vec2 uv, vec2 p, float t) {
  float m = min(u_resolution.x, u_resolution.y);
  vec2 q = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / m * (0.55 + 0.5 * u_intensity);
  float e = 0.012, h = surf(q, t);
  vec3 n = normalize(vec3(h - surf(q + vec2(e, 0.0), t), h - surf(q + vec2(0.0, e), t), e * 1.4));
  vec3 r = reflect(vec3(0.0, 0.0, -1.0), n);
  float sky = pow(0.5 + 0.5 * r.y, 2.2) * 0.85 + 0.3 * smoothstep(0.6, 0.95, sin(r.x * 3.0 + r.y * 2.0) * 0.5 + 0.5);
  float fres = pow(1.0 - n.z, 2.0);
  vec3 film = 0.5 + 0.5 * cos(6.2831 * (h * 2.0 + vec3(0.0, 0.33, 0.67)));
  vec3 col = palette(clamp(sky, 0.0, 1.0)) * (0.35 + 0.65 * sky);
  return col + film * fres * (0.25 + 0.5 * u_paramA);
}

`),
  },
  // https://21st.dev/community/shaders/electric-aura-6105754a-2b84-4ac3-914d-3f6f51d0546c
  "electric-aura": {
    name: "Electric Aura",
    credit: "21st.dev · @serafimcloud",
    colors: ["000000", "1F51FF", "00E5FF", "EAFDFF"],
    timeScale: 0.746,
    packed: {
      shape: [1.92, 0.33, 0.5, 0.0],
      surface: [2.4, 0.906, 0.0, 1.0],
      finish: [0.0, 0.0, 0.0, 0.035],
      transform: [8808.0, 0.0, 0.0, 0.0],
      offset: [0.0, 0.0],
    },
    fragment: packedFragment(`vec3 shade(vec2 uv, vec2 p, float t) {
  float wob = fbm(p * 2.0 + t * 0.25 + u_seed) - 0.5;
  float d = length(p) + wob * u_intensity * 0.5;
  float core = 1.0 - smoothstep(0.0, 0.75, d);
  float halo = exp(-d * 2.5) * 0.5;
  return palette(clamp(core + halo, 0.0, 1.0));
}
`),
  },
  // https://21st.dev/community/shaders/prism-sliced-light-4a180869-91e1-40e0-8464-2fabf9e007a6
  "prism-sliced-light": {
    name: "Prism Sliced Light",
    credit: "21st.dev · @moonshot",
    colors: ["1B1B5E", "4E5BFF", "F2F0FF", "FF5C9A", "FF9A6B"],
    timeScale: 0.86,
    packed: {
      shape: [1.5, 0.5, 0.5, 0.0],
      surface: [2.4, 1.05, 0.0, 1.0],
      finish: [0.0, 0.2, 0.0, 0.028],
      transform: [1.0, 0.0, 0.0, 1.0],
      offset: [0.0, 0.0],
      cursor: [4.0, 0.0, 0.46],
      cursorEnabled: false,
    },
    fragment:
      packedFragment(`// Prism Sliced Light: a soft wave of coloured light sliced into glowing capsule bars, seen in depth. Bars near the
// focus are crisp, the rest melt out of focus. The focus drifts, or follows the cursor when "React to cursor" is on.
vec3 shade(vec2 uv, vec2 p, float t) {
  float m = min(u_resolution.x, u_resolution.y);
  vec2 s = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / m;
  float aspect = u_resolution.x / m;
  float n = 16.0 + floor(u_intensity * 18.0);
  float cell = aspect / n;
  float id = floor((s.x + aspect * 0.5) / cell);
  float cx = (id + 0.5) * cell - aspect * 0.5;
  float focus = mix(0.45 * sin(t * 0.16), 0.5 * u_mouse.x * aspect, clamp(u_cursorPresence, 0.0, 1.0));
  float blur = clamp(abs(cx - focus) * 1.3, 0.0, 1.0);
  float y0 = -0.06 + 0.13 * sin(cx * 2.0 + t * 0.7) + 0.05 * sin(cx * 4.3 - t * 0.9);
  float half_h = 0.1 + 0.05 * sin(cx * 1.6 + t * 0.3 + 1.0);
  float w = cell * 0.26;
  float soft = 0.004 + 0.03 * blur;
  float spread = 0.01 + u_paramA * 0.02;
  vec3 col = vec3(0.0);
  for (int c = 0; c < 3; c++) {                                                          // R, G, B ride offset capsules
    float off = (float(c) - 1.0) * spread;
    vec2 q = vec2(s.x - cx, s.y - y0 - off);
    vec2 d = abs(q) - vec2(0.0, half_h);
    float sd = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - w;                         // capsule distance
    float body = smoothstep(soft, -soft, sd);
    float glow = exp(-max(sd, 0.0) * (40.0 - 30.0 * blur)) * 0.35;
    float along = clamp(0.5 + q.y / (2.0 * half_h + 0.001) * 0.9, 0.0, 1.0);
    col[c] = palette(along)[c] * (body * (0.9 - 0.45 * blur) + glow);
  }
  col += palette(0.5) * 0.05 * exp(-abs(s.y - y0) * 5.0);                                // haze behind the bars
  return vec3(0.008) + col;
}

`),
  },
  // https://21st.dev/community/shaders/ocean-swirl-dbe14abd-9770-4493-85cf-3bb10be6228a
  "ocean-swirl": {
    name: "Ocean Swirl",
    credit: "21st.dev · @serafimcloud",
    colors: ["031C26", "1B6CA8", "5AD2F4", "EAF9FF"],
    timeScale: 0.613,
    packed: {
      shape: [1.08, 0.51, 0.5, 0.0],
      surface: [2.4, 0.933, 0.0, 1.0],
      finish: [0.0, 0.0, 0.0, 0.091],
      transform: [3267.0, 0.0, 0.0, 0.0],
      offset: [0.0, 0.0],
    },
    fragment: packedFragment(`vec3 shade(vec2 uv, vec2 p, float t) {
  float a = fbm(p * 2.0 + u_seed) * 6.2831;
  vec2 dir = vec2(cos(a), sin(a));
  float v = fbm(p * 3.0 + dir * (u_intensity * 2.0) + t * 0.12);
  return palette(v);
}
`),
  },
  // https://21st.dev/community/shaders/prism-grain-mesh-e1495759-e041-4bac-bf86-41458f85ef29
  "prism-grain-mesh": {
    name: "Prism Grain Mesh",
    credit: "21st.dev · @moonshot",
    colors: ["0B0B2B", "5B21B6", "DB2777", "F59E0B", "0EA5E9"],
    timeScale: 1.525,
    packed: {
      shape: [1.5, 0.4, 0.5, 0.0],
      surface: [2.4, 1.05, 0.0, 1.0],
      finish: [0.0, 0.0, 0.0, 0.063],
      transform: [1.0, 0.0, 0.0, 1.0],
      offset: [0.0, 0.0],
    },
    fragment: packedFragment(`// Prism Grain Mesh: five coloured light points drift and blend into a deep mesh gradient.
vec3 shade(vec2 uv, vec2 p, float t) {
  float m = min(u_resolution.x, u_resolution.y);
  vec2 s = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / m;
  vec3 acc = vec3(0.0);
  float wsum = 0.0;
  for (int k = 0; k < 5; k++) {
    float i = float(k);
    vec2 c = vec2(0.6 * sin(t * (0.2 + 0.04 * i) + i * 1.9 + u_seed), 0.35 * cos(t * (0.16 + 0.03 * i) + i * 2.6));
    float w = 1.0 / pow(length(s - c) + 0.08, 2.0 + 2.0 * u_intensity);
    acc += palette(i / 4.0) * w;
    wsum += w;
  }
  vec3 col = acc / wsum;
  float shadow = smoothstep(1.3, 0.2, length(s * vec2(0.8, 1.1)));
  return col * (0.25 + 0.75 * shadow);
}

`),
  },
  // https://21st.dev/community/shaders/molten-cells-399f42a5-1bb9-4343-9300-24789ee9dd4e
  "molten-cells": {
    name: "Molten Cells",
    credit: "21st.dev · @serafimcloud",
    colors: ["140A00", "FF6D00", "FFC300", "FFF1B8"],
    timeScale: 1.031,
    packed: {
      shape: [1.74, 0.72, 0.5, 0.0],
      surface: [2.4, 1.203, 0.0, 1.0],
      finish: [0.0, 0.0, 0.0, 0.0],
      transform: [9328.0, 0.0, 0.0, 0.0],
      offset: [0.0, 0.0],
    },
    fragment: packedFragment(`vec3 shade(vec2 uv, vec2 p, float t) {
  vec2 g = p * (3.0 + u_intensity * 4.0);
  vec2 ig = floor(g);
  vec2 fg = fract(g);
  float m = 1.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 o = vec2(float(x), float(y));
      vec2 r = o + 0.5 + 0.45 * sin(t * 0.7 + 6.2831 * hash22(ig + o + u_seed)) - fg;
      m = min(m, dot(r, r));
    }
  }
  float v = 1.0 - smoothstep(0.0, 1.0, m);
  return palette(pow(v, 2.2));
}
`),
  },
  // https://21st.dev/community/shaders/prism-dot-matrix-df7f7c45-fcab-4c69-addf-f740f330a256
  "prism-dot-matrix": {
    name: "Prism Dot Matrix",
    credit: "21st.dev · @moonshot",
    colors: ["0A1A14", "14532D", "34D399", "A7F3D0", "F0FDF4"],
    timeScale: 0.86,
    packed: {
      shape: [1.5, 0.45, 0.5, 0.0],
      surface: [2.4, 1.05, 0.0, 1.0],
      finish: [0.0, 0.0, 0.0, 0.028],
      transform: [1.0, 0.0, 0.0, 1.0],
      offset: [0.0, 0.0],
    },
    fragment:
      packedFragment(`// Prism Dot Matrix: a field of soft LEDs; waves of light roll across it like digits spinning into their slots.
vec3 shade(vec2 uv, vec2 p, float t) {
  float m = min(u_resolution.x, u_resolution.y);
  vec2 s = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / m;
  float cell = 0.022 + 0.018 * (1.0 - u_intensity);
  vec2 id = floor(s / cell), c = (id + 0.5) * cell;
  float col_ = id.x;
  float roll = fract(t * 0.25 + hash21(vec2(col_, 3.0 + u_seed)) * 0.6);
  float wave = 0.5 + 0.5 * sin(c.x * 4.0 + c.y * 1.5 - t * 1.3 + 0.8 * sin(c.y * 3.0 + t * 0.5));
  float lit = smoothstep(0.35, 0.9, wave) * (0.4 + 0.6 * smoothstep(0.0, 0.3, roll) * smoothstep(1.0, 0.6, roll));
  lit *= smoothstep(1.25, 0.35, length(s * vec2(0.6, 1.0)));
  float d = length(s - c) / cell;
  float led = smoothstep(0.34, 0.24, d);
  float glow = exp(-d * d * 6.0) * 0.5;
  vec3 tone = palette(lit) + vec3(0.06, -0.02, 0.05) * u_paramA * glow;   // faint prism tint in the halo
  return vec3(0.01) + tone * (led * (0.06 + lit) + glow * lit);
}

`),
  },
  // https://21st.dev/community/shaders/prism-folded-paper-50800fcf-a389-4770-9fe7-8aa97b065d68
  "prism-folded-paper": {
    name: "Prism Folded Paper",
    credit: "21st.dev · @moonshot",
    colors: ["0C0A09", "44403C", "A8A29E", "F5F5F4", "FFFFFF"],
    timeScale: 1.525,
    packed: {
      shape: [1.5, 0.5, 0.4, 0.0],
      surface: [2.4, 1.05, 0.0, 1.0],
      finish: [0.0, 0.0, 0.0, 0.028],
      transform: [1.0, 0.0, 0.0, 1.0],
      offset: [0.0, 0.0],
    },
    fragment:
      packedFragment(`// Prism Folded Paper: a sheet folded along slowly turning creases; each facet catches the light differently.
vec3 shade(vec2 uv, vec2 p, float t) {
  float m = min(u_resolution.x, u_resolution.y);
  vec2 s = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / m;
  float v = 0.5, crease = 0.0;
  for (int k = 0; k < 5; k++) {
    float i = float(k);
    float a = i * 1.26 + 0.25 * sin(t * (0.07 + 0.02 * i) + i) + u_seed;
    vec2 n = vec2(cos(a), sin(a));
    float d = dot(s - 0.2 * vec2(sin(i * 2.1), cos(i * 1.7)), n);
    float side = smoothstep(-0.004, 0.004, d) * 2.0 - 1.0;
    v += side * (0.12 - 0.015 * i) * (0.6 + 0.6 * u_intensity);
    crease += exp(-d * d * 40000.0) * 0.25;
  }
  float shadeV = clamp(v, 0.0, 1.0);
  return palette(shadeV) * (0.35 + 0.65 * shadeV) + crease * palette(1.0) * (0.3 + u_paramA);
}

`),
  },
  // https://21st.dev/community/shaders/crimson-veil-d73083f2-d0f0-4ad2-9bee-57429d4fd1e7
  "crimson-veil": {
    name: "Crimson Veil",
    credit: "21st.dev · @serafimcloud",
    colors: ["1A1423", "B75D69", "EACDC2", "FFF5EB"],
    timeScale: 1.012,
    packed: {
      shape: [1.88, 0.27, 0.5, 0.0],
      surface: [2.4, 1.149, 0.0, 1.0],
      finish: [0.0, 0.0, 0.0, 0.087],
      transform: [2009.0, 0.0, 0.0, 0.0],
      offset: [0.0, 0.0],
    },
    fragment: packedFragment(`vec3 shade(vec2 uv, vec2 p, float t) {
  float curtain = fbm(vec2(p.x * 2.0 + t * 0.15, p.y * 0.6 - t * 0.05) + u_seed);
  float band = fbm(vec2(p.x * 3.5 - t * 0.1, curtain * (2.0 + u_intensity * 3.0)));
  float glow = smoothstep(0.15, 0.85, band) * (1.0 - abs(p.y) * 0.7);
  return palette(clamp(glow, 0.0, 1.0));
}
`),
  },
  // https://21st.dev/community/shaders/prism-light-pillars-4a22fd98-9bab-4e67-8c2c-04c71b78a666
  "prism-light-pillars": {
    name: "Prism Light Pillars",
    credit: "21st.dev · @moonshot",
    colors: ["4F46E5", "8B5CF6", "EC4899", "F59E0B", "22D3EE"],
    timeScale: 1.525,
    packed: {
      shape: [1.5, 0.45, 0.5, 0.0],
      surface: [2.4, 1.05, 0.0, 1.0],
      finish: [0.0, 0.0, 0.0, 0.028],
      transform: [1.0, 0.0, 0.0, 1.0],
      offset: [0.0, 0.0],
    },
    fragment:
      packedFragment(`// Prism Light Pillars: soft columns of light rise from a glossy floor and are mirrored in it.
vec3 pillars(vec2 s, float t) {
  vec3 c = vec3(0.0);
  for (int k = 0; k < 7; k++) {
    float i = float(k);
    float x = (i - 3.0) * 0.28 + 0.06 * sin(t * 0.2 + i * 1.7);
    float w = 0.04 + 0.035 * (0.5 + 0.5 * sin(t * 0.31 + i * 2.3));
    float lum = 0.55 + 0.45 * sin(t * 0.4 + i * 1.1);
    c += palette(i / 6.0) * exp(-pow((s.x - x) / w, 2.0)) * lum;
  }
  return c;
}
vec3 shade(vec2 uv, vec2 p, float t) {
  float m = min(u_resolution.x, u_resolution.y);
  vec2 s = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / m;
  float floorY = -0.22;
  float y = s.y - floorY;
  vec3 col;
  if (y > 0.0) {
    col = pillars(s, t) * exp(-y * (0.6 + 0.8 * (1.0 - u_intensity))) * 1.6 * (0.6 + 0.4 * smoothstep(0.0, 0.05, y));
  } else {
    vec2 r = vec2(s.x + 0.006 * sin(y * 120.0 + t * 2.0), floorY - y);
    col = pillars(r, t) * exp(y * 6.0) * 0.45;                              // glossy reflection
  }
  col += palette(0.5) * 0.08 * exp(-abs(y) * 18.0);                         // light pooling on the floor line
  return vec3(0.006) + col;
}

`),
  },
  // https://21st.dev/community/shaders/prism-caustic-pool-54dc7d15-5f87-4132-8f7c-6310f57613e7
  "prism-caustic-pool": {
    name: "Prism Caustic Pool",
    credit: "21st.dev · @moonshot",
    colors: ["020812", "06223F", "0E5A7A", "5FD3E6", "E6FCFF"],
    timeScale: 0.86,
    packed: {
      shape: [1.5, 0.4, 0.4, 0.0],
      surface: [2.4, 1.05, 0.0, 1.0],
      finish: [0.0, 0.0, 0.0, 0.028],
      transform: [1.0, 0.0, 0.0, 1.0],
      offset: [0.0, 0.0],
    },
    fragment:
      packedFragment(`// Prism Caustic Pool: quiet caustic light drifts across a deep pool floor; every bright line carries a faint rainbow fringe.
float web(vec2 p, float t) {
  p += 0.12 * vec2(sin(p.y * 2.3 + t * 0.5), cos(p.x * 2.1 - t * 0.45));
  vec2 i = floor(p), f = fract(p);
  float f1 = 8.0, f2 = 8.0;
  for (int y = -1; y <= 1; y++)
    for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y));
      vec2 h = hash22(i + g + u_seed);
      vec2 o = g + 0.5 + 0.42 * sin(t * (0.35 + 0.3 * h) + 6.2831 * h) - f;
      float d = dot(o, o);
      if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
    }
  return 1.0 - smoothstep(0.0, 0.16, sqrt(f2) - sqrt(f1));
}
vec3 shade(vec2 uv, vec2 p, float t) {
  float m = min(u_resolution.x, u_resolution.y);
  vec2 s = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / m;
  vec2 q = s * (3.0 + u_intensity * 3.0);
  float d = 0.018 + 0.02 * u_paramA;
  vec3 l = vec3(web(q * (1.0 - d), t), web(q, t), web(q * (1.0 + d), t));
  float depth = smoothstep(1.1, 0.0, length(s));
  vec3 water = palette(0.15 + 0.35 * depth) * (0.35 + 0.65 * depth);
  return water + pow(l, vec3(2.2)) * palette(0.95) * depth * 0.8;
}

`),
  },
  // https://21st.dev/community/shaders/kinetic-ink-warp-6238986a-a385-4809-89a3-0f3af48865f9
  "kinetic-ink-warp": {
    name: "Kinetic Ink Warp",
    credit: "21st.dev · @shehryarali8709",
    colors: ["C9F07A", "91CF17", "8467E4", "FF8B3D", "3092E8"],
    timeScale: 0.86,
    packed: {
      shape: [1.5, 0.55, 0.5, 0.0],
      surface: [2.4, 1.005, 0.0, 1.0],
      finish: [0.0, 0.0, 0.0, 0.042],
      transform: [1.0, 0.0, 0.0, 0.0],
      offset: [0.0, 0.0],
      cursor: [2.0, 0.65, 0.46],
    },
    fragment: packedFragment(`vec3 shade(vec2 uv, vec2 p, float t) {
  float warp = fbm(p * 1.5 + t * 0.15 + u_seed) * u_intensity * 2.0;
  float freq = 3.0 + u_paramA * 20.0;
  float s = 0.5 + 0.5 * sin((p.x * 0.8 + p.y * 0.4 + warp) * freq + t * 0.5);
  return palette(s);
}
`),
  },
  // https://21st.dev/community/shaders/prism-pulse-rings-45cdc214-670d-4fdf-b8c8-302d470fd62a
  "prism-pulse-rings": {
    name: "Prism Pulse Rings",
    credit: "21st.dev · @moonshot",
    colors: ["020617", "1E293B", "64748B", "CBD5E1", "FFFFFF"],
    timeScale: 0.86,
    packed: {
      shape: [1.5, 0.45, 0.5, 0.0],
      surface: [2.4, 1.05, 0.0, 1.0],
      finish: [0.0, 0.0, 0.0, 0.028],
      transform: [1.0, 0.0, 0.0, 1.0],
      offset: [0.0, 0.0],
    },
    fragment:
      packedFragment(`// Prism Pulse Rings: drops fall on a dark glossy liquid; their rings spread, cross and catch a soft overhead light.
float height(vec2 s, float t) {
  float h = 0.0;
  for (int k = 0; k < 3; k++) {
    float i = float(k);
    float period = 4.0 + i;
    float age = mod(t + i * 1.7, period);
    vec2 c = vec2(0.5 * sin(i * 2.4 + floor((t + i * 1.7) / period) * 1.3), 0.25 * cos(i * 1.7 + floor((t + i * 1.7) / period) * 2.1));
    float d = length(s - c);
    float front = age * (0.18 + 0.12 * u_intensity);
    h += sin((d - front) * 60.0) * exp(-pow((d - front) * 10.0, 2.0)) * exp(-age * 0.45) * smoothstep(front + 0.05, front - 0.2, d);
  }
  return h;
}
vec3 shade(vec2 uv, vec2 p, float t) {
  float m = min(u_resolution.x, u_resolution.y);
  vec2 s = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / m;
  float e = 0.002, h = height(s, t);
  vec3 n = normalize(vec3(h - height(s + vec2(e, 0.0), t), h - height(s + vec2(0.0, e), t), e * 8.0));
  vec3 l = normalize(vec3(-0.3, 0.5, 0.8));
  float spec = pow(max(dot(reflect(-l, n), vec3(0.0, 0.0, 1.0)), 0.0), 18.0);
  float sheen = 0.5 + 0.5 * n.y;
  vec3 film = 0.5 + 0.5 * cos(6.2831 * (n.x * 2.0 + vec3(0.0, 0.33, 0.67)));
  float glow = smoothstep(1.2, 0.1, length(s));
  return vec3(0.006) + palette(0.3) * 0.22 * sheen * glow + palette(0.9) * spec * 1.4 + film * spec * u_paramA * 0.6;
}

`),
  },
  // https://21st.dev/community/shaders/prism-bokeh-field-7d7821f1-c411-4011-bbf5-5118d22afa78
  "prism-bokeh-field": {
    name: "Prism Bokeh Field",
    credit: "21st.dev · @moonshot",
    colors: ["60A5FA", "A78BFA", "F472B6", "FBBF24", "34D399"],
    timeScale: 1.525,
    packed: {
      shape: [1.5, 0.5, 0.5, 0.0],
      surface: [2.4, 1.05, 0.0, 1.0],
      finish: [0.0, 0.0, 0.0, 0.028],
      transform: [1.0, 0.0, 0.0, 1.0],
      offset: [0.0, 0.0],
    },
    fragment:
      packedFragment(`// Prism Bokeh Field: out-of-focus lights drift through the dark; each disc has a bright rim with a chromatic fringe.
vec3 shade(vec2 uv, vec2 p, float t) {
  float m = min(u_resolution.x, u_resolution.y);
  vec2 s = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / m;
  vec3 col = vec3(0.0);
  for (int k = 0; k < 18; k++) {
    float i = float(k);
    vec2 h = hash22(vec2(i, u_seed + 7.0));
    vec2 c = vec2((h.x - 0.5) * 2.0 * u_resolution.x / m, h.y - 0.5) + 0.05 * vec2(sin(t * 0.2 + i), cos(t * 0.17 + i * 1.3));
    c.x = mod(c.x + t * 0.015 * (0.5 + h.y) + 1.2, 2.4) - 1.2;
    float r = 0.04 + 0.09 * hash21(vec2(i, 3.0)) * (0.5 + u_intensity);
    float a = 0.25 + 0.5 * hash21(vec2(i, 9.0));
    float sp = 0.004 + 0.008 * u_paramA;
    vec3 d = vec3(length(s - c) / (r * (1.0 + sp / r)), length(s - c) / r, length(s - c) / (r * (1.0 - sp / r)));
    vec3 disc = smoothstep(1.0, 0.96, d) * (0.55 + 0.45 * smoothstep(0.75, 0.97, d));
    col += palette(hash21(vec2(i, 5.0))) * disc * a;
  }
  return vec3(0.006) + col * 0.6;
}

`),
  },
  // https://21st.dev/community/shaders/parallel-waves-4115aa50-09dd-44e5-aae3-1fac57f74317
  "parallel-waves": {
    name: "Parallel Waves",
    credit: "21st.dev · @serafimcloud",
    colors: ["001219", "005F73", "94D2BD", "E9D8A6"],
    timeScale: 1.373,
    packed: {
      shape: [1.1, 0.28, 0.5, 0.0],
      surface: [2.4, 1.221, 0.0, 1.0],
      finish: [0.0, 0.0, 0.0, 0.095],
      transform: [6905.0, 0.0, 0.0, 0.0],
      offset: [0.0, 0.0],
    },
    fragment: packedFragment(`vec3 shade(vec2 uv, vec2 p, float t) {
  float warp = fbm(p * 1.5 + t * 0.15 + u_seed) * u_intensity * 2.0;
  float freq = 3.0 + u_paramA * 20.0;
  float s = 0.5 + 0.5 * sin((p.x * 0.8 + p.y * 0.4 + warp) * freq + t * 0.5);
  return palette(s);
}
`),
  },
  // https://21st.dev/community/shaders/prism-ribbon-flow-904b4e75-2f3a-4226-be15-97bc65f0d50f
  "prism-ribbon-flow": {
    name: "Prism Ribbon Flow",
    credit: "21st.dev · @moonshot",
    colors: ["120A2A", "3B2A8C", "8B7CF6", "E9E4FF"],
    timeScale: 0.86,
    packed: {
      shape: [1.5, 0.5, 0.45, 0.0],
      surface: [2.4, 1.05, 0.0, 1.0],
      finish: [0.0, 0.0, 0.0, 0.028],
      transform: [1.0, 0.0, 0.0, 1.0],
      offset: [0.0, 0.0],
    },
    fragment:
      packedFragment(`// Prism Ribbon Flow: one wide silk ribbon folds and twists through space; its edges catch a spectral sheen.
vec3 shade(vec2 uv, vec2 p, float t) {
  float m = min(u_resolution.x, u_resolution.y);
  vec2 s = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / m;
  vec3 col = vec3(0.006);
  for (int k = 0; k < 2; k++) {                                              // ribbon and its faint echo behind
    float i = float(k);
    float x = s.x;
    float c = 0.18 * sin(x * 1.6 + t * 0.35 + i * 1.2) + 0.06 * sin(x * 3.4 - t * 0.5);
    float tw = x * 1.3 + t * 0.4 + i * 2.0;
    float w = (0.07 + 0.05 * u_intensity) * cos(tw);                        // signed width = twist
    float d = (s.y - c - i * 0.08) / max(abs(w), 0.004);
    float body = smoothstep(1.02, 0.96, abs(d));
    float face = cos(tw);
    float light = 0.25 + 0.75 * pow(abs(face), 0.7) * (face > 0.0 ? 1.0 : 0.55);
    float edge = smoothstep(0.7, 1.0, abs(d));
    vec3 sheen = 0.5 + 0.5 * cos(6.2831 * (d * 0.3 + x * 0.4 + vec3(0.0, 0.33, 0.67)));
    vec3 rc = palette(0.3 + 0.6 * light) * light + sheen * edge * 0.35 * (0.5 + u_paramA);
    col = mix(col, rc * (1.0 - 0.6 * i), body * (1.0 - 0.5 * i));
  }
  return col;
}

`),
  },
  // https://21st.dev/community/shaders/toxic-eclipse-9b0dd16e-234b-487c-aadb-083209306ecb
  "toxic-eclipse": {
    name: "Toxic Eclipse",
    credit: "21st.dev · @yaoztorun",
    colors: ["080D08", "1D3020", "567C36", "C5E878"],
    timeScale: 0.48,
    packed: {
      shape: [1.26, 0.35, 0.28, 0.0],
      surface: [1.824, 1.158, 0.0, 1.0],
      finish: [0.0, 0.0, 0.0, 0.042],
      transform: [4012.0, 0.0, 0.104, 0.0],
      offset: [0.11, -0.19],
      cursor: [2.0, 0.12, 0.249],
    },
    fragment: packedFragment(`vec3 shade(vec2 uv, vec2 p, float t) {
  float warp = 2.0 + u_intensity * 4.0;
  vec2 q = vec2(fbm(p + t * 0.08), fbm(p + vec2(5.2, 1.3) - t * 0.06));
  vec2 r = vec2(fbm(p + warp * q + vec2(1.7, 9.2)),
                fbm(p + warp * q + vec2(8.3, 2.8)));
  return palette(fbm(p + 3.0 * r + u_seed));
}
`),
  },
} satisfies Record<string, Recipe>;
