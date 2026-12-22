import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { promisify } from "node:util";
import { MAX_IMAGE_BYTES } from "../shared/background";
import { MIME, resolveImage } from "./background";

const run = promisify(execFile);
const cache = new Map<string,string>();
const pending = new Map<string, Promise<string|null>>();
let queue = Promise.resolve();

async function render(path:string, mime:string, edge:number, size:number) {
  if (process.platform === "darwin" && mime.startsWith("image/")) {
    const dir = await mkdtemp(join(tmpdir(),"paseo-wallpaper-"));
    const out = join(dir,"preview.jpg");
    try {
      await run("/usr/bin/sips",["-Z",String(edge),"-s","format","jpeg","-s","formatOptions","80",path,"--out",out],{timeout:12000});
      if ((await stat(out)).size <= 512*1024) return "data:image/jpeg;base64,"+await readFile(out,"base64");
    } catch { /* Autres formats pris en charge par ffmpeg. */ }
    finally { await rm(dir,{recursive:true,force:true}); }
  }
  for (const binary of process.platform === "darwin" ? ["/opt/homebrew/bin/ffmpeg","/usr/local/bin/ffmpeg","ffmpeg"] : ["ffmpeg"]) {
    try {
      const {stdout} = await run(binary,["-v","error","-nostdin","-protocol_whitelist","file,pipe","-threads","1","-i",path,"-frames:v","1","-vf",
        "scale="+edge+":"+edge+":force_original_aspect_ratio=decrease","-f","image2pipe","-c:v","mjpeg","pipe:1"],
        {encoding:"buffer",timeout:12000,maxBuffer:512*1024});
      if (stdout.length) return "data:image/jpeg;base64,"+stdout.toString("base64");
    } catch (e) { if ((e as NodeJS.ErrnoException).code !== "ENOENT") break; }
  }
  if (mime === "image/jpeg" && size < 150000) return "data:image/jpeg;base64,"+await readFile(path,"base64");
  return null;
}

export async function makeThumbnail(raw:string, small:boolean) {
  const path = resolveImage(raw);
  if (!path) return null;
  const mime = MIME[extname(path).toLowerCase()];
  const info = await stat(path).catch(()=>null);
  if (!mime || !info?.isFile() || info.size > MAX_IMAGE_BYTES) return null;
  const edge = small ? 400 : 960;
  const key = JSON.stringify([path,info.size,info.mtimeMs,edge]);
  const hit = cache.get(key);
  if (hit) return hit;
  const existing = pending.get(key);
  if (existing) return existing;
  // Un seul décodage à la fois, même si la galerie contient 50 grands fichiers.
  const job = queue.then(()=>render(path,mime,edge,info.size)).catch(()=>null).then(src=>{
    if (src) {
      cache.set(key,src);
      while(cache.size>16) cache.delete(cache.keys().next().value!);
    }
    pending.delete(key);
    return src;
  });
  queue = job.then(()=>{});
  pending.set(key,job);
  return job;
}
