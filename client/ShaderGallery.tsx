import { thumbnailFor } from "./PromptImport";
import type { Imported } from "../shared/imports";
import { useState } from "react";
import { ids, names, type Preset } from "../shared/catalog";
import { shaderThumbs } from "./shaderThumbs";

const families = {
  blue: ["Bleu", "Blue", "#55bfff"],
  green: ["Vert", "Green", "#56d998"],
  violet: ["Violet", "Purple", "#b590ff"],
  warm: ["Tons chauds", "Warm", "#ff9476"],
  neutral: ["Neutres", "Neutral", "#bfc1c8"],
  multi: ["Multicolore", "Multicolor", "linear-gradient(120deg,#ffad47,#fa61bd,#3ce1ff)"],
};
const family: Partial<Record<Preset, keyof typeof families>> = {
  violet: "violet",
  aurora: "blue",
  eclipse: "warm",
  smoke: "violet",
  silk: "violet",
  "prism-aurora-veil": "green",
  "warmth-ripple": "warm",
  "prism-fluted-orb": "warm",
  "prism-liquid-chrome": "neutral",
  "electric-aura": "blue",
  "prism-sliced-light": "multi",
  "ocean-swirl": "blue",
  "prism-grain-mesh": "multi",
  "molten-cells": "warm",
  "prism-dot-matrix": "green",
  "prism-folded-paper": "neutral",
  "crimson-veil": "warm",
  "prism-light-pillars": "multi",
  "prism-caustic-pool": "blue",
  "kinetic-ink-warp": "multi",
  "prism-pulse-rings": "neutral",
  "prism-bokeh-field": "multi",
  "parallel-waves": "blue",
  "prism-ribbon-flow": "violet",
  "toxic-eclipse": "green",
};
const css = `
.aw-shaders{padding:14px;font:13px/1.35 system-ui;color:inherit;min-width:0}
.aw-shaders button{font:inherit;color:inherit;cursor:pointer;border:none}
.aw-shaders button:focus-visible{outline:2px solid #c9a6ff;outline-offset:2px}
.aw-filters{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}
.aw-filters button{display:flex;gap:6px;align-items:center;padding:6px 10px;border-radius:20px;background:color-mix(in srgb,currentColor 7%,transparent)}
.aw-filters i{width:10px;height:10px;border-radius:50%}
.aw-filters button[aria-pressed=true]{color:#221339;background:#d7baff}
.aw-samples{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(150px,100%),1fr));gap:10px;overflow:auto;max-height:min(42vh,390px);padding:4px}
.aw-samples button{padding:0;position:relative;background:#181721;color:#f8f6ff;overflow:hidden;border-radius:11px;text-align:left;box-shadow:0 0 0 1px #8883}
.aw-samples img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover}
.aw-samples span{display:block;padding:8px 10px;font-weight:550;overflow-wrap:anywhere}
.aw-samples button:hover{box-shadow:0 0 0 2px #af91dc}
.aw-samples button[aria-pressed=true]{box-shadow:0 0 0 2px #cea4ff;background:#d7baff;color:#281441}
.aw-samples b{position:absolute;top:6px;right:6px;padding:3px 6px;border-radius:9px;background:#151123de;color:white}
`;
export function ShaderGallery({
  fr,
  selected,
  imports,
  favorites,
  select,
}: {
  fr: boolean;
  selected: string;
  imports: Imported[];
  favorites: string[];
  select: (id: string) => void;
}) {
  const [filter, setFilter] = useState("all");
  const byId = new Map(imports.map((item) => [item.id, item]));
  const all = [...byId.keys(), ...ids];
  const visible = all.filter(
    (id) =>
      filter === "all" ||
      (filter === "favorites"
        ? favorites.includes(id)
        : filter === "local"
          ? byId.has(id)
          : family[id as Preset] === filter),
  );
  const filters = [
    ["all", (fr ? "Tous" : "All") + " · " + all.length],
    ...(imports.length ? [["local", (fr ? "Mes imports" : "Imported") + " · " + imports.length]] : []),
    ["favorites", (fr ? "♥ Favoris" : "♥ Favorites") + " · " + favorites.length],
    ...Object.entries(families).map(([id, [label, en, color]]) => [id, fr ? label : en, color]),
  ];
  return (
    <section className="aw-shaders" aria-label={fr ? "Galerie des shaders" : "Shader gallery"}>
      <style>{css}</style>
      <div className="aw-filters">
        {filters.map(([id, label, color]) => (
          <button type="button" key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>
            {color && <i style={{ background: color }} />}
            {label}
          </button>
        ))}
      </div>
      <div className="aw-samples" key={filter}>
        {visible.map((id) => (
          <button type="button" key={id} aria-pressed={selected === id} onClick={() => select(id)}>
            {byId.has(id) && !thumbnailFor(id) ? (
              <div
                style={{
                  aspectRatio: "16/9",
                  background:
                    "linear-gradient(120deg," +
                    byId
                      .get(id)!
                      .colors.map((c) => "#" + c)
                      .join(",") +
                    ")",
                }}
              />
            ) : (
              <img alt="" loading="lazy" decoding="async" src={shaderThumbs[id] ?? thumbnailFor(id)} />
            )}
            <span>{byId.get(id)?.name ?? names[id as Preset]}</span>
            {(selected === id || favorites.includes(id)) && (
              <b aria-hidden="true">
                {favorites.includes(id) ? "♥ " : ""}
                {selected === id ? "✓" : ""}
              </b>
            )}
          </button>
        ))}
      </div>
      {!visible.length && (
        <div>
          {fr
            ? "Sélectionne un shader puis active « Ajouter aux favoris »."
            : "Select a shader and enable Include in favorites."}
        </div>
      )}
    </section>
  );
}
