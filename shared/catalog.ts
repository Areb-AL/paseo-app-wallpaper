import { community } from "./community";
import { FRAG, SMOKE } from "./packed";

type Vec4 = [number, number, number, number];
export type Recipe = {
  name: string;
  fragment: string;
  colors: string[];
  credit?: string;
  timeScale?: number;
  // Optional 21st.dev packed WebGL1 uniforms. Other shaders use u_scene.w for zoom.
  packed?: {
    shape: Vec4;
    surface: Vec4;
    finish: Vec4;
    transform: Vec4;
    offset?: [number, number];
    cursor?: [number, number, number];
    cursorEnabled?: boolean;
    roundedColors?: boolean;
  };
};

const field = `
precision highp float;
uniform vec4 u_scene;
uniform vec3 u_colors[4];
void main() {
  vec2 p = (gl_FragCoord.xy - 0.5*u_scene.xy) / (u_scene.y * u_scene.w);
  float t = u_scene.z * 0.42;
  vec3 c = mix(u_colors[0],u_colors[1],0.5+p.y);
#ifdef AURORA
  for (int i=0; i<3; i++){
    float f = float(i);
    float h = p.y + 0.23 - f*0.16 + 0.14*sin(3.0*p.x+t+f) + 0.07*cos(6.0*p.x-t);
    float shimmer = 0.8 + 0.2*sin(31.0*p.x+3.0*cos(p.x*7.0+t)+t);
    c += mix(u_colors[2],u_colors[3],0.45+0.4*sin(f+p.x*4.0+t))
      * shimmer * exp(-abs(h)*10.0) * smoothstep(-0.06,0.015,h);
  }
#else
  p -= vec2(0.19*sin(t),0.08*cos(1.7*t));
  float a = atan(p.y,p.x);
  float d = length(p) - 0.265 - 0.015*sin(3.0*a+t);
  float flare = 0.5 + 0.5*cos(a*2.0-t*2.0);
  c += u_colors[2]*exp(-abs(d)*6.0)*(0.4+flare);
  c += u_colors[3]*exp(-abs(d)*60.0)*(0.25+flare);
  c = mix(u_colors[0],c,smoothstep(-0.09,0.0,d));
#endif
  gl_FragColor = vec4(c,1.0);
}`;

// Add a recipe here. Keep existing keys stable for saved settings and rotation.
export const catalog = {
  violet: {
    name: "Violet Swirl",
    fragment: FRAG,
    credit: "21st.dev · @serafimcloud",
    colors: ["02010A", "04052E", "3D2C8D", "916BBF"],
    packed: {
      shape: [1.26, 0.28, 0.5, 0],
      surface: [2.4, 1.113, 0, 1],
      finish: [0, 0, 0, 0.049],
      transform: [1581, 0, 0, 0],
    },
  },
  aurora: { name: "Aurora", fragment: "#define AURORA\n" + field, colors: ["010810", "06283c", "137973", "97ffd2"] },
  eclipse: { name: "Eclipse", fragment: field, colors: ["0c0316", "380e41", "b83258", "ffc588"] },
  smoke: {
    name: "Smoke",
    fragment: SMOKE,
    credit: "21st.dev",
    timeScale: -1.03,
    colors: ["03120E", "0E7C5A", "7CE577", "F4FFC7"],
    packed: {
      shape: [1.74, 0.83, 0.29, 0.05],
      surface: [1.92, 1.18, -0.04, 1.04],
      finish: [3.75, 0.38, 0.005, 0.02],
      transform: [9539, 1.75, 0.12, 1],
      offset: [0.11, 0.08],
      cursor: [1, 0.36, 0.68],
      roundedColors: true,
    },
  },
  silk: {
    name: "Silk",
    fragment: FRAG,
    credit: "21st.dev",
    timeScale: 0.33,
    colors: ["140B2E", "3C02A4", "6D4AFF", "3C02A4", "140B2E"],
    packed: {
      shape: [1.2, 0.4, 0.5, 0],
      surface: [2.4, 1, 0, 1],
      finish: [0, 0.35, 0, 0.03],
      transform: [7, 0, 0.02, 1],
      cursor: [2, 0.65, 0.46],
      cursorEnabled: false,
      roundedColors: true,
    },
  },
  ...community,
} satisfies Record<string, Recipe>;

export type Preset = keyof typeof catalog;
export const ids = Object.keys(catalog) as [Preset, ...Preset[]];
export const names = Object.fromEntries(ids.map((id) => [id, catalog[id].name])) as Record<Preset, string>;
export function recipeFor(id: Preset): Recipe {
  return catalog[id];
}
