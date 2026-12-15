import {launcher,features} from "./launch.mjs";
import {windows} from "./windows.mjs";

let styled;
function stylesheet(){
  if(!styled)styled=new Promise((resolve,reject)=>{
    const link=document.createElement("link");
    link.rel="stylesheet"; link.href=new URL("./windows.css",import.meta.url).href;
    link.onload=resolve;
    link.onerror=()=>{link.remove();styled=null;reject(new Error("support styles"))};
    document.head.append(link);
  });
  return styled;
}
export async function start(host) {
  await stylesheet();
  const {root,area,h,t,caption,status}=host;
  const layer=windows(root,h,t), sessions=new Map(), triggers=new Map();
  const service=launcher(features, async(spec,mod,signal,close)=>{
    if(!sessions.has(spec.key))sessions.set(spec.key,{});
    const win=layer.create(spec,signal,close);
    const view=await mod.mount({...host,...win,signal,close,session:sessions.get(spec.key)});
    const trigger=triggers.get(spec.key);
    trigger?.setAttribute("aria-expanded","true");
    return {
      show(data){win.raise();return view.show?.(data)},
      flush(){view.flush?.()},
      language(){win.language();view.language?.()},
      dispose(){trigger?.setAttribute("aria-expanded","false");view.dispose?.()}
    };
  },host.error);
  const tools=h("div",{className:"vfs-tools"});
  const rail=h("div",{className:"vfs-rail"});
  const workspace=root.querySelector(".rs-workspace");
  for(const spec of features) {
    if(spec.automatic)continue;
    const props={type:"button",onclick:()=>service.open(spec.key),"aria-expanded":"false"};
    if(spec.corner){
      const dot=h("button",{...props,className:"vfs-dot",lang:"en","aria-label":"A note from the developer"});
      triggers.set(spec.key,dot);
      root.append(dot);
      continue;
    }
    const hint=caption(spec.hint||spec.label);
    const button=spec.header ? h("button",{...props,text:caption(spec.label)}) :
      h("button",{...props,text:spec.english,lang:"en",title:hint,"aria-label":hint});
    if(!spec.header){
      button.setAttribute("translate","no");
      button.dataset.vfId=String(spec.label);
    }
    triggers.set(spec.key,button);
    (spec.header?tools:rail).append(button);
  }
  workspace.append(rail);workspace.classList.add("vfs-active");
  area.prepend(tools);area.classList.add("vfs-mounted");
  const title=root.querySelector(".rs-header h1"), header=root.querySelector(".rs-header");
  function layout(){
    if(!root.open)return;
    const gap=title.getBoundingClientRect().left-area.getBoundingClientRect().left-6;
    area.style.width=Math.max(0,gap)+"px";
    area.style.setProperty("--vfs-space",Math.max(0,gap-7)+"px");
    area.classList.toggle("vfs-compact",gap<194);
    layer.fit();
  }
  const observer=new ResizeObserver(layout);
  observer.observe(title);observer.observe(header);layout();
  function report(entry) {
    if(!root.open||!entry.text)return;
    requestAnimationFrame(()=>{
      if(!root.open||status.textContent!==entry.text||!tools.isConnected)return;
      const cramped=area.classList.contains("vfs-compact");
      if(cramped || status.scrollHeight>status.clientHeight+1 || status.scrollWidth>status.clientWidth+1){
        void service.open("notice",entry).then(ok=>{
          if(ok&&status.textContent===entry.text)status.classList.add("vfs-in-log");
        });
      }
    });
  }
  return {open:service.open,report,layout,
    language(){service.language();layout()},
    dispose(){observer.disconnect();service.dispose();layer.dispose();tools.remove();rail.remove();triggers.get("card")?.remove();workspace.classList.remove("vfs-active");
      area.classList.remove("vfs-mounted","vfs-compact");area.style.width="";area.style.removeProperty("--vfs-space")}
  };
}
