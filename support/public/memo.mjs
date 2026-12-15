const maxBytes=32*1024*1024;
export function mount({body,h,t,signal,post,session,profile}) {
  const key="VisualFinisher.Memo."+encodeURIComponent(profile);
  const input=h("textarea",{className:"vfs-paper",spellcheck:false,dir:"auto"});
  const status=h("output",{className:"vfs-note-state",role:"status"});
  const panel=h("div",{className:"vfs-files",hidden:true});
  const toolbar=h("div",{className:"vfs-row"});
  const file=h("input",{type:"file",accept:".txt,text/plain",hidden:true});
  const labels=new Map();
  let busy=false, report, mode, version=0;
  function message(id,...args) {
    report=[id,...args];status.textContent=t(...report);status.title=status.textContent;
    status.dataset.warning=String(![403,430].includes(id));
  }
  function draft() {
    session.fallback=input.value;
    try {
      localStorage.setItem(key,input.value);
      delete session.fallback;message(403);
    } catch { message(404); }
  }
  try { input.value=session.fallback??localStorage.getItem(key)??""; }
  catch { input.value=session.fallback??"";message(404); }
  input.addEventListener("input",()=>{version++;draft()});
  function button(id,fn,primary=false){
    const node=h("button",{type:"button",text:t(id),className:primary?"rs-primary":""});
    node.addEventListener("click",()=>run(fn));
    labels.set(node,id);return node;
  }
  async function run(fn){
    if(busy||signal.aborted)return;
    busy=true;body.setAttribute("aria-busy","true");
    try {await fn()}catch(error){
      if (!signal.aborted) message(Number.isInteger(error?.codeId)?error.codeId:441);
    } finally {busy=false;body.removeAttribute("aria-busy")}
  }
  function fail(codeId){throw Object.assign(new Error(String(codeId)),{codeId})}
  async function request(action,options={}){
    const result=await post({action,title:t(446),...options});
    if(signal.aborted)throw new Error("closed");
    if(result.problem)fail(result.problem);
    return result;
  }
  function back(){
    panel.hidden=true;toolbar.hidden=false;input.hidden=false;mode=null;input.focus();
  }
  function use(text) {
    if(signal.aborted || (input.value && text!==input.value && !confirm(t(447))))return;
    input.value=text;version++;draft();back();
  }
  async function save(action,options){
    const seq=version;
    const result=await request(action,{...options,text:input.value});
    if(result.cancelled)return;
    back();
    if(seq===version)message(430,result.saved);
  }
  file.addEventListener("change",()=>run(async()=>{
    const f=file.files[0];if(!f)return;
    if(!/\.txt$/i.test(f.name)||f.size>maxBytes)fail(448);
    let text;
    try {text=new TextDecoder("utf-8",{fatal:true}).decode(await f.arrayBuffer())}catch{fail(448)}
    if(text.includes("\0"))fail(448);
    use(text);
  }));
  const path=h("div",{className:"vfs-path"});
  const names=h("select",{size:5});
  const name=h("input",{type:"text",autocomplete:"off",spellcheck:false});
  const ok=button(418,submit,true);
  const load=button(401,submit,true);
  let renaming;
  const rename=button(415,async()=>{
    if(!names.value)return;
    if(mode!=="rename"){
      const target=names.value;
      const current=await request("load",{target});
      if(names.value!==target)return;
      renaming={target,revision:current.revision};
      mode="rename";name.value=target;update();selectName();return;
    }
    await submit();
  });
  const remove=button(416,async()=>{
    const target=names.value;
    if(!target)return;
    const current=await request("load",{target});
    if(!confirm(t(451,target)))return;
    await request("delete",{target,revision:current.revision});
    await browse();
  });
  let intent;
  const user=button(407,()=>{
    if(intent==="save")return save("userSave");
    file.value="";file.click();
  });
  const cancel=button(389,back);
  const folder=h("strong");
  const row=(...children)=>h("div",{className:"vfs-row"},...children);
  panel.append(row(folder,user),path,names,name,row(rename,remove,cancel,load,ok));
  function selectName(){
    name.focus();name.setSelectionRange(0,name.value.replace(/\.txt$/i,"").length);
  }
  function update(){
    ok.hidden=mode==="load";load.hidden=!ok.hidden;
    name.hidden=mode==="load";rename.hidden=mode==="rename";
    remove.hidden=mode==="rename";names.disabled=mode==="rename";
    load.disabled=rename.disabled=remove.disabled=!names.value;
  }
  function language() {
    for(const [node,id] of labels)node.textContent=t(id);
    input.setAttribute("aria-label",t(446));
    name.setAttribute("aria-label",t(425));name.placeholder=t(425);
    folder.textContent=t(408); names.setAttribute("aria-label",t(408));
    if(report)message(...report);
  }
  async function submit() {
    const target=names.value;
    if(mode==="save")return save("save",{name:name.value});
    if(!target)return;
    if(mode==="load")use((await request("load",{target})).text);
    else {
      await request("rename",{...renaming,name:name.value});
      await browse();
    }
  }
  async function browse(){
    const state=await request("browse");
    mode=intent;
    path.title=path.textContent=state.path;
    names.textContent="";names.append(...state.files.map(text=>h("option",{value:text,text})));
    names.value="";name.value=state.next;
    panel.hidden=false;toolbar.hidden=true;input.hidden=true;update();
    if(mode==="save")selectName();else names.focus();
  }
  names.addEventListener("change",update);
  names.addEventListener("dblclick",()=>{if(mode==="load"&&names.value)void run(submit)});
  panel.addEventListener("keydown",e=>{
    if(e.isComposing)return;
    if(e.key==="Escape"){e.stopPropagation();e.preventDefault();if(!busy)back()}
    if(e.key==="Enter"&&(e.target===name||e.target===names)){
      e.preventDefault();void run(submit);
    }
  });
  toolbar.append(button(401,()=>{intent="load";return browse()}),
                 button(402,()=>{intent="save";return browse()},true));
  body.append(input,panel,status,toolbar,file);language();
  return {language, show(){if(!input.hidden)input.focus()}};
}
