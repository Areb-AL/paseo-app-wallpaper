import { ShaderGallery } from "./ShaderGallery";
import { selectedRecipe } from "./importPrompt";
import { PromptImport } from "./PromptImport";
import type { Imported } from "../shared/imports";
import {
  SettingsAction,
  SettingsCard,
  SettingsRow,
  SettingsSection,
  SettingsSelect,
  SettingsSwitch,
} from "@getpaseo/plugin/client/ui";
import { useEffect, useRef, useState } from "react";
import { defaults, names, type Shader } from "../shared/shaders";
import { mountShader } from "./shader";

const formats = { "16:9": 16 / 9, "16:10": 16 / 10, "21:9": 21 / 9, "32:9": 32 / 9 };
type Format = "auto" | keyof typeof formats;

function Preview({ config, fr }: { config: Shader; fr: boolean }) {
  const box = useRef<HTMLSpanElement>(null);
  const expanded = useRef<HTMLDivElement>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const [failed, setFailed] = useState(false);
  const [format, setFormat] = useState<Format>("auto");
  const viewport = () => window.innerWidth / Math.max(window.innerHeight, 1);
  const [auto, setAuto] = useState(viewport);
  const ratio = format === "auto" ? auto : formats[format];
  const enlarge = fr ? "Agrandir" : "Enlarge";
  useEffect(() => {
    const resize = () => setAuto(viewport());
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  useEffect(() => {
    const target = modal.current?.open ? expanded.current : box.current;
    if (!target) return;
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:100%;height:100%;border-radius:10px";
    target.appendChild(canvas);
    const stop = mountShader(canvas, config, true);
    setFailed(!stop);
    return () => {
      stop?.();
      canvas.remove();
    };
  }, [config]);
  const open = () => {
    if (!modal.current || !box.current?.firstChild || !expanded.current) return;
    modal.current.showModal();
    expanded.current.appendChild(box.current.firstChild);
  };
  return (
    <>
      <SettingsSelect
        label={fr ? "Format de l’aperçu" : "Preview ratio"}
        hint={fr ? "Le fond appliqué suit la fenêtre de Paseo." : "The wallpaper follows the Paseo window."}
        options={[
          { label: fr ? "Automatique" : "Automatic", value: "auto" },
          ...Object.keys(formats).map((value) => ({ value, label: value })),
        ]}
        value={format}
        onValueChange={(v) => setFormat(v as Format)}
      />
      <div
        style={{
          background: "#101018",
          padding: 14,
          display: "grid",
          justifyItems: "center",
          gridTemplateColumns: "minmax(0,1fr)",
        }}
      >
        <button
          type="button"
          aria-label={enlarge + " · " + selectedRecipe(config).name}
          onClick={open}
          style={{
            width: "100%",
            maxWidth: Math.min(690, 280 * ratio),
            border: "none",
            borderRadius: 10,
            background: "transparent",
            padding: 0,
            cursor: "zoom-in",
          }}
        >
          <span ref={box} style={{ display: "block", width: "100%", aspectRatio: String(ratio) }} />
          <span style={{ color: "#dfd7f0", display: "block", fontSize: 13, paddingTop: 10 }}>
            ⤢  {enlarge} · {format === "auto" ? window.innerWidth + " × " + window.innerHeight : format}
          </span>
        </button>
      </div>
      <dialog
        ref={modal}
        aria-label={selectedRecipe(config).name}
        style={{
          padding: 12,
          border: "1px solid #494556",
          borderRadius: 16,
          background: "#14121d",
          color: "white",
          margin: "auto",
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) modal.current?.close();
        }}
        onClose={() => {
          if (expanded.current?.firstChild) box.current?.appendChild(expanded.current.firstChild);
        }}
      >
        <div ref={expanded} style={{ width: "min(88vw, " + ratio * 76 + "vh)", aspectRatio: String(ratio) }} />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 10 }}>
          {selectedRecipe(config).name}
          <button
            type="button"
            style={{
              padding: "8px 14px",
              borderRadius: 8,
              border: 0,
              cursor: "pointer",
              background: "#d7baff",
              color: "#21182f",
            }}
            onClick={() => modal.current?.close()}
          >
            {fr ? "Fermer" : "Close"}
          </button>
        </div>
      </dialog>
      {failed && <SettingsRow label="WebGL" error="WebGL unavailable / WebGL indisponible" />}
    </>
  );
}

type Props = {
  fr: boolean;
  active?: Shader | null;
  previous?: Shader;
  saveImports: (items: Imported[]) => Promise<boolean>;
  apply: (shader: Shader | null) => Promise<void>;
};
export function ShaderPicker({ fr, active, previous, apply, saveImports }: Props) {
  const [draft, setDraft] = useState<Shader>(() => active ?? previous ?? defaults);
  const [open, setOpen] = useState(true);
  const update = (patch: Partial<Shader>) => setDraft((prev) => ({ ...prev, ...patch }));
  const options = (items: Record<string, string>) => Object.entries(items).map(([value, label]) => ({ value, label }));
  const recipe = selectedRecipe(draft);
  const favorite = draft.favorites.includes(draft.preset);
  const rotation = draft.rotation !== "off";
  return (
    <SettingsSection title={fr ? "Fonds animés" : "Animated backgrounds"}>
      <SettingsCard>
        <SettingsSwitch
          label={fr ? "Explorer les shaders" : "Browse shaders"}
          hint={
            active
              ? active.rotation === "off"
                ? selectedRecipe(active).name
                : fr
                  ? "Rotation active"
                  : "Rotation on"
              : fr
                ? "Image ou vidéo active"
                : "Image or video active"
          }
          value={open}
          onValueChange={setOpen}
        />
        {open && (
          <>
            <PromptImport
              fr={fr}
              items={draft.imports ?? []}
              save={async (imports) => {
                if (!(await saveImports(imports))) return false;
                update({ imports });
                return true;
              }}
              choose={(preset) => update({ preset, palette: "original", zoom: 1, speed: "1", rotation: "off" })}
            />
            <ShaderGallery
              imports={draft.imports ?? []}
              fr={fr}
              selected={draft.preset}
              favorites={draft.favorites}
              select={(preset) => update({ preset, palette: "original" })}
            />
            <SettingsSelect
              label={fr ? "Aperçu" : "Preview"}
              hint={
                (recipe.credit ?? "App Wallpaper") +
                (recipe.packed?.cursor && recipe.packed.cursorEnabled !== false
                  ? fr
                    ? " · Réagit au pointeur"
                    : " · Reacts to pointer"
                  : "")
              }
              options={options({ ...names, ...Object.fromEntries((draft.imports ?? []).map((x) => [x.id, x.name])) })}
              value={draft.preset}
              onValueChange={(v) => update({ preset: v as Shader["preset"] })}
            />
            <Preview config={draft} fr={fr} />
            <SettingsSelect
              label="Zoom"
              value={String(draft.zoom ?? 1)}
              options={[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((z) => ({
                label: Math.round(z * 100) + " %",
                value: String(z),
              }))}
              onValueChange={(v) => update({ zoom: Number(v) })}
            />
            <SettingsSwitch
              label={fr ? "Ajouter aux favoris" : "Include in favorites"}
              value={favorite}
              onValueChange={(yes) =>
                update({
                  favorites: yes
                    ? [...draft.favorites, draft.preset]
                    : draft.favorites.filter((id) => id !== draft.preset),
                })
              }
            />
            <SettingsSelect
              label="Palette"
              value={draft.palette}
              options={options({
                original: fr ? "D’origine" : "Original",
                violet: "Violet",
                ocean: fr ? "Océan" : "Ocean",
                sunset: fr ? "Crépuscule" : "Sunset",
                mint: fr ? "Menthe" : "Mint",
              })}
              onValueChange={(v) => update({ palette: v as Shader["palette"] })}
            />
            <SettingsSelect
              label={fr ? "Vitesse" : "Speed"}
              value={draft.speed}
              options={options({ "0": "Pause", "0.5": "0.5×", "1": "1×", "1.5": "1.5×", "2": "2×" }).sort(
                (a, b) => +a.value - +b.value,
              )}
              onValueChange={(v) => update({ speed: v as Shader["speed"] })}
            />
            <SettingsSwitch
              label={fr ? "Économie d’énergie" : "Energy saver"}
              hint={
                fr
                  ? "10 FPS · Automatique sur batterie. Hors focus, il se met en pause."
                  : "10 FPS · Automatic on battery. Pauses when unfocused."
              }
              value={draft.eco}
              onValueChange={(eco) => update({ eco })}
            />
            {!draft.eco && (
              <SettingsSelect
                label={fr ? "Limite sur secteur" : "Frame rate on AC power"}
                hint={
                  fr
                    ? "15 FPS recommandés. À 30 ou 60 FPS, la résolution diminue pour limiter la charge GPU."
                    : "15 FPS recommended. Higher rates reduce resolution to limit GPU load."
                }
                value={draft.fps}
                options={options({ "15": "15 FPS", "30": "30 FPS", "60": "60 FPS" })}
                onValueChange={(v) => update({ fps: v as Shader["fps"] })}
              />
            )}
            <SettingsSelect
              label={fr ? "Ralentir après" : "Slow down after"}
              hint={
                fr
                  ? "Après ce délai sans activité, le fond passe à 4 FPS (2 en économie d’énergie). Jamais conserve la cadence active."
                  : "When idle, the wallpaper drops to 4 FPS (2 in energy saver). Never keeps the active frame rate."
              }
              value={draft.idleDelay ?? defaults.idleDelay!}
              options={options({
                "10": "10 s",
                "30": "30 s",
                "60": "1 min",
                "120": "2 min",
                "300": "5 min",
                off: fr ? "Jamais" : "Never",
              })}
              onValueChange={(v) => update({ idleDelay: v as Shader["idleDelay"] })}
            />
            <SettingsSelect
              label="Rotation"
              value={draft.rotation}
              options={options({
                off: fr ? "Désactivée" : "Off",
                "1": "1 min",
                "5": "5 min",
                "15": "15 min",
                "60": "1 h",
                "1440": "24 h",
              })}
              hint={
                fr
                  ? "La rotation suit l’horloge et utilise les favoris, ou tous les shaders si aucun favori."
                  : "Rotation follows the clock and uses favorites, or all shaders if none are selected."
              }
              onValueChange={(v) => update({ rotation: v as Shader["rotation"] })}
            />
            {rotation && draft.favorites.length === 1 ? (
              <SettingsRow
                label={
                  fr
                    ? "Ajoute un deuxième favori ou retire le premier."
                    : "Add a second favorite or remove the first one."
                }
              />
            ) : (
              <SettingsAction
                label={rotation ? "Rotation" : recipe.name}
                actionLabel={fr ? "Appliquer" : "Apply"}
                onPress={async () => {
                  await apply(draft);
                  setOpen(false);
                }}
              />
            )}
          </>
        )}
        {active && (
          <SettingsAction
            label={fr ? "Image ou vidéo précédente" : "Previous image or video"}
            actionLabel={fr ? "Rétablir" : "Restore"}
            onPress={() => apply(null)}
          />
        )}
      </SettingsCard>
    </SettingsSection>
  );
}
