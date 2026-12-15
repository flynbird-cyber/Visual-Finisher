// Only the panel knows about ComfyUI settings. Language packs never change them.
import { createLanguagePort } from './port.mjs';
const key = 'VisualFinisher.Locale';
const setting = 'Comfy.Locale';

function backup(value) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('VisualFinisherPreferences', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('settings');
    open.onerror = open.onblocked = () => reject(new Error('backup'));
    open.onsuccess = () => {
      const db = open.result;
      try {
        const tx = db.transaction('settings', value ? 'readwrite' : 'readonly');
        const store = tx.objectStore('settings');
        const action = value ? store.put(value, key) : store.get(key);
        tx.oncomplete = () => resolve(action.result);
        tx.onabort = () => reject(tx.error);
      } catch (error) { reject(error); }
      finally { db.close(); }
    };
  });
}

export function connectLanguages(app, catalog, {
  display, notify, changed, portOptions = {}, save = value => localStorage.setItem(key, value),
  read = () => localStorage.getItem(key), reserve = backup
}) {
  const primary = catalog.basic.map(row => row[0]);
  const extra = catalog.extra.map(row => row[0]);
  const locales = [...primary, ...extra];
  const legacy = app.ui?.settings;
  const modern = app.extensionManager?.setting;
  function comfy() {
    const raw = modern?.get?.(setting) || legacy?.getSettingValue?.(setting) || document.documentElement.lang || 'en';
    const value = String(raw).replace('_','-').toLowerCase();
    if (/^zh-(tw|hk|hant)/.test(value)) return 'zh-TW';
    return primary.find(c => c.toLowerCase() === value) ||
      primary.find(c => c.toLowerCase() === value.split('-')[0]) || 'en';
  }
  let observed = comfy(), wanted, seq = 0, stopped = false, writing = false;
  let nextSetting, retryTimer, retryDelay = 3000, corrupt = false;
  let saveQueue = Promise.resolve();
  const port = createLanguagePort(catalog, portOptions);

  function persist(locale) {
    try { save(locale); } catch { notify(336); }
  }

  async function publish() {
    if (writing) return;
    writing = true;
    try {
      while (nextSetting && !stopped) {
        const target = nextSetting;
        nextSetting = undefined;
        try {
          if (comfy() !== target) {
            if (modern?.set) await modern.set(setting, target);
            else if (legacy?.setSettingValueAsync) await legacy.setSettingValueAsync(setting, target);
            else if (legacy?.setSettingValue) await legacy.setSettingValue(setting, target);
            else throw new Error('settings');
          }
        } catch { if (target === wanted) notify(337); }
        observed = comfy();
      }
    } finally { writing = false; }
  }

  async function choose(locale, source = 'user') {
    if (stopped || !locales.includes(locale)) return;
    const revision = ++seq;
    wanted = locale;
    corrupt = false;
    clearTimeout(retryTimer);
    if (source !== 'retry') retryDelay = 3000;
    if (source === 'user' || source === 'comfy') persist(locale);
    const group = primary.includes(locale) ? 'basic' : 'extra';
    if (group === 'extra') nextSetting = undefined;
    if (source === 'user' && group === 'basic') {
      nextSetting = locale;
      void publish();
    }
    changed(locale);
    const result = await port.select(group, locale);
    if (revision !== seq || stopped || result.status === 'cancelled') return;
    const ok = result.status === 'ready';
    display(ok ? locale : 'en', port, locale);
    if (ok) {
      saveQueue = saveQueue.then(() => reserve(locale)).catch(() => { if (revision === seq) notify(336); });
    } else {
      if (source !== 'retry') notify(335);
      retryTimer = setTimeout(() => choose(locale,'retry'),retryDelay);
      retryDelay = Math.min(30000, retryDelay * 2);
    }
    return result;
  }

  function sync() {
    if (writing || stopped) return;
    const value = comfy();
    if (value===observed && corrupt) {
      let restored;
      try { restored=read(); } catch { return; }
      if (locales.includes(restored)) return choose(restored,'startup');
      if (restored==null && wanted) return choose(wanted,'startup');
    }
    if (value === observed) return;
    observed = value;
    return choose(value,'comfy');
  }
  const onChange = () => queueMicrotask(sync);
  legacy?.addEventListener?.(setting + '.change', onChange);
  const poll = setInterval(sync, 1200);
  async function start() {
    const initial = seq;
    let stored;
    try { stored = read(); } catch { stored = ''; }
    let previous = stored;
    if (!locales.includes(stored)) {
      if (stored != null) display('en', null, 'en');
      try {
        previous = await Promise.race([reserve(), new Promise(resolve => setTimeout(resolve, 1000))]);
      } catch { previous = undefined; }
    }
    if (initial !== seq || stopped) return;
    if (stored!=null && !locales.includes(stored)) {
      corrupt=true;
      wanted=locales.includes(previous)?previous:undefined;
      changed(wanted || 'en');
      notify(335);
      return;
    }
    if (extra.includes(previous)) return choose(previous, 'startup');
    // A basic selection follows ComfyUI, including changes made while the panel was closed.
    return choose(comfy(),'startup');
  }
  return {
    start, choose, sync, get selected() { return wanted; },
    stop() {
      stopped = true; seq++;
      clearInterval(poll); clearTimeout(retryTimer);
      legacy?.removeEventListener?.(setting + '.change', onChange);
      port.stop();
    }
  };
}
