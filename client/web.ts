/**
 * Pose le fond dans l'appli de bureau (et la version web) : l'image en fond de page, puis par-dessus, en CSS,
 * un voile et trois dégradés noirs : à gauche (barre latérale), à droite (panneau de droite), en bas (zone d'écriture).
 * L'image n'est jamais modifiée. Les grands panneaux opaques de Paseo sont rendus transparents pour la laisser voir.
 *
 * Fragile par nature : Paseo n'a pas d'API pour le fond, ce code s'appuie sur la page de l'appli.
 * Sur iPhone et Android il n'y a pas de page : tout est désactivé.
 */
import { wallpaperShader } from "./shader";
import { setLastError } from "./state";
import { Platform } from "react-native";
import type { BackgroundView } from "../shared/background";

interface Rect { top: number; left: number; right: number; bottom: number; width: number; height: number }
interface El {
  tagName: string;
  id: string;
  textContent: string | null;
  children: ArrayLike<El>;
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
  closest(selector: string): El | null;
  matches(selector: string): boolean;
  querySelector(selector: string): El | null;
  getBoundingClientRect(): Rect;
  appendChild(el: El): void;
  readonly childElementCount: number;
  remove(): void;
  style: { setProperty(name: string, value: string): void; removeProperty(name: string): void };
}
declare const document: {
  documentElement: El;
  head: El;
  body: El;
  getElementById(id: string): El | null;
  createElement(tag: "style" | "div"): El;
  createElement(tag: "input"): FileInput;
  createElement(tag: "video"): VideoEl;
  readonly visibilityState: string;
  addEventListener(type: "visibilitychange", listener: () => void): void;
  removeEventListener(type: "visibilitychange", listener: () => void): void;
  querySelector(selector: string): El | null;
  querySelectorAll(selector: string): ArrayLike<El>;
  elementsFromPoint(x: number, y: number): El[];
};
declare const window: {
  innerWidth: number;
  innerHeight: number;
  devicePixelRatio: number;
  screen: { width: number; height: number };
  addEventListener(type: "resize", listener: () => void): void;
  removeEventListener(type: "resize", listener: () => void): void;
};
interface BlobLike { arrayBuffer(): Promise<ArrayBuffer> }
interface FileLike extends BlobLike { name: string; size: number; slice(start: number, end: number): BlobLike }
interface FileInput {
  type: string;
  accept: string;
  files: ArrayLike<FileLike> | null;
  onchange: (() => void) | null;
  addEventListener(type: "cancel", listener: () => void): void;
  click(): void;
}
declare function atob(data: string): string;
declare function btoa(data: string): string;
declare class Blob {
  constructor(parts: Uint8Array[], options: { type: string });
}
interface VideoEl extends El {
  readyState: number;
  load(): void;
  src: string;
  muted: boolean;
  loop: boolean;
  autoplay: boolean;
  playsInline: boolean;
  videoWidth: number;
  videoHeight: number;
  paused: boolean;
  play(): Promise<void>;
  pause(): void;
  addEventListener(type: "loadedmetadata", listener: () => void): void;
}
declare const URL: { createObjectURL(blob: Blob): string; revokeObjectURL(url: string): void };
declare class Image {
  src: string;
  naturalWidth: number;
  naturalHeight: number;
  onload: (() => void) | null;
}
declare function requestAnimationFrame(cb: () => void): number;
declare function cancelAnimationFrame(id: number): void;
declare function setTimeout(cb: () => void, ms: number): number;
declare function clearTimeout(id: number): void;
declare function getComputedStyle(el: El): { backgroundColor: string; borderRadius: string; display: string; visibility: string; opacity: string };
declare const MutationObserver: new (cb: () => void) => {
  observe(target: El, options: { childList: boolean; subtree: boolean }): void;
  disconnect(): void;
};

const STYLE_ID = "app-wallpaper-style";
const GLASS_ID = "app-wallpaper-glass";
const VIDEO_ID = "app-wallpaper-video";
const FOCUS = "data-aw-focus";
const CLEAR = "data-aw-clear";
const SHADE = "data-aw-shade";
const CHAT = '[data-testid="agent-chat-scroll"]';
// Pages de réglages : leurs cartes ont déjà un fond, un voile y ferait un rectangle sombre.
const PAGE = "data-aw-settings-page";
const SETTINGS = '[data-testid="settings-detail-pane"], [data-testid="settings-sidebar"], #aw-settings';
const SIDEBAR_HANDLE = '[data-testid="left-sidebar-resize-handle"]';
const COMPOSER = '[data-testid="message-input-root"]';
// Fenêtres, menus et popovers gardent leur fond : on ne touche qu'à la mise en page.
const FLOATING = '[role="dialog"], [role="menu"], [role="listbox"], [aria-modal="true"]';

/** Taille de l'image affichée, pour dire dans les réglages si elle sera nette. */
let imageSize: { width: number; height: number; fit: "cover" | "contain" | "blur" } | undefined;

export interface Sharpness {
  imageWidth: number;
  imageHeight: number;
  windowWidth: number;
  windowHeight: number;
  pixelRatio: number;
  /** Agrandissement appliqué à l'image : au-dessus de 1, elle est étirée (floue). */
  scale: number;
}

export function sharpness(): Sharpness | undefined {
  if (!isWeb() || !imageSize) return undefined;
  const dpr = window.devicePixelRatio || 1;
  const sx = (window.innerWidth * dpr) / imageSize.width;
  const sy = (window.innerHeight * dpr) / imageSize.height;
  return {
    imageWidth: imageSize.width,
    imageHeight: imageSize.height,
    windowWidth: Math.round(window.innerWidth * dpr),
    windowHeight: Math.round(window.innerHeight * dpr),
    pixelRatio: dpr,
    scale: imageSize.fit === "cover" ? Math.max(sx, sy) : Math.min(sx, sy),
  };
}

/** Encode des octets en base64, par tranches pour ne pas dépasser la taille d'appel de fonction. */
export function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + 0x8000)));
  }
  return btoa(binary);
}

/** Ouvre le sélecteur de fichiers de l'appareil et renvoie l'image choisie (null si annulé). */
export function pickImageFile(): Promise<{ name: string; size: number; read(start: number, end: number): Promise<Uint8Array> } | null> {
  if (!isWeb()) return Promise.resolve(null);
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm,.m4v";
    input.addEventListener("cancel", () => resolve(null));
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      // Lecture par morceaux à la demande : une vidéo de 200 Mo n'est jamais chargée d'un coup.
      resolve({
        name: file.name,
        size: file.size,
        read: (start, end) => file.slice(start, end).arrayBuffer().then((buffer) => new Uint8Array(buffer)),
      });
    };
    input.click();
  });
}

/** Vrai quand la fenêtre est plus haute que large. */
export const isPortraitWindow = () => isWeb() && window.innerHeight > window.innerWidth;

/** Prévient quand la fenêtre passe de paysage à portrait ou l'inverse. Renvoie le nettoyage. */
export function watchOrientation(onChange: (portrait: boolean) => void): () => void {
  if (!isWeb()) return () => {};
  let current = isPortraitWindow();
  let screen = screenPixels();
  const listener = () => {
    const next = isPortraitWindow();
    const size = screenPixels();
    if (next !== current || size.width !== screen.width || size.height !== screen.height) {
      screen = size;
      current = next;
      onChange(next);
    }
  };
  window.addEventListener("resize", listener);
  return () => window.removeEventListener("resize", listener);
}

export const isWeb = () => Platform.OS === "web" && typeof document !== "undefined";

export function screenPixels() {
  const ratio = window.devicePixelRatio || 1;
  const pixels = (value: number) => Math.min(32768, Math.max(1, Math.round(value * ratio)));
  return { width: pixels(window.screen.width || window.innerWidth), height: pixels(window.screen.height || window.innerHeight) };
}

// Décoder chaque réponse avant de demander la suivante.
export function decodeChunk(data: string): Uint8Array {
  const native = (Uint8Array as { fromBase64?: (s: string) => Uint8Array }).fromBase64;
  if (native) return native(data);
  const binary = atob(data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function chunksToObjectUrl(parts: Uint8Array[], mime: string): string {
  return URL.createObjectURL(new Blob(parts, { type: mime }));
}

export const revokeObjectUrl = (url: string) => URL.revokeObjectURL(url);

/** Position de l'image selon le point de cadrage choisi. */
const FOCAL: Record<string, string> = {
  center: "center",
  top: "center top",
  bottom: "center bottom",
  left: "left center",
  right: "right center",
};

/**
 * Calques, du fond vers le contenu (tous fixes, sous l'interface de Paseo) :
 *   html::before  (z -4) fond flouté du mode « bords flous » ;
 *   html::after   (z -3) l'image, avec ses retouches et son mouvement ;
 *   body::after   (z -2) les dégradés et le voile ;
 *   body::before  (z -1) le mode concentration ;
 *   vitres        (z -1) dans un conteneur à part, seulement quand une conversation est affichée.
 * L'image a son propre calque : elle peut bouger (transform, accéléré par la carte graphique)
 * sans redessiner les dégradés.
 */
function css(view: BackgroundView, imageUrl: string, isVideo: boolean): string {
  const shades = `
    linear-gradient(to right, rgb(0 0 0 / var(--aw-left)) 0px, rgb(0 0 0 / calc(var(--aw-left) * 0.78)) calc(var(--aw-side) * 0.6), rgb(0 0 0 / calc(var(--aw-left) * 0.6)) var(--aw-side), rgb(0 0 0 / calc(var(--aw-left) * 0.25)) calc(var(--aw-side) + 140px), rgb(0 0 0 / 0) calc(var(--aw-side) + 320px)),
    linear-gradient(to left, rgb(0 0 0 / var(--aw-right, 0)) 0px, rgb(0 0 0 / calc(var(--aw-right, 0) * 0.78)) calc(var(--aw-rside, 0px) * 0.6), rgb(0 0 0 / calc(var(--aw-right, 0) * 0.6)) var(--aw-rside, 0px), rgb(0 0 0 / calc(var(--aw-right, 0) * 0.25)) calc(var(--aw-rside, 0px) + 140px), rgb(0 0 0 / 0) calc(var(--aw-rside, 0px) + 320px)),
    linear-gradient(to top, rgb(0 0 0 / var(--aw-bottom)) 0px, rgb(0 0 0 / calc(var(--aw-bottom) * 0.8)) var(--aw-composer), rgb(0 0 0 / 0) calc(var(--aw-composer) + 220px)),
    linear-gradient(rgb(0 0 0 / var(--aw-dim)), rgb(0 0 0 / var(--aw-dim)))`;
  const blurEdges = view.fit === "blur";
  const size = view.fit === "cover" ? "cover" : "contain";
  const position = FOCAL[view.focal] ?? "center";
  // Pas de filtre quand les retouches sont neutres : un filtre oblige à redessiner l'image à chaque image.
  const filters = [
    view.brightness !== 1 ? `brightness(${view.brightness})` : "",
    view.saturation !== 1 ? `saturate(${view.saturation})` : "",
    view.imageBlur > 0 ? `blur(${view.imageBlur}px)` : "",
  ].filter(Boolean);
  const filter = filters.length > 0 ? filters.join(" ") : "none";
  // Mouvement lent : zoom et glissement doux, en aller-retour. Durée selon la vitesse choisie.
  const duration = view.motion === "medium" ? 40 : 90;
  const motion = view.motion === "off"
    ? ""
    : `animation: aw-drift ${duration}s ease-in-out infinite alternate; animation-play-state: var(--aw-play, running); will-change: transform; backface-visibility: hidden; transform: translate3d(0, 0, 0);`;
  // Marge pour que les bords ne se voient jamais pendant le mouvement ou avec le flou.
  const bleed = view.motion !== "off" || view.imageBlur > 0 ? "-4%" : "0";
  return `
html { background: #000 !important; }
body, #root { background: transparent !important; }
html::before, html::after, body::after {
  content: "";
  position: fixed;
  pointer-events: none;
}
html::before {
  inset: -60px;
  z-index: -4;
  ${blurEdges && !isVideo ? `background: url("${imageUrl}") center / cover no-repeat; filter: blur(40px) brightness(0.55) saturate(1.1);` : "display: none;"}
}
${isVideo ? `html::after { display: none; }
#${VIDEO_ID} {
  position: fixed;
  top: ${bleed};
  left: ${bleed};
  width: ${bleed === "0" ? "100%" : "108%"};
  height: ${bleed === "0" ? "100%" : "108%"};
  z-index: -3;
  pointer-events: none;
  object-fit: ${size};
  object-position: ${position};
  filter: ${filter};
  ${motion}
}` : `html::after {
  inset: ${bleed};
  z-index: -3;
  background: url("${imageUrl}") ${position} / ${size} no-repeat;
  filter: ${filter};
  ${motion}
}`}
body::after {
  inset: 0;
  z-index: -2;
  background-image: ${shades};
  background-size: 100% 100%;
  background-repeat: no-repeat;
}
/* translate3d/scale3d : calculé par la carte graphique, au sous-pixel près (pas de saccades). */
@keyframes aw-drift {
  0% { transform: translate3d(0, 0, 0) scale3d(1, 1, 1); }
  50% { transform: translate3d(-1.2%, 0.8%, 0) scale3d(1.05, 1.05, 1); }
  100% { transform: translate3d(1.2%, -0.8%, 0) scale3d(1.08, 1.08, 1); }
}
[${CLEAR}]:not(:is(${SETTINGS}), :is(${SETTINGS}) *) { background-color: transparent !important; }
/* Seul le fond de page s'efface. Les cartes et leurs commandes gardent le thème de Paseo. */
[data-testid="settings-detail-pane"],
[data-testid="settings-sidebar"],
[data-testid="settings-detail-pane"] [${PAGE}] {
  background-color: transparent !important;
}
[${SHADE}] { background-color: rgb(0 0 0 / var(--aw-panel)) !important; }
/* Mode concentration : écrans sans conversation. */
body::before {
  content: "";
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  opacity: 0;
  transition: opacity 300ms ease-out;
}
html[${FOCUS}="blur"] body::before {
  opacity: 1;
  background: rgb(0 0 0 / 0.35);
  backdrop-filter: blur(24px) saturate(0.9);
  -webkit-backdrop-filter: blur(24px) saturate(0.9);
}
html[${FOCUS}="dim"] body::before { opacity: 1; background: rgb(0 0 0 / 0.55); }
/* Vitre dépolie derrière chaque colonne de messages. */
#${GLASS_ID} > div {
  position: fixed;
  z-index: -1;
  pointer-events: none;
}
/* Un seul flou progressif et un voile au-dessus. */
#${GLASS_ID} > div > div {
  position: absolute;
  inset: 0;
  -webkit-mask-composite: source-in;
  mask-composite: intersect;
}
#${GLASS_ID} > div > div:nth-child(1) {
  backdrop-filter: blur(18px) saturate(0.9);
  -webkit-backdrop-filter: blur(18px) saturate(0.9);
  -webkit-mask-image: linear-gradient(to right, transparent 6%, #000 32%, #000 68%, transparent 94%), linear-gradient(to bottom, transparent 60px, #000 260px);
  mask-image: linear-gradient(to right, transparent 6%, #000 32%, #000 68%, transparent 94%), linear-gradient(to bottom, transparent 60px, #000 260px);
}
#${GLASS_ID} > div > div:nth-child(2) {
  background: rgb(0 0 0 / var(--aw-glass, 0));
  -webkit-mask-image: linear-gradient(to right, transparent, #000 22%, #000 78%, transparent), linear-gradient(to bottom, transparent, #000 180px);
  mask-image: linear-gradient(to right, transparent, #000 22%, #000 78%, transparent), linear-gradient(to bottom, transparent, #000 180px);
}
@media (prefers-reduced-motion: reduce) {
  html::after, #${VIDEO_ID} { animation: none !important; }
  body::before { transition: none; }
}
`;
}

function opaque(color: string): boolean {
  if (!color || color === "transparent") return false;
  const match = color.match(/rgba?\(([^)]+)\)/);
  if (!match) return true;
  const parts = match[1].split(/[\s,/]+/).filter(Boolean);
  return parts.length < 4 || Number(parts[3]) > 0.05;
}

// Les pages natives ajoutent leurs propres conteneurs de défilement dans le panneau.
// Traverser les couches pleine largeur, sans toucher aux cartes ni à leur contenu.
function clearSettingsPages() {
  const pages = new Set<El>();
  const panes = document.querySelectorAll('[data-testid="settings-detail-pane"]');
  for (let i = 0; i < panes.length; i++) {
    const pane = panes[i];
    const bounds = pane.getBoundingClientRect();
    if (!bounds.width || !bounds.height) continue;
    const visit = (node: El, depth: number) => {
      if (depth > 18) return;
      for (let j = 0; j < node.children.length; j++) {
        const child = node.children[j];
        if (child.matches(FLOATING) || child.id === "aw-settings") continue;
        const r = child.getBoundingClientRect();
        if (!r.width && !r.height) {
          if (getComputedStyle(child).display === "contents") visit(child, depth + 1);
          continue;
        }
        if (r.width < bounds.width * 0.9 || r.height < bounds.height * 0.65) continue;
        const style = getComputedStyle(child);
        if (parseFloat(style.borderRadius) > 0) continue;
        if (opaque(style.backgroundColor) || child.getAttribute(PAGE) !== null) {
          pages.add(child);
          if (child.getAttribute(PAGE) === null) child.setAttribute(PAGE, "");
        }
        visit(child, depth + 1);
      }
    };
    visit(pane, 0);
  }
  const marked = document.querySelectorAll(`[${PAGE}]`);
  for (let i=0;i<marked.length;i++) if (!pages.has(marked[i])) marked[i].removeAttribute(PAGE);
}

/**
 * Parcourt seulement les grands blocs de mise en page :
 * - leur fond opaque est effacé, pour laisser voir l'image ;
 * - un grand panneau vertical qui ne contient pas de conversation (terminal, fichiers…) et n'est pas
 *   la barre latérale reçoit un voile sombre, une seule fois (pas sur ses enfants).
 */
function clearLayout(root: El, side: number, shadePanels: boolean, report?: string[]): { rightSide: number; chats: Rect[] } {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const shaded = new Set<El>();
  let rightSide = 0;
  // Zones des conversations visibles : rien de ce qui les chevauche n'est voilé.
  const chats: Rect[] = [];
  const chatEls = document.querySelectorAll(CHAT);
  for (let i = 0; i < chatEls.length; i++) {
    const c = chatEls[i].getBoundingClientRect();
    if (c.width > 0 && c.height > 0) chats.push(c);
  }
  const overlapsChat = (r: Rect) =>
    chats.some((c) => Math.min(r.right, c.right) - Math.max(r.left, c.left) > 40 && Math.min(r.bottom, c.bottom) - Math.max(r.top, c.top) > 40);
  const walk = (el: El, depth: number, inShade: boolean) => {
    if (depth > 60) return;
    for (let i = 0; i < el.children.length; i++) {
      const child = el.children[i];
      // Les réglages conservent leurs surfaces natives, y compris les cartes du plugin.
      if (child.id === STYLE_ID || child.matches(SETTINGS)) continue;
      const r = child.getBoundingClientRect();
      // Blocs sans boîte (display: contents, écrans en attente) : on regarde dedans sans y toucher.
      if (r.width === 0 && r.height === 0) {
        walk(child, depth + 1, inShade);
        continue;
      }
      if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
      const big = (r.height >= vh * 0.45 && r.width >= 140) || (r.width >= vw * 0.45 && r.height >= 90);
      if (!big || child.closest(FLOATING)) continue;
      const computed = getComputedStyle(child);
      // Écrans d'autres onglets gardés en mémoire mais cachés : on n'y touche pas.
      if (computed.visibility === "hidden" || Number(computed.opacity) === 0) continue;
      let shade = false;
      const panel =
        r.height >= vh * 0.45 &&
        r.left >= side - 4 &&
        // Un panneau annexe, pas toute la zone de contenu.
        r.width < (vw - side) * 0.7 &&
        // Panneau annexe seulement à côté d'une conversation, ou collé au bord droit (fichiers).
        // Sans conversation à l'écran (paramètres, pages de plugins), pas de rectangle voilé.
        (chats.length > 0 || r.right >= vw - 4) &&
        !overlapsChat(r) &&
        !child.matches(SETTINGS) &&
        !child.closest(SETTINGS) &&
        !child.querySelector(SETTINGS);
      if (!inShade && shadePanels && panel) {
        shade = true;
        shaded.add(child);
        // Panneau collé au bord droit : sa largeur cale le dégradé de droite.
        if (r.right >= vw - 4 && r.width < vw * 0.35) rightSide = Math.max(rightSide, Math.round(r.width));
        if (child.getAttribute(SHADE) === null) child.setAttribute(SHADE, "");
      }
      const bg = computed.backgroundColor;
      const clear = !shade && opaque(bg);
      if (clear && child.getAttribute(CLEAR) === null) child.setAttribute(CLEAR, "");
      if (report) {
        const testId = child.getAttribute("data-testid");
        report.push(`${"  ".repeat(depth)}${child.tagName.toLowerCase()}${testId ? `[${testId}]` : ""} ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)} bg=${bg}${clear ? " CLEARED" : ""}${shade ? " SHADED" : ""}`);
      }
      walk(child, depth + 1, inShade || shade);
    }
  };
  clearSettingsPages();
  walk(root, 0, false);
  // Un panneau qui contient désormais une conversation (ou a disparu) perd son voile.
  const marked = document.querySelectorAll(`[${SHADE}]`);
  for (let i = 0; i < marked.length; i++) if (!shaded.has(marked[i])) marked[i].removeAttribute(SHADE);
  return { rightSide, chats };
}

/** Rectangles visibles d'un sélecteur. */
function visibleAll(selector: string): Rect[] {
  const out: Rect[] = [];
  const all = document.querySelectorAll(selector);
  for (let i = 0; i < all.length; i++) {
    const r = all[i].getBoundingClientRect();
    if (r.width > 0 && r.height > 0) out.push(r);
  }
  return out;
}

/**
 * Colonnes des messages : pour chaque conversation visible, la largeur de sa zone d'écriture
 * (qui est celle des messages), de son haut jusqu'au bas de la zone d'écriture.
 */
function messageColumns(chats: Rect[]): Rect[] {
  const composers = visibleAll(COMPOSER);
  return chats.map((c) => {
    const composer = composers.find((k) => k.left + k.width / 2 > c.left && k.left + k.width / 2 < c.right);
    const width = composer ? composer.width + 112 : Math.min(c.width, 940);
    const center = composer ? composer.left + composer.width / 2 : c.left + c.width / 2;
    const left = Math.max(c.left, center - width / 2);
    const right = Math.min(c.right, center + width / 2);
    const bottom = composer ? composer.bottom : c.bottom;
    return { left, right, top: c.top, bottom, width: right - left, height: bottom - c.top };
  });
}

/** Premier élément visible : Paseo garde les écrans des autres onglets montés mais cachés. */
function visible(selector: string): Rect | undefined {
  const all = document.querySelectorAll(selector);
  for (let i = 0; i < all.length; i++) {
    const r = all[i].getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return r;
  }
  return undefined;
}

function measure(): number {
  const vh = window.innerHeight;
  const handle = visible(SIDEBAR_HANDLE);
  const side = handle && handle.height > vh * 0.3 ? Math.max(0, Math.round(handle.left)) : 0;
  const composer = visible(COMPOSER);
  const bottom = composer && composer.height > 0 ? Math.max(0, Math.round(vh - composer.top + 16)) : 0;
  const html = document.documentElement;
  html.style.setProperty("--aw-side", side + "px");
  html.style.setProperty("--aw-composer", bottom + "px");
  return side;
}

export interface BackgroundController {
  /** Vrai si cette copie du plugin est celle qui affiche le fond (une seule par fenêtre). */
  active(): boolean;
  /** Pose le fond ; url est l'URL locale (blob:) du fichier décrit par view.media. */
  apply(view: BackgroundView, url: string): void;
  /** Renvoie la structure des grands blocs (mise au point). */
  probe(): string;
  stop(): void;
}

/**
 * Paseo installe le plugin une fois par serveur connecté (Mac, serveur distant…), et en remet une copie
 * à chaque changement de connexion : plusieurs copies tournent dans la même fenêtre. Une seule affiche
 * le fond ; les autres attendent leur tour dans cette file, partagée par la fenêtre.
 */
interface Owner { wake(): void }
function owners(): Owner[] {
  const g = globalThis as { __appWallpaperOwners?: Owner[] };
  return (g.__appWallpaperOwners ??= []);
}

/** onWake : appelé quand cette copie prend le relais d'une autre (elle doit alors redemander le fond). */
export function createBackground(onWake: () => void = () => {}): BackgroundController {
  if (!isWeb()) return { active: () => false, apply: () => {}, probe: () => "pas de page web (mobile)", stop: () => {} };
  const me: Owner = { wake: onWake };
  owners().push(me);
  const isActive = () => owners()[0] === me;
  let shader: ReturnType<typeof wallpaperShader> | undefined;
  let video: VideoEl | undefined;
  let pendingImage: Image | undefined;
  // Vider vraiment le lecteur : sans src ni load(), il garde ses images décodées en mémoire un moment.
  const removeMedia = () => {
    shader?.stop();
    shader = undefined;
    imageSize = undefined;
    if (pendingImage) {
      pendingImage.onload = null;
      pendingImage.src = "";
      pendingImage = undefined;
    }
    if (!video) return;
    video.pause();
    video.removeAttribute("src");
    video.load();
    video.remove();
    video = undefined;
  };
  // Vidéo en pause quand la fenêtre est cachée ou réduite, pour économiser la batterie.
  const onVisibility = () => {
    const hidden = document.visibilityState === "hidden";
    document.documentElement.style.setProperty("--aw-play", hidden ? "paused" : "running");
    if (!hidden) schedule();
    if (!video) return;
    if (document.visibilityState === "hidden") video.pause();
    else video.play().catch(() => {});
  };
  let style: El | undefined;
  let imageKey = "";
  let styleKey = "";
  let objectUrl = "";
  let shadePanels = true;
  let focusMode: "blur" | "dim" | "off" = "blur";
  let glass = 0;
  // Valeurs des dégradés et voiles, réécrites à chaque analyse : une autre copie du plugin
  // (un autre serveur Paseo, ou une reconnexion) peut les effacer de <html> en s'arrêtant.
  let shadeVars: Array<[string, string]> = [];
  let glassBox: El | undefined;
  let frame = 0;
  let timer = 0;
  let lastPass = 0;
  let observer: { disconnect(): void } | undefined;

  const pass = () => {
    frame = 0;
    timer = 0;
    lastPass = Date.now();
    if (!style || document.visibilityState === "hidden") return;
    const html = document.documentElement;
    for (const [name, value] of shadeVars) html.style.setProperty(name, value);
    const side = measure();
    const root = document.getElementById("root") ?? document.body;
    const { rightSide, chats } = clearLayout(root, side, shadePanels);
    html.style.setProperty("--aw-rside", rightSide + "px");
    // Mode concentration : aucune conversation à l'écran.
    if (focusMode !== "off" && chats.length === 0) html.setAttribute(FOCUS, focusMode);
    else html.removeAttribute(FOCUS);
    placeGlass(glass > 0 ? messageColumns(chats) : []);
  };
  // Vitres : un bloc fixe par colonne de messages, dans un conteneur hors de <body> (non observé).
  const placeGlass = (columns: Rect[]) => {
    if (!glassBox) {
      if (columns.length === 0) return;
      glassBox = document.createElement("div");
      glassBox.setAttribute("id", GLASS_ID);
      document.documentElement.appendChild(glassBox);
    }
    while (glassBox.childElementCount < columns.length) {
      const pane = document.createElement("div");
      for (let layer = 0; layer < 2; layer++) pane.appendChild(document.createElement("div"));
      glassBox.appendChild(pane);
    }
    while (glassBox.childElementCount > columns.length) glassBox.children[glassBox.childElementCount - 1].remove();
    columns.forEach((col, i) => {
      const pane = glassBox!.children[i];
      pane.style.setProperty("left", col.left + "px");
      pane.style.setProperty("top", col.top + "px");
      pane.style.setProperty("width", Math.max(0, col.width) + "px");
      pane.style.setProperty("height", Math.max(0, col.height) + "px");
    });
  };

  // Pendant qu'un agent écrit, la page change sans arrêt : une analyse toutes les 400 ms suffit.
  const schedule = () => {
    if (frame || timer || document.visibilityState === "hidden") return;
    const wait = 400 - (Date.now() - lastPass);
    if (wait <= 0) frame = requestAnimationFrame(pass);
    else timer = setTimeout(() => {
      timer = 0;
      frame = requestAnimationFrame(pass);
    }, wait);
  };

  const teardown = () => {
    observer?.disconnect();
    observer = undefined;
    window.removeEventListener("resize", schedule);
    if (frame) cancelAnimationFrame(frame);
    if (timer) clearTimeout(timer);
    frame = 0;
    timer = 0;
    style?.remove();
    style = undefined;
    glassBox?.remove();
    glassBox = undefined;
    removeMedia();
    document.removeEventListener("visibilitychange", onVisibility);
    imageKey = "";
    styleKey = "";
    imageSize = undefined;
    objectUrl = "";
    shadeVars = [];
    // Une autre copie du plugin affiche encore un fond (plugin installé sur plusieurs serveurs,
    // ou nouvelle copie après une reconnexion) : on ne touche pas à ce qu'elle partage avec nous.
    if (document.querySelector(`#${STYLE_ID}`)) return;
    document.documentElement.removeAttribute(FOCUS);
    for (const attr of [CLEAR, SHADE, PAGE]) {
      const marked = document.querySelectorAll(`[${attr}]`);
      for (let i = 0; i < marked.length; i++) marked[i].removeAttribute(attr);
    }
    const html = document.documentElement;
    for (const name of ["--aw-play", "--aw-side", "--aw-composer", "--aw-left", "--aw-right", "--aw-rside", "--aw-bottom", "--aw-dim", "--aw-panel", "--aw-glass"]) html.style.removeProperty(name);
  };

  return {
    active: isActive,
    apply(view, url) {
      if (!isActive()) return teardown();
      if (!view.enabled || (!view.shader && (!view.media || !url))) return teardown();
      const isVideo = view.media?.kind === "video";
      const html = document.documentElement;
      shadeVars = [
        ["--aw-left", String(view.leftShade)],
        ["--aw-bottom", String(view.bottomShade)],
        ["--aw-right", String(view.rightShade)],
        ["--aw-dim", String(view.dim)],
        ["--aw-panel", String(view.panelShade)],
        ["--aw-glass", String(view.glass)],
      ];
      for (const [name, value] of shadeVars) html.style.setProperty(name, value);
      shadePanels = view.panelShade > 0;
      focusMode = view.focus;
      glass = view.glass;
      // Deux clés : le fichier lui-même et l'apparence (style à reconstruire).
      const fileKey = view.shader ? "shader:" + JSON.stringify(view.shader) : view.media!.key + ":" + (view.portrait ? "p" : "l");
      const lookKey = [fileKey, view.fit, view.motion, view.focal, view.brightness, view.saturation, view.imageBlur].join(":");
      if (!style) {
        style = document.createElement("style");
        style.setAttribute("id", STYLE_ID);
        document.head.appendChild(style);
        const mo = new MutationObserver(schedule);
        mo.observe(document.body, { childList: true, subtree: true });
        observer = mo;
        window.addEventListener("resize", schedule);
        document.addEventListener("visibilitychange", onVisibility);
        onVisibility();
      }
      if (fileKey !== imageKey) {
        // Les URL appartiennent au téléchargeur (index.client.tsx), qui les libère.
        objectUrl = url;
        removeMedia();
        if (view.shader) {
          shader = wallpaperShader(view.shader);
        } else if (isVideo) {
          const source = document.createElement("video");
          source.setAttribute("id", VIDEO_ID);
          source.muted = true;
          source.loop = true;
          source.autoplay = document.visibilityState !== "hidden";
          source.playsInline = true;
          source.addEventListener("loadedmetadata", () => {
            if (source !== video) return;
            imageSize = { width: source.videoWidth, height: source.videoHeight, fit: view.fit };
          });
          video = source;
          document.documentElement.appendChild(source);
          source.src = url;
          if (document.visibilityState !== "hidden") source.play().catch(() => {});
        } else {
          const probe = new Image();
          pendingImage = probe;
          probe.onload = () => {
            imageSize = { width: probe.naturalWidth, height: probe.naturalHeight, fit: view.fit };
            pendingImage = undefined;
            probe.onload = null;
            probe.src = "";
          };
          probe.src = url;
        }
        imageKey = fileKey;
      }
      if (shader && !shader.supported) setLastError("WebGL unavailable / WebGL indisponible");
      if (imageSize) imageSize = { ...imageSize, fit: view.fit };
      if (lookKey !== styleKey) {
        style.textContent = css(view, objectUrl, isVideo || !!view.shader);
        styleKey = lookKey;
      }
      schedule();
    },
    probe() {
      const report: string[] = [`viewport ${window.innerWidth}x${window.innerHeight} dpr=${window.devicePixelRatio} screen=${window.screen.width}x${window.screen.height}`];
      const root = document.getElementById("root") ?? document.body;
      const layout = clearLayout(root, measure(), shadePanels, report);
      report.push(`loaded ${JSON.stringify(sharpness() ?? null)} video=${!!video}`);
      report.push(`chats ${layout.chats.length} focus=${document.documentElement.getAttribute(FOCUS)} glass=${JSON.stringify(messageColumns(layout.chats))}`);
      const handle = visible(SIDEBAR_HANDLE);
      const composer = visible(COMPOSER);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const points: Array<[string, number, number]> = [
        ["barre latérale", 120, vh * 0.5],
        ["chat", (handle?.right ?? 0) + (vw - (handle?.right ?? 0)) * 0.35, vh * 0.4],
        ["sous la zone d'écriture", (handle?.right ?? 0) + 40, vh - 20],
        ["zone d'écriture", composer ? composer.left + composer.width / 2 : vw / 2, composer ? composer.top + composer.height / 2 : vh - 80],
        ["bord droit", vw - 30, vh * 0.5],
        ["bord droit bas", vw - 30, vh - 20],
        ["bas milieu", vw * 0.5, vh - 8],
      ];
      for (const [name, x, y] of points) {
        report.push(`POINT ${name} (${Math.round(x)},${Math.round(y)})`);
        for (const el of document.elementsFromPoint(x, y)) {
          const bg = getComputedStyle(el).backgroundColor;
          if (!opaque(bg)) continue;
          const testId = el.getAttribute("data-testid");
          const r = el.getBoundingClientRect();
          report.push(`   opaque ${el.tagName.toLowerCase()}${testId ? `[${testId}]` : ""} ${Math.round(r.width)}x${Math.round(r.height)} bg=${bg}`);
        }
      }
      report.push(`sidebar-handle ${handle ? JSON.stringify(handle) : "absent"}`);
      report.push(`composer ${composer ? JSON.stringify(composer) : "absent"}`);
      return report.join("\n");
    },
    stop() {
      const list = owners();
      const wasActive = list[0] === me;
      const index = list.indexOf(me);
      if (index >= 0) list.splice(index, 1);
      teardown();
      // La copie suivante prend le relais et affiche le fond à son tour.
      if (wasActive && list.length > 0) list[0].wake();
    },
  };
}
