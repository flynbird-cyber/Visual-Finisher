// One nonmodal layer inside the Finisher dialog. Native warnings still take priority.
export function windows(root, h, t) {
  const layer=h("div",{className:"vfs-layer"});
  root.append(layer);
  const states=new Map(), opened=new Set();
  let z=0;
  function fit(){
    if (layer.clientWidth) for(const win of opened) win.fit();
  }
  const observer=new ResizeObserver(fit);
  observer.observe(layer);
  function create(spec, signal, close) {
    const title=h("strong");
    const x=h("button",{type:"button",className:"vfs-close",text:"×",onclick:close});
    const bar=h("div",{className:"vfs-bar"},title,x);
    const body=h("div",{className:"vfs-body"});
    const box=h("section",{className:"vfs-window",role:"region",tabIndex:-1},bar,body);
    box.dataset.feature=spec.key;
    const state=states.get(spec.key)||{};
    states.set(spec.key,state);
    if(spec.corner){box.lang="en";box.setAttribute("translate","no")}
    const raise=()=>{box.style.zIndex=spec.corner?"2147483647":String(++z)};
    const clamp=(a,min,max)=>Math.max(min,Math.min(max,a));
    function position(left,top) {
      const w=layer.clientWidth, h=layer.clientHeight;
      if (!w || !h) return;
      state.x=clamp(left,0,w-box.offsetWidth);
      state.y=clamp(top,0,h-box.offsetHeight);
      box.style.left=state.x+"px"; box.style.top=state.y+"px";
      box.style.maxWidth=(w-state.x)+"px";box.style.maxHeight=(h-state.y)+"px";
    }
    function size(){
      const w=layer.clientWidth,h=layer.clientHeight;
      if(!w||!h)return;
      const isNotice=spec.automatic;
      const width=parseFloat(box.style.width)||state.w||spec.width||(isNotice?385:spec.key==="manual"?660:440);
      const height=parseFloat(box.style.height)||state.h||spec.height||(isNotice?174:spec.key==="manual"?Math.min(760,h*.79):360);
      box.style.maxWidth=w+"px";box.style.maxHeight=h+"px";
      box.style.width=width+"px"; box.style.height=height+"px";
      const x=spec.corner?(w-width)/2:spec.key==="memo"?Math.max(12,w*.69-width):isNotice?12:Math.max(8,(w-width)*.23);
      const y=spec.corner?(h-height)/2:isNotice?root.querySelector(".rs-header").offsetHeight+6:spec.key==="memo"?h*.19:Math.min(92,h*.11);
      position(state.x??x,state.y??y);
    }
    function language(){
      title.textContent=spec.corner?spec.english:t(spec.label);
      box.setAttribute("aria-label",title.textContent);
      x.title=spec.corner?"Close":t(45);x.setAttribute("aria-label",x.title);
    }
    const win={body,box,raise,fit:size,language};
    opened.add(win);layer.append(box);raise();language();size();
    let drag;
    bar.addEventListener("pointerdown",e=>{
      if(e.button!==0 || x.contains(e.target) || drag)return;
      e.preventDefault();
      bar.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,x:e.clientX-state.x,y:e.clientY-state.y};
    });
    bar.addEventListener("pointermove",e=>{
      if (drag && drag.id===e.pointerId) position(e.clientX-drag.x,e.clientY-drag.y);
    });
    bar.addEventListener("lostpointercapture",()=>{drag=null});
    box.addEventListener("pointerdown",raise,true);
    box.addEventListener("focusin",raise);
    box.addEventListener("keydown",e=>{
      e.stopPropagation();
      if(e.key==="Escape"&&!e.isComposing&&!spec.automatic) {e.preventDefault();if(!spec.corner)close()}
    });
    box.addEventListener("keyup",e=>e.stopPropagation());
    box.addEventListener("wheel",e=>e.stopPropagation());
    box.addEventListener("click",e=>e.stopPropagation());
    signal.addEventListener("abort",()=>{
      state.w=parseFloat(box.style.width);state.h=parseFloat(box.style.height);
      opened.delete(win);box.remove();
    },{once:true});
    return win;
  }
  return {create,fit,dispose(){observer.disconnect();layer.remove()}};
}
