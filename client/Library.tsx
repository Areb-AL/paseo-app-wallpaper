import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRpc } from "@getpaseo/plugin/client";
import { thumbnail } from "../shared/background";

export type Tab = "images" | "gallery" | "shaders" | "settings";
const css = `
.aw-library{font:14px/1.45 -apple-system,BlinkMacSystemFont,system-ui,sans-serif;min-width:0;margin:6px 0 15px;container-type:inline-size}
.aw-library *{box-sizing:border-box}
.aw-library button{font:inherit;font-weight:550;color:inherit;cursor:pointer;border:none;background:color-mix(in srgb,currentColor 9%,transparent);padding:8px 13px;border-radius:9px;transition:background .15s}
.aw-library button:hover{background:color-mix(in srgb,currentColor 16%,transparent)}
.aw-library button:focus-visible{outline:2px solid #bd92ff;outline-offset:2px}
.aw-library .aw-accent,.aw-library button[aria-pressed=true]{background:#d7baff;color:#281441}
.aw-library .aw-accent:hover{background:#e5d1ff}
.aw-tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:4px;border-radius:13px;background:var(--aw-tab-surface);margin-bottom:18px}
.aw-library .aw-tabs button{font-size:13px;padding:9px 4px;overflow-wrap:anywhere}
.aw-tabs button[aria-pressed=false]{background:transparent}
.aw-pair,.aw-grid{display:grid;gap:14px;grid-template-columns:minmax(0,2fr) minmax(0,1fr)}
.aw-grid{grid-template-columns:repeat(auto-fill,minmax(min(224px,100%),1fr))}
.aw-card{display:flex;flex-direction:column;min-width:0;border:1px solid #ffffff20;background:#201e2c;color:#f6f4fb;border-radius:17px;overflow:hidden}
.aw-library .aw-photo{display:grid;place-items:center;position:relative;width:100%;height:clamp(170px,30cqw,315px);color:#ede8fa;background:linear-gradient(125deg,#211f30,#302a40);border-radius:0;padding:0;overflow:hidden}
.aw-grid .aw-photo{height:154px}
.aw-library .aw-photo img{width:100%;height:100%;position:absolute;inset:0;object-fit:cover}
.aw-library .aw-photo:focus-visible{outline-offset:-3px}
.aw-photo span{max-width:90%;font-size:13px;text-align:center;opacity:.85}
.aw-photo .aw-zoom{position:absolute;right:10px;bottom:10px;border-radius:7px;background:#100e18c9;color:white;font-size:12px;padding:5px 9px;opacity:1}
.aw-meta{padding:14px 16px 16px;display:grid;gap:5px}
.aw-title{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-weight:650;font-size:15px}
.aw-tag{font-size:11px;font-weight:600;background:#cda8ff22;color:#e3c9ff;padding:3px 8px;border-radius:20px}
.aw-caption{font-size:12px;color:#c5c1d1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.aw-actions{display:flex;gap:7px;flex-wrap:wrap;padding:0 16px 16px;margin-top:auto;font-size:13px}
.aw-library .aw-remove{background:transparent;color:#ffc2cb}
.aw-library dialog{max-width:92vw;max-height:90vh;padding:14px;border:1px solid #ffffff25;border-radius:17px;background:#1a1921;color:white}
.aw-library dialog::backdrop{background:#06050bcc}
.aw-library dialog img{display:block;max-height:70vh;max-width:82vw;object-fit:contain;margin:auto}
.aw-foot{display:flex;align-items:center;justify-content:space-between;margin-top:12px;gap:12px;overflow-wrap:anywhere}
@container(max-width:620px){.aw-pair{grid-template-columns:1fr}.aw-tabs{grid-template-columns:1fr 1fr}.aw-library .aw-photo{height:200px}}
`;
export function Library({tab,select,fr,count,children,color,surface}:{tab:Tab;select:(tab:Tab)=>void;fr:boolean;count:number;children:ReactNode;surface:string;color:string}) {
  const tabs: Record<Tab,string> = {images:"Images",gallery:(fr?"Galerie":"Gallery")+" · "+count,shaders:"Shaders",settings:fr?"Réglages":"Settings"};
  return <div className="aw-library" style={{color,"--aw-tab-surface":surface} as React.CSSProperties}>
    <style>{css}</style>
    <div className="aw-tabs" role="group" aria-label={fr?"Fonds d’écran":"Wallpapers"}>
      {(Object.keys(tabs) as Tab[]).map(id=><button type="button" key={id} aria-pressed={tab===id} onClick={()=>select(id)}>{tabs[id]}</button>)}
    </div>{children}
  </div>;
}

function useThumbnail(path:string,small:boolean,visible:boolean){
  const load=useRpc(thumbnail);
  const request=useRef(load);
  request.current=load;
  const [result,setResult]=useState<{path:string;src:string|null}>();
  useEffect(()=>{
    if(!visible) return;
    let live=true;
    request.current({path,small}).then(({src})=>{if(live)setResult({path,src});}).catch(()=>{if(live)setResult({path,src:null});});
    return ()=>{live=false};
  },[visible,path,small]);
  return result?.path===path?result.src:undefined;
}

type Props={fr:boolean;path:string;title:string;tag?:string;small?:boolean;portrait?:boolean;children:ReactNode};
export function Photo({fr,path,title,tag,small=false,portrait=false,children}:Props){
  const ref=useRef<HTMLDivElement>(null);
  const dialog=useRef<HTMLDialogElement>(null);
  const [visible,setVisible]=useState(!small);
  const [expanded,setExpanded]=useState(false);
  useEffect(()=>{
    if(!small || !ref.current)return;
    const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{rootMargin:"200px"});
    observer.observe(ref.current);
    return ()=>observer.disconnect();
  },[small]);
  const src=useThumbnail(path,small,visible);
  const large=useThumbnail(path,false,expanded&&small);
  const filename=path.split(/[\\/]/).pop() || (fr?"Image par défaut":"Default image");
  const zoom=fr?"Agrandir":"Enlarge";
  return <div ref={ref} className="aw-card">
    <button type="button" className="aw-photo" aria-label={zoom+" · "+title} disabled={!src}
      onClick={()=>{setExpanded(true);dialog.current?.showModal()}}>
      {src?<><img src={src} alt={filename} style={portrait?{width:"auto",height:"100%",aspectRatio:"9 / 16",maxWidth:"100%",margin:"auto",objectFit:"cover"}:undefined}/><span className="aw-zoom">⤢  {zoom}</span></>
        :<span>{src===undefined?(fr?"Chargement…":"Loading…"):(fr?"Aperçu indisponible":"Preview unavailable")}</span>}
    </button>
    <div className="aw-meta"><div className="aw-title">{title}{tag&&<span className="aw-tag">{tag}</span>}</div>
    <div className="aw-caption" title={path}>{filename}</div></div>
    <div className="aw-actions">{children}</div>
    <dialog ref={dialog} aria-label={title} onClose={()=>setExpanded(false)} onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close()}}>
      {expanded&&src&&<img src={large||src} alt={filename}/>}
      <div className="aw-foot">{filename}<button type="button" onClick={()=>dialog.current?.close()}>{fr?"Fermer":"Close"}</button></div>
    </dialog>
  </div>;
}
