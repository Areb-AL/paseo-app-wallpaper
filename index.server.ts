import { makeThumbnail } from "./server/thumbnail";
import type { PluginServerContext } from "@getpaseo/plugin/server";
import { readBackground, readMediaChunk } from "./server/background";
import { addChunk, finishUpload, removeGalleryFile, startUpload } from "./server/upload";
import { thumbnail, backgroundSettings, galleryRemove, getBackground, mediaChunk, probeLayout, uploadChunk, uploadFinish, uploadStart } from "./shared/background";

export default function contribute(server: PluginServerContext) {
  const settings = server.registerSettings(backgroundSettings);
  server.handle(getBackground, ({ portrait, screen }) => readBackground(settings, portrait, screen));
  server.handle(uploadStart, startUpload);
  server.handle(uploadChunk, addChunk);
  server.handle(uploadFinish, finishUpload);
  server.handle(thumbnail, async ({ path, small }) => {
    const state = await settings.read();
    if (state.status !== "ready") return { src: null };
    const v = state.values;
    if (![v.imagePath, v.portraitImagePath, ...v.gallery].includes(path)) return { src: null };
    return { src: await makeThumbnail(path, small) };
  });
  server.handle(galleryRemove, async ({path}) => {
    const state = await settings.read();
    if (state.status !== "ready") return { deleted: false };
    const v = state.values;
    if ([v.imagePath, v.portraitImagePath, ...v.gallery].includes(path)) return { deleted: false };
    return removeGalleryFile({path});
  });
  server.handle(mediaChunk, readMediaChunk);
  server.handle(probeLayout, ({ report }) => {
    console.log("[app-wallpaper] probe\n" + report);
    return { ok: true };
  });
  return () => {};
}
