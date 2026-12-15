// Declaring a feature does not evaluate its code. A failed load affects its own key only.
export const features = [
  {key:"manual", header:true, label:445, load:()=>import("./manual.mjs")},
  {key:"memo", english:"Memo", label:446, hint:452, load:()=>import("./memo.mjs")},
  {key:"card", corner:true, english:"Visual Finisher", width:416, height:354, load:()=>import("./card.mjs")},
  {key:"notice", label:332, automatic:true, load:()=>import("./notice.mjs")}
];

export function launcher(catalog, mount, onError) {
  const specs = new Map(), active = new Map();
  for (const spec of catalog) {
    if (!spec.key || specs.has(spec.key) || typeof spec.load !== "function")
      throw new Error("Invalid support feature");
    specs.set(spec.key, spec);
  }
  function close(key) {
    const slot = active.get(key);
    if (!slot) return;
    active.delete(key);
    slot.life.abort();
    try { slot.instance?.dispose?.(); } catch (e) { onError(key,e); }
  }
  async function open(key, value) {
    const spec = specs.get(key);
    if (!spec) return false;
    let slot = active.get(key);
    if (!slot) {
      slot = {life:new AbortController()};
      active.set(key,slot);
      const {signal} = slot.life;
      slot.ready = Promise.resolve().then(()=>spec.load()).then(async mod=>{
        if (signal.aborted) return;
        const instance = await mount(spec, mod, signal, ()=>close(key));
        if (signal.aborted) instance?.dispose?.();
        else slot.instance = instance;
      });
    }
    try {
      await slot.ready;
      if (slot.life.signal.aborted) return false;
      await slot.instance.show?.(value);
      return true;
    } catch (error) {
      if (active.get(key) === slot) { close(key); onError(key,error); }
      return false;
    }
  }
  function each(method) {
    for (const [key,slot] of active) {
      try { slot.instance?.[method]?.(); } catch (error) { onError(key,error); }
    }
  }
  return {open,close,language:()=>each("language"),flush:()=>each("flush"),
    dispose(){ for (const key of [...active.keys()]) close(key); }};
}
