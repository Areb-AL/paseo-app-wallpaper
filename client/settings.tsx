import { Library, Photo, type Tab } from "./Library";
import { ShaderPicker } from "./ShaderPicker";
import { defaults, type Shader } from "../shared/shaders";
import type { PluginSurfaceProps } from "@getpaseo/plugin/client";
import { useRpc, useSettings } from "@getpaseo/plugin/client";
import {
  SettingsAction,
  SettingsCard,
  SettingsInput,
  SettingsRow,
  SettingsSection,
  SettingsSelect,
  SettingsSwitch,
} from "@getpaseo/plugin/client/ui";
import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import { backgroundSettings, galleryRemove, LEVELS, MAX_IMAGE_BYTES, UPLOAD_CHUNK_BYTES, uploadChunk, uploadFinish, uploadStart } from "../shared/background";
import { resolveLang, TEXTS, translateError, type LanguageSetting } from "./i18n";
import { getAppLocale, getLastError, refreshBackground } from "./state";
import { isWeb, pickImageFile, sharpness, toBase64, type Sharpness } from "./web";

type Values = {
  enabled: boolean;
  shader?: Shader | null;
  lastShader?: Shader;
  language: LanguageSetting;
  imagePath: string;
  portraitImagePath: string;
  focus: "blur" | "dim" | "off";
  glass: number;
  motion: "off" | "slow" | "medium";
  brightness: number;
  saturation: number;
  imageBlur: number;
  focal: "center" | "top" | "bottom" | "left" | "right";
  gallery: string[];
  rotation: "off" | "5" | "15" | "60" | "1440";
  rotationOffset: number;
  fit: "cover" | "contain" | "blur";
  dim: number;
  leftShade: number;
  rightShade: number;
  bottomShade: number;
  panelShade: number;
};

export function BackgroundSettings({ theme }: PluginSurfaceProps) {
  const [tab,select]=useState<Tab>("images");
  const [paths,showPaths]=useState(false);
  const settings = useSettings(backgroundSettings);
  const pathInput = useRef<{ getText(): string; replaceText(text: string): void } | null>(null);
  const portraitInput = useRef<{ getText(): string; replaceText(text: string): void } | null>(null);
  const start = useRpc(uploadStart);
  const sendChunk = useRpc(uploadChunk);
  const finish = useRpc(uploadFinish);
  const removeFile = useRpc(galleryRemove);
  const [upload, setUpload] = useState<{ text: string; error?: string } | null>(null);
  const [info, setInfo] = useState<Sharpness | undefined>(() => sharpness());
  const [imageError, setImageError] = useState<string | null>(() => getLastError());
  // L'image se charge et la fenêtre change de taille : on relit la netteté et l'erreur chaque seconde.
  useEffect(() => {
    const timer = setInterval(() => {
      setInfo(sharpness());
      setImageError(getLastError());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  if (settings.status !== "ready") {
    const t = TEXTS[resolveLang("auto", getAppLocale())];
    const message = settings.status === "loading" ? t.loading : t.settingsInvalid + String((settings as { error?: unknown }).error ?? "");
    return <Text style={{ color: theme.colors.foregroundMuted }}>{message}</Text>;
  }

  const values = settings.values as Values;
  const lang = resolveLang(values.language ?? "auto", getAppLocale());
  const t = TEXTS[lang];
  const save = async (next: Partial<Values>) => {
    if (await settings.save({ ...values, ...next }, settings.revision)) {
      refreshBackground();
      return true;
    }
    return false;
  };

  const levelOptions = LEVELS.map((value) => ({ label: value === 0 ? t.none : Math.round(value * 100) + " %", value: String(value) }));
  const fitOptions = [
    { label: t.fitCover, value: "cover" },
    { label: t.fitBlur, value: "blur" },
    { label: t.fitContain, value: "contain" },
  ];
  const focusOptions = [
    { label: t.focusBlur, value: "blur" },
    { label: t.focusDim, value: "dim" },
    { label: t.focusOff, value: "off" },
  ];
  const pick = <T extends string>(entries: Array<[T, string]>) => entries.map(([value, label]) => ({ value, label }));
  const focalOptions = pick([["center", t.focalCenter], ["top", t.focalTop], ["bottom", t.focalBottom], ["left", t.focalLeft], ["right", t.focalRight]]);
  const motionOptions = pick([["off", t.motionOff], ["slow", t.motionSlow], ["medium", t.motionMedium]]);
  const rotationOptions = pick([["off", t.rotationOff], ["5", t.rotation5], ["15", t.rotation15], ["60", t.rotation60], ["1440", t.rotation1440]]);
  const percent = (values: number[]) => values.map((v) => ({ value: String(v), label: Math.round(v * 100) + " %" }));
  const brightnessOptions = percent([0.5, 0.7, 0.85, 1, 1.15, 1.3]);
  const saturationOptions = percent([0, 0.5, 0.8, 1, 1.2, 1.5]);
  const blurOptions = [0, 2, 4, 8, 16].map((v) => ({ value: String(v), label: v === 0 ? t.none : v + " px" }));
  const gallery = values.gallery ?? [];
  const fileName = (path: string) => path.split(/[\\/]/).pop() ?? path;
  // Retirer l'image principale ou verticale : chemin vidé, fichier envoyé supprimé (s'il n'est pas dans la galerie).
  const removeImage = async (slot: "landscape" | "portrait") => {
    const path = slot === "portrait" ? values.portraitImagePath : values.imagePath;
    if (slot === "portrait") {
      portraitInput.current?.replaceText("");
      if (!await save({ portraitImagePath: "" })) return;
    } else {
      pathInput.current?.replaceText("");
      if (!await save({ imagePath: "" })) return;
    }
    if (path && !gallery.includes(path)) removeFile({ path }).catch(() => {});
    setUpload({ text: t.removed });
  };
  const removeFromGallery = async (path: string) => {
    if (!await save({ gallery: gallery.filter((p) => p !== path) })) return;
    removeFile({ path }).catch(() => {});
  };

  const languageOptions = [
    { label: t.auto, value: "auto" },
    { label: "Français", value: "fr" },
    { label: "English", value: "en" },
  ];

  const sharpnessText = (): { text: string; error?: string } => {
    if (!info) return { text: t.sharpnessNone };
    const sizes = t.sizes(info.imageWidth, info.imageHeight, info.windowWidth, info.windowHeight);
    if (info.scale <= 1.02) return { text: sizes + t.sharp };
    const factor = lang === "fr" ? info.scale.toFixed(1).replace(".", ",") : info.scale.toFixed(1);
    return { text: sizes, error: t.blurry(factor, `${info.windowWidth} × ${info.windowHeight}`) };
  };
  const sharp = sharpnessText();

  const fr = lang==="fr";
  const mediaMode = { shader:null, lastShader:values.shader??values.lastShader, enabled:true };
  const still = { ...mediaMode, rotation:"off" as const };
  const rotating = values.rotation!=="off" && gallery.length>0;
  const active = !values.shader && values.enabled;
  const useImage = async (path:string) => {
    if(await save({...still,imagePath:path})) select("images");
  };
  // Choisir une image sur l'appareil : elle est envoyée au daemon par morceaux, puis utilisée.
  const chooseImage = async (slot: "landscape" | "portrait" | "gallery") => {
    const file = await pickImageFile();
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) return setUpload({ text: file.name, error: t.errors.too_large });
    try {
      setUpload({ text: t.uploading(file.name, 0) });
      await start({ name: file.name, size: file.size, slot });
      for (let offset = 0; offset < file.size; offset += UPLOAD_CHUNK_BYTES) {
        await sendChunk({ data: toBase64(await file.read(offset, Math.min(file.size, offset + UPLOAD_CHUNK_BYTES))) });
        const done = Math.min(100, Math.round(((offset + UPLOAD_CHUNK_BYTES) / file.size) * 100));
        setUpload({ text: t.uploading(file.name, done) });
      }
      const { path } = await finish({});
      if (slot === "gallery") {
        if(!await save({ gallery: [...(values.gallery ?? []), path] })) return;
      } else if (slot === "portrait") {
        portraitInput.current?.replaceText(path);
        if(!await save({ portraitImagePath: path })) return;
        if(values.portraitImagePath) removeFile({path:values.portraitImagePath}).catch(()=>{});
      } else {
        pathInput.current?.replaceText(path);
        if(!await save({ imagePath: path, ...still })) return;
        if(values.imagePath) removeFile({path:values.imagePath}).catch(()=>{});
      }
      setUpload({ text: t.uploaded(file.name) });
    } catch (error) {
      setUpload({ text: file.name, error: translateError(error instanceof Error ? error.message : String(error), lang) });
    }
  };

  return (
    <View nativeID="aw-settings" style={{ paddingHorizontal: 12, gap: 12 }}>
      <SettingsSection title={t.sectionWallpaper}>
        <SettingsCard>
          <SettingsSwitch label={t.show} hint={t.showHint} value={values.enabled} onValueChange={(enabled) => save({ enabled })} />
          {upload && <SettingsRow label={t.upload} hint={upload.text} error={upload.error} />}
          {settings.saveError && <SettingsRow label={t.error} error={String(settings.saveError)} />}
          {imageError ? <SettingsRow label={t.imageError} error={translateError(imageError, lang)} /> : null}
        </SettingsCard>
      </SettingsSection>

      {isWeb() && <Library fr={fr} surface={theme.colors.surface1} color={theme.colors.foreground} count={gallery.length} tab={tab} select={select}>
        {tab==="images" && <div className="aw-pair">
          <Photo fr={fr} title={fr?"Image principale":"Main image"} path={values.imagePath}
            tag={active&&!rotating?(fr?"Sélectionnée":"Selected"):undefined}>
            <button type="button" className="aw-accent" onClick={()=>chooseImage("landscape")}>{fr?"Changer l’image":"Change image"}</button>
            {(!active||rotating)&&<button type="button" onClick={()=>useImage(values.imagePath)}>{t.apply}</button>}
            {values.imagePath&&!gallery.includes(values.imagePath)&&gallery.length<50&&<button type="button" onClick={()=>save({gallery:[...gallery,values.imagePath]})}>{fr?"+ Galerie":"+ Gallery"}</button>}
            {values.imagePath&&<button type="button" className="aw-remove" onClick={()=>removeImage("landscape")}>{t.removeAction}</button>}
          </Photo>
          <Photo fr={fr} title={fr?"Format vertical":"Portrait"} path={values.portraitImagePath||values.imagePath} portrait
            tag={!values.portraitImagePath?(fr?"Automatique":"Automatic"):undefined}>
            <button type="button" onClick={()=>chooseImage("portrait")}>{values.portraitImagePath?(fr?"Changer":"Change"):(fr?"Choisir une image":"Choose image")}</button>
            {values.portraitImagePath&&<button type="button" className="aw-remove" onClick={()=>removeImage("portrait")}>{t.removeAction}</button>}
          </Photo>
        </div>}
        {tab==="gallery" && <><div className="aw-actions">
          {gallery.length<50&&<button type="button" className="aw-accent" onClick={()=>chooseImage("gallery")}>{fr?"+ Ajouter une image":"+ Add image"}</button>}
          {values.imagePath&&!gallery.includes(values.imagePath)&&gallery.length<50&&<button type="button" onClick={()=>save({gallery:[...gallery,values.imagePath]})}>{fr?"Ajouter l’image principale":"Add main image"}</button>}
        </div>
        <div className="aw-grid">
          {gallery.map((path,i)=><Photo key={path} fr={fr} small title={"Image "+(i+1)} path={path}
            tag={active && (!rotating?values.imagePath===path:((Math.floor(Date.now()/(Number(values.rotation)*60000))+values.rotationOffset)%gallery.length===i))?(fr?"Sélectionnée":"Selected"):undefined}>
            <button type="button" onClick={()=>useImage(path)}>{fr?"Utiliser":"Use"}</button>
            <button type="button" className="aw-remove" onClick={()=>removeFromGallery(path)}>{t.remove}</button>
          </Photo>)}
        </div></>}
      </Library>}
      {(tab==="images"||!isWeb())&&<SettingsSection title={fr?"Affichage":"Display"}>
        <SettingsCard>
          <SettingsSelect label={t.fit} hint={t.fitHint} value={values.fit} options={fitOptions} onValueChange={(fit) => save({ fit: fit as Values["fit"] })} />
          {!values.shader&&<SettingsRow label={t.sharpness} hint={sharp.text} error={sharp.error} />}
          <SettingsSwitch label={fr?"Chemins des fichiers":"File paths"} value={paths} onValueChange={showPaths}/>
          {paths&&<>
          <SettingsInput
            ref={pathInput as never}
            label={t.image}
            hint={t.imageHint}
            placeholder="~/Pictures/wallpaper.jpg"
            initialValue={values.imagePath}
            onChangeText={() => {}}
          />
          <SettingsAction label={t.change} actionLabel={t.apply} onPress={() => useImage(pathInput.current?.getText().trim() ?? "")} />
          <SettingsInput
            ref={portraitInput as never}
            label={t.image}
            hint={t.portraitHint}
            placeholder="~/Pictures/wallpaper-portrait.jpg"
            initialValue={values.portraitImagePath}
            onChangeText={() => {}}
          />
          <SettingsAction label={t.change} actionLabel={t.apply} onPress={() => save({ portraitImagePath: portraitInput.current?.getText().trim() ?? "" })} />
          </>}
        </SettingsCard>
      </SettingsSection>}
      {(tab==="gallery"||!isWeb())&&<SettingsSection title={t.sectionGallery}>
        <SettingsCard>
          {!gallery.length&&<SettingsRow label={t.galleryEmpty}/>}
          <SettingsSelect label={t.rotation} hint={t.rotationHint} value={values.rotation ?? "off"} options={rotationOptions} onValueChange={(v) => save({ rotation: v as Values["rotation"] })} />
          {gallery.length>0&&rotating&&!active&&<SettingsAction label={t.sectionGallery} actionLabel={t.apply} onPress={()=>save(mediaMode)}/>}
          {gallery.length>1&&rotating&&active&&<SettingsAction label={t.next} actionLabel={t.nextAction} onPress={() => save({ rotationOffset: (values.rotationOffset ?? 0) + 1 })} />}
          {!isWeb()&&gallery.map(path=><SettingsAction key={path} label={fileName(path)} actionLabel={t.remove} onPress={()=>removeFromGallery(path)}/>)}
        </SettingsCard>
      </SettingsSection>}
      {tab==="shaders"&&<ShaderPicker saveImports={imports=>{
        const current={...(values.shader??values.lastShader??defaults),imports};
        return save(values.shader?{shader:current,lastShader:current}:{lastShader:current});
      }} active={values.shader} previous={values.lastShader} fr={fr} apply={async shader=>{await save({shader,lastShader:shader??values.shader??values.lastShader,enabled:true})}}/>}
      {(tab==="settings"||!isWeb())&&<>
      <SettingsSection title={t.sectionLook}>
        <SettingsCard>
          <SettingsSelect label={t.motion} hint={t.motionHint} value={values.motion ?? "off"} options={motionOptions} onValueChange={(v) => save({ motion: v as Values["motion"] })} />
          <SettingsSelect label={t.focal} hint={t.focalHint} value={values.focal ?? "center"} options={focalOptions} onValueChange={(v) => save({ focal: v as Values["focal"] })} />
          <SettingsSelect label={t.brightness} value={String(values.brightness ?? 1)} options={brightnessOptions} onValueChange={(v) => save({ brightness: Number(v) })} />
          <SettingsSelect label={t.saturation} value={String(values.saturation ?? 1)} options={saturationOptions} onValueChange={(v) => save({ saturation: Number(v) })} />
          <SettingsSelect label={t.imageBlur} hint={t.imageBlurHint} value={String(values.imageBlur ?? 0)} options={blurOptions} onValueChange={(v) => save({ imageBlur: Number(v) })} />
        </SettingsCard>
      </SettingsSection>
      <SettingsSection title={t.sectionReadability}>
        <SettingsCard>
          <SettingsSelect label={t.left} hint={t.leftHint} value={String(values.leftShade)} options={levelOptions} onValueChange={(v) => save({ leftShade: Number(v) })} />
          <SettingsSelect label={t.right} hint={t.rightHint} value={String(values.rightShade)} options={levelOptions} onValueChange={(v) => save({ rightShade: Number(v) })} />
          <SettingsSelect label={t.bottom} hint={t.bottomHint} value={String(values.bottomShade)} options={levelOptions} onValueChange={(v) => save({ bottomShade: Number(v) })} />
          <SettingsSelect label={t.panels} hint={t.panelsHint} value={String(values.panelShade)} options={levelOptions} onValueChange={(v) => save({ panelShade: Number(v) })} />
          <SettingsSelect label={t.glass} hint={t.glassHint} value={String(values.glass)} options={levelOptions} onValueChange={(v) => save({ glass: Number(v) })} />
          <SettingsSelect label={t.focus} hint={t.focusHint} value={values.focus} options={focusOptions} onValueChange={(v) => save({ focus: v as Values["focus"] })} />
          <SettingsSelect label={t.dim} hint={t.dimHint} value={String(values.dim)} options={levelOptions} onValueChange={(v) => save({ dim: Number(v) })} />
        </SettingsCard>
      </SettingsSection>
      <SettingsSection title={t.language}>
        <SettingsCard>
          <SettingsSelect
            label={t.language}
            hint={t.languageHint}
            value={values.language ?? "auto"}
            options={languageOptions}
            onValueChange={(language) => save({ language: language as LanguageSetting })}
          />
        </SettingsCard>
      </SettingsSection>
      </>}
    </View>
  );
}
