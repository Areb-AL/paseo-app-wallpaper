import { useState, useEffect, useRef } from "react";
import { defaults } from "../shared/shaders";
import { mountShader } from "./shader";
import type { Imported } from "../shared/imports";
import { parsePrompt } from "./importPrompt";

// Single-frame preview. Never start a second animation in the importer.
function Sample({ item }: { item: Imported }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    return mountShader(canvas, { ...defaults, preset: item.id, imports: [item], speed: "0" }, true, () => {
      try {
        localThumbs.set(item.id, canvas.toDataURL("image/webp", 0.76));
      } catch {}
    });
  }, [item.id]);
  return (
    <canvas
      ref={ref}
      style={{
        width: "100%",
        maxWidth: 360,
        aspectRatio: "16/9",
        display: "block",
        borderRadius: 10,
        marginBottom: 10,
      }}
    />
  );
}
const localThumbs = new Map<string, string>();
export function thumbnailFor(id: string) {
  try {
    return localStorage.getItem("aw-thumb:" + id) ?? undefined;
  } catch {
    return undefined;
  }
}
function signature({ id, name, ...params }: Imported) {
  return JSON.stringify(params);
}
export function PromptImport({
  fr,
  items,
  choose,
  save,
}: {
  fr: boolean;
  items: Imported[];
  choose: (id: string) => void;
  save: (items: Imported[]) => Promise<boolean>;
}) {
  const [candidate, setCandidate] = useState<Imported>();
  useEffect(
    () => () => {
      if (candidate) localThumbs.delete(candidate.id);
    },
    [candidate?.id],
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  function read(text: string) {
    setError("");
    setCandidate(undefined);
    if (!text.trim()) return;
    try {
      const item = parsePrompt(text);
      const existing = items.find((i) => signature(i) === signature(item));
      if (existing) {
        choose(existing.id);
        setError(fr ? "Déjà importé. Aperçu sélectionné." : "Already imported. Preview selected.");
        return;
      }
      if (items.length >= 50) {
        setError(fr ? "Limite de 50 imports atteinte." : "50 imports maximum.");
        return;
      }
      setCandidate(item);
    } catch (e) {
      setError(
        e instanceof Error && e.message === "effect"
          ? fr
            ? "Cet effet GLSL n’est pas encore pris en charge."
            : "This GLSL effect is not supported yet."
          : fr
            ? "Colle le texte complet de « Copy prompt », avec les paramètres et le shader WebGL."
            : "Paste the full Copy prompt text including the uniforms and WebGL shader.",
      );
    }
  }
  return (
    <div className="aw-import">
      <style>{`
 .aw-import{padding:12px 14px 0;font:13px/1.5 system-ui;color:inherit}
 .aw-import button,.aw-import a{display:inline-block;font:inherit;color:inherit;background:color-mix(in srgb,currentColor 9%,transparent);border:none;text-decoration:none;padding:7px 12px;border-radius:9px;cursor:pointer;margin:0 6px 6px 0}
 .aw-import button:first-of-type{background:#d7baff;color:#281441;font-weight:600}
 .aw-import textarea,.aw-import input{box-sizing:border-box;display:block;width:100%;margin:7px 0;padding:10px;border-radius:8px;background:#15141f;color:#faf8ff;border:1px solid #676175;font:inherit}
 .aw-import button:disabled{opacity:.55}
 `}</style>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          setOpen(!open);
          read("");
        }}
      >
        {open ? (fr ? "Annuler" : "Cancel") : fr ? "+ Importer un shader" : "+ Import shader"}
      </button>
      <a href="https://21st.dev/community/shaders" target="_blank" rel="noopener noreferrer">
        {fr ? "Explorer 21st.dev ↗" : "Browse 21st.dev ↗"}
      </a>
      {open && (
        <div>
          <label>
            {fr
              ? "Sur 21st.dev, clique sur « Copy prompt », puis colle le texte ici."
              : "On 21st.dev, click Copy prompt, then paste the text here."}
            <textarea
              disabled={busy}
              rows={3}
              maxLength={64000}
              placeholder={fr ? "Coller le prompt 21st.dev" : "Paste 21st.dev prompt"}
              spellCheck={false}
              onChange={(e) => read(e.currentTarget.value)}
            />
          </label>
          {error && <div role="alert">{error}</div>}
          {candidate && (
            <>
              <label>
                {fr ? "Nom du shader" : "Shader name"}
                <input
                  disabled={busy}
                  maxLength={80}
                  value={candidate.name}
                  onChange={(e) => setCandidate({ ...candidate, name: e.target.value })}
                />
              </label>
              <Sample item={candidate} />
              <button
                type="button"
                disabled={busy || !candidate.name.trim()}
                onClick={async () => {
                  setBusy(true);
                  try {
                    if (!(await save([{ ...candidate, name: candidate.name.trim() }, ...items]))) throw Error();
                    const thumb = localThumbs.get(candidate.id);
                    if (thumb)
                      try {
                        localStorage.setItem("aw-thumb:" + candidate.id, thumb);
                      } catch {}
                    choose(candidate.id);
                    setOpen(false);
                    read("");
                  } catch {
                    setError(fr ? "Enregistrement impossible. Réessaie." : "Unable to save. Try again.");
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {fr ? "Ajouter à ma galerie" : "Add to my gallery"}
              </button>
              {fr
                ? "Le fond actuel reste actif jusqu’à « Appliquer »."
                : "The wallpaper stays unchanged until you click Apply."}
            </>
          )}
        </div>
      )}
    </div>
  );
}
