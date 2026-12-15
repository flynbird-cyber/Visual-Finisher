// One tab-local first view. Network data may supply plain text only, never destinations.
const endpoint = "https://raw.githubusercontent.com/flynbird-cyber/Visual-Finisher/main/message.txt";
const repo = "https://github.com/flynbird-cyber/Visual-Finisher";
const limit = 16384;

export async function readNote(signal) {
  const response = await fetch(endpoint, {
    signal, cache:"no-store", credentials:"omit", referrerPolicy:"no-referrer", redirect:"error"
  });
  if (!response.ok || !response.body || Number(response.headers.get("content-length"))>limit ||
      !/^text\/plain\b/i.test(response.headers.get("content-type") || "")) throw Error("Unavailable note");
  const reader=response.body.getReader(), decoder=new TextDecoder("utf-8",{fatal:true});
  let bytes=0, text="";
  try {
    for (;;) {
      const {done,value}=await reader.read();
      if (done) break;
      if ((bytes+=value.byteLength)>limit) throw Error("Oversized note");
      text+=decoder.decode(value,{stream:true});
    }
    text=(text+decoder.decode()).trim();
  } finally { await reader.cancel().catch(()=>{}); }
  if(!text || text.includes("\0")) throw Error("Empty note");
  const [title,...lines]=text.split(/\r?\n/);
  return {title:title.trim(), text:lines.join("\n").trim()};
}

export function mount({h,body,session,signal}) {
  const link=(text,href)=>h("a",{text,href,target:"_blank",rel:"noopener noreferrer"});
  const greeting=h("strong",{text:"🎄 Merry Christmas!"});
  const headline=h("strong",{hidden:true});
  const update=h("p",{hidden:true});
  const status=h("small",{role:"status","aria-live":"polite"});
  const card=h("div",{className:"vfs-card"},
    greeting,headline,
    h("p",{},"If you find Visual Finisher helpful, please give it a ",
      link("Star ⭐",repo)," on ",link("GitHub",repo),"!"),
    update,
    h("time",{text:"2026.12.15."}),
    h("div",{},"Reddit · ",link("FOR_000","https://www.reddit.com/user/FOR_000/")),
    h("div",{},"GitHub · ",link("flynbird-cyber","https://github.com/flynbird-cyber")),
    status);
  body.append(card);
  let pending;
  signal.addEventListener("abort",()=>pending?.abort(),{once:true});
  function state(key,text){status.dataset.state=key;status.textContent=text}
  return {
    async show() {
      if (!session.seen) {
        session.seen=true;
        state("local","Click the yellow square again for news from GitHub.");
        return;
      }
      if (pending || signal.aborted) return;
      pending=new AbortController();
      const timeout=setTimeout(()=>pending.abort(),5000);
      state("loading","Checking GitHub…");
      try {
        const note=await readNote(pending.signal);
        if (signal.aborted || pending.signal.aborted) return;
        headline.textContent=note.title;
        headline.hidden=false;
        update.textContent=note.text;
        update.hidden=!note.text;
        state("online","Latest message from GitHub");
      } catch {
        if (!signal.aborted) {
          headline.hidden=update.hidden=true;
          headline.textContent=update.textContent="";
          state("offline","GitHub message unavailable. Showing the built-in card.");
        }
      } finally {
        clearTimeout(timeout);
        pending=null;
      }
    }
  };
}
