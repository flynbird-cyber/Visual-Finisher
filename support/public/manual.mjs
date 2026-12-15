// Manuals are UTF-8 text, never executable markup. No parser or table of contents.
export function mount({body,h,locale,help,t,signal}) {
  const page=h("article",{className:"vfs-manual",tabIndex:0});
  body.append(page);
  let sequence=0, current;
  async function read() {
    const code=locale(), ticket=++sequence;
    const fraction=page.scrollTop/Math.max(1,page.scrollHeight-page.clientHeight);
    page.textContent="…";
    let data;
    try { data=await help(code,signal); } catch {}
    if(ticket!==sequence||signal.aborted)return;
    if(!data?.text) { current=null;page.textContent=t(449);return; }
    current=code; page.lang=data.lang;
    const blocks=data.text.trim().split(/\r?\n\s*\r?\n/);
    page.textContent="";page.append(...blocks.map(text=>text.startsWith("## ")?
      h("h3",{text:text.slice(3)}):h("p",{text})));
    page.scrollTop=fraction*Math.max(0,page.scrollHeight-page.clientHeight);
  }
  return {show(){if(current!==locale())void read();page.focus()}, language(){void read()}};
}
