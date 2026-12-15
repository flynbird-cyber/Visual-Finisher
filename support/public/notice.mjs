export function mount({body,h,t}) {
  const items=new Map();
  const history=h("div",{className:"vfs-notices",role:"log",tabIndex:0});
  body.append(history);
  const render=({entry,node,count})=>{
    const text=entry.args?t(...entry.args):entry.text;
    node.textContent=count>1?text+"  ×"+count:text;
  };
  return {
    show(entry) {
      const key=entry.args?"i:"+JSON.stringify(entry.args):entry.text && "t:"+entry.text;
      if(!key)return;
      const end=history.scrollHeight-history.scrollTop-history.clientHeight<8;
      if(!items.has(key)) items.set(key,{entry,node:h("p"),count:0});
      const item=items.get(key);item.count++;render(item);
      if(item.count===1)history.append(item.node);
      if(end)history.scrollTop=history.scrollHeight;
    },
    language(){items.forEach(render)}
  };
}
