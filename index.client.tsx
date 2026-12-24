import type { PluginClientContext, PluginSidebarItemProps } from "@getpaseo/plugin/client";
import { SidebarRow } from "@getpaseo/plugin/client/ui";
import { BackgroundSettings } from "./client/settings";
import { setAppLocale, setLastError, setRefresher } from "./client/state";
import { decodeChunk, screenPixels, chunksToObjectUrl, createBackground, isPortraitWindow, isWeb, revokeObjectUrl, watchOrientation } from "./client/web";
import { getBackground, mediaChunk, probeLayout, type BackgroundView } from "./shared/background";

// Mise au point : envoie la structure de l'écran dans les logs du plugin (paseo plugin logs app-wallpaper).
const PROBE = false;

export default function contribute(client: PluginClientContext) {
  // Quand une autre copie du plugin s'arrête, celle-ci reprend le fond : on le redemande.
  const background = createBackground(() => refresh());
  try {
    setAppLocale(client.i18n?.locale ?? "en");
  } catch {
    setAppLocale("en");
  }
  let alive = true;
  let revision = 0;
  let cached: { key: string; url: string } | undefined;
  let loading: { key: string; promise: Promise<string | undefined> } | undefined;

  const release = () => {
    loading = undefined;
    if (cached) revokeObjectUrl(cached.url);
    cached = undefined;
  };

  function download(media: NonNullable<BackgroundView["media"]>) {
    if (cached?.key === media.key) {
      loading = undefined;
      return Promise.resolve(cached.url);
    }
    if (loading?.key === media.key) return loading.promise;

    const job = { key: media.key, promise: Promise.resolve<string | undefined>(undefined) };
    loading = job;
    job.promise = (async () => {
      const parts: Uint8Array[] = [];
      for (let index = 0; index < media.chunks; index++) {
        const { data } = await client.rpc(mediaChunk, { key: media.key, index });
        if (loading !== job) return;
        parts.push(decodeChunk(data));
      }
      const url = chunksToObjectUrl(parts, media.mime);
      if (cached) revokeObjectUrl(cached.url);
      cached = { key: media.key, url };
      return url;
    })().finally(() => {
      if (loading === job) loading = undefined;
    });
    return job.promise;
  }
  let rotationTimer: ReturnType<typeof setTimeout> | undefined;

  const refresh = () => {
    if (!alive || !background.active()) return;
    const request = ++revision;
    client
      .rpc(getBackground, { portrait: isPortraitWindow(), screen: screenPixels() })
      .then((view) => {
        if (!alive || request !== revision) return;
        setLastError(view.error);
        // Rotation : on redemande l'image au moment du prochain changement.
        if (rotationTimer) clearTimeout(rotationTimer);
        rotationTimer = undefined;
        if (view.nextChangeAt) rotationTimer = setTimeout(refresh, Math.max(1000, view.nextChangeAt - Date.now() + 500));
        if (view.error) console.warn("[app-wallpaper]", view.error);
        // Une autre copie (autre serveur) affiche déjà le fond : rien à télécharger ici.
        if (view.shader || !view.enabled || !view.media || !background.active()) {
          // Rien à afficher : on libère aussi le fichier gardé en mémoire.
          background.apply(view, "");
          release();
          return;
        }
        return download(view.media).then((url) => {
          if (alive && request === revision && url) background.apply(view, url);
        });
      })
      .catch((error: unknown) => {
        if (!alive || request !== revision) return;
        setLastError(error instanceof Error ? error.message : String(error));
        console.warn("[app-wallpaper] fond indisponible", error);
      });
  };
  setRefresher(refresh);
  if (isWeb()) refresh();
  // Paysage ↔ portrait : on redemande l'image (celle pour écran vertical si elle est réglée).
  const stopOrientation = watchOrientation(() => refresh());

  let probeTimer: ReturnType<typeof setTimeout> | undefined;
  if (PROBE && isWeb()) {
    probeTimer = setTimeout(() => {
      client.rpc(probeLayout, { report: background.probe().slice(0, 190_000) }).catch(() => {});
    }, 4000);
  }

  const removeSettings = client.addSettingsScreen({ id: "background", title: "Wallpaper", icon: "Image", Component: BackgroundSettings });
  // Entrée de la barre latérale : ouvre directement les réglages du fond.
  const AppWallpaperItem = (_props: PluginSidebarItemProps) => <SidebarRow icon="Image" onPress={() => client.openSettings("background")} />;
  const removeSidebar = client.addSidebarHeaderItem({ id: "app-wallpaper", title: "App Wallpaper", Component: AppWallpaperItem });

  return () => {
    alive = false;
    stopOrientation();
    if (rotationTimer) clearTimeout(rotationTimer);
    if (probeTimer) clearTimeout(probeTimer);
    setRefresher(() => {});
    removeSettings();
    removeSidebar();
    background.stop();
    release();
  };
}
