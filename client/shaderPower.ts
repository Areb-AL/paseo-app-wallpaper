/// <reference lib="dom" />
import type { Shader } from "../shared/shaders";

type Battery = EventTarget & { charging: boolean };
type Pointer = { x: number; y: number };
const previews = new Set<HTMLCanvasElement>();
const change = new EventTarget();

export function shaderLimits(config: Shader, preview: boolean, enlarged: boolean, charging: boolean, idle: boolean) {
  const eco = config.eco || !charging;
  const fps = idle ? (eco ? 2 : 4) : eco ? 10 : preview ? 15 : Number(config.fps);
  // A higher frame rate shares the same total pixel budget per second.
  const pixels = preview && !enlarged ? 128000 : eco ? 288000 : enlarged ? 518400 : (518400 * 15) / Number(config.fps);
  return { fps, pixels };
}

// Single scheduler for every recipe. A preview replaces background animation while visible.
export function scheduleShader(
  canvas: HTMLCanvasElement,
  config: Shader,
  preview: boolean,
  paint: (seconds: number, pointer?: Pointer) => void,
) {
  const idleMs = !config.idleDelay || config.idleDelay === "off" ? Infinity : Number(config.idleDelay) * 1000;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let visible = !preview,
    focused = document.hasFocus(),
    closed = false,
    painted = false;
  let charging = false,
    battery: Battery | undefined;
  let raf = 0,
    timer = 0,
    lastInput = performance.now(),
    previous = 0,
    next = 0,
    seconds = 0;
  let pointer: Pointer | undefined;
  const stop = () => {
    cancelAnimationFrame(raf);
    window.clearTimeout(timer);
    raf = timer = 0;
  };
  const blocked = () => closed || document.hidden || !visible || (!preview && previews.size > 0);
  const limits = () =>
    shaderLimits(
      config,
      preview,
      preview && !!canvas.closest("dialog"),
      charging,
      performance.now() - lastInput >= idleMs,
    );
  const draw = (now: number) => {
    raf = 0;
    if (blocked() || (!focused && painted)) return;
    const { fps } = limits();
    const interval = 1000 / fps;
    if (now >= next - 0.5) {
      if (previous) seconds += (Math.min(600, now - previous) * Number(config.speed)) / 1000;
      previous = now;
      next = next && now - next < interval ? next + interval : now + interval;
      let local: Pointer | undefined;
      if (pointer) {
        const r = canvas.getBoundingClientRect();
        const x = (2 * (pointer.x - r.left)) / r.width - 1,
          y = 1 - (2 * (pointer.y - r.top)) / r.height;
        if (Math.abs(x) <= 1 && Math.abs(y) <= 1) local = { x, y };
      }
      paint(seconds, local);
      painted = true;
    }
    if (!focused || reduced.matches || config.speed === "0") return;
    // Sleep between draws rather than polling every refresh on ProMotion screens.
    const wait = next - performance.now() - 14;
    if (wait > 4)
      timer = window.setTimeout(() => {
        timer = 0;
        raf = requestAnimationFrame(draw);
      }, wait);
    else raf = requestAnimationFrame(draw);
  };
  const sync = () => {
    stop();
    previous = next = 0;
    if (blocked()) return;
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const scale = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(limits().pixels / (width * height)));
    const w = Math.max(1, Math.floor(width * scale)),
      h = Math.max(1, Math.floor(height * scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      painted = false;
    }
    if (focused || !painted) raf = requestAnimationFrame(draw);
  };
  const activity = (event: Event) => {
    if (!focused || blocked()) return;
    const now = performance.now();
    const idle = now - lastInput >= idleMs;
    lastInput = now;
    if (event instanceof PointerEvent) pointer = { x: event.clientX, y: event.clientY };
    if (idle && !reduced.matches && config.speed !== "0") sync();
  };
  const leave = () => {
    pointer = undefined;
  };
  const blur = () => {
    focused = false;
    leave();
    stop();
  };
  const focus = () => {
    focused = true;
    lastInput = performance.now();
    sync();
  };
  const visibility = () => {
    focused = document.hasFocus();
    leave();
    lastInput = performance.now();
    sync();
  };
  const power = () => {
    const plugged = battery?.charging === true;
    if (charging !== plugged) {
      charging = plugged;
      sync();
    }
  };
  const nav = navigator as Navigator & { getBattery?: () => Promise<Battery> };
  if (!config.eco)
    nav
      .getBattery?.()
      .then((b) => {
        if (closed) return;
        battery = b;
        b.addEventListener("chargingchange", power);
        power();
      })
      .catch(() => {
        /* Use the low-power profile if the browser blocks battery status. */
      });
  const resize = new ResizeObserver(sync);
  resize.observe(canvas);
  const observer = preview
    ? new IntersectionObserver(([entry]) => {
        if (closed) return;
        visible = entry.isIntersecting;
        if (visible) previews.add(canvas);
        else previews.delete(canvas);
        change.dispatchEvent(new Event("preview"));
        sync();
      })
    : null;
  observer?.observe(canvas);
  if (!preview) change.addEventListener("preview", sync);
  const events = ["pointermove", "pointerdown", "wheel", "keydown", "touchstart"];
  for (const name of events) window.addEventListener(name, activity, { capture: true, passive: true });
  window.addEventListener("blur", blur);
  window.addEventListener("focus", focus);
  window.addEventListener("pointercancel", leave);
  document.documentElement.addEventListener("pointerleave", leave);
  document.addEventListener("visibilitychange", visibility);
  reduced.addEventListener("change", sync);
  sync();
  return () => {
    closed = true;
    stop();
    resize.disconnect();
    observer?.disconnect();
    change.removeEventListener("preview", sync);
    if (previews.delete(canvas)) change.dispatchEvent(new Event("preview"));
    battery?.removeEventListener("chargingchange", power);
    for (const name of events) window.removeEventListener(name, activity, true);
    window.removeEventListener("blur", blur);
    window.removeEventListener("focus", focus);
    window.removeEventListener("pointercancel", leave);
    document.documentElement.removeEventListener("pointerleave", leave);
    document.removeEventListener("visibilitychange", visibility);
    reduced.removeEventListener("change", sync);
  };
}
