// Stateless module. All pack data belongs to the current call.
// This file is staged unchanged in each module, beside its own engine.
const here = new URL('./', import.meta.url);

const read = async (url, signal) => {
  const response = await fetch(url, { signal, mode: 'same-origin', redirect: 'error', cache: 'no-store' });
  if (!response.ok) throw new Error('Missing resource');
  return response;
};

export function isLocale(value) {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9-]+$/.test(value)) return false;
  try { return Intl.getCanonicalLocales(value)[0] === value; }
  catch { return false; }
}

// 001..999, 1000 and beyond. No two spellings of the same number.
export function isMessageId(value) {
  return typeof value === 'string' && value !== '000' && /^(?:[0-9]{3}|[1-9][0-9]{3,})$/.test(value);
}

export function isFeatureKey(value) {
  if (isMessageId(value)) return true;
  return typeof value === 'string' && /^[a-zA-Z][a-zA-Z0-9_-]*(?:\.[a-zA-Z0-9_-]+)*$/.test(value);
}

// Future help-only use needs no translation engine and reads no UI dictionary.
// A pack stays together when moved between modules. No file paths from the UI.
export async function openPack({ locale, role = 'language', useBasicPack = false }, {
  readFile = read, loadEngine = () => import(new URL('engine.mjs'+new URL(import.meta.url).search,here).href), signal
} = {}) {
  if (!isLocale(locale) || !['language', 'help'].includes(role)) throw new Error('invalid-pack');
  // If extra becomes the help service, the migrated pack already lives in basic.
  if (useBasicPack && role !== 'help') throw new Error('invalid-pack');
  const base = useBasicPack ? new URL('../basic/', here) : here;
  const root = new URL('packs/' + locale + '/', base);
  let engine;
  if (role === 'language') {
    let messages;
    try {
      signal?.throwIfAborted();
      messages = await (await readFile(new URL('ui.json', root), signal)).json();
      if (!messages || typeof messages !== 'object' || Array.isArray(messages) ||
          !Object.keys(messages).length || !Object.keys(messages).every(isMessageId) ||
          Object.values(messages).some(text => typeof text !== 'string')) throw new Error();
    } catch { throw new Error('map'); }
    try {
      signal?.throwIfAborted();
      const module = await loadEngine();
      signal?.throwIfAborted();
      engine = module.attach({ locale, messages });
      if (typeof engine?.match !== 'function') throw new Error();
    } catch { throw new Error('engine'); }
  }

  return { engine, help: helpReader(root, readFile) };
}

// The retained help function has no reference to the dictionary or engine.
function helpReader(root, readFile) {
  return async (key, signal) => {
    if (!isFeatureKey(key)) return null;
    try {
      const file = await readFile(new URL('help/' + key + '.txt', root), signal);
      const text = await file.text();
      return text.trim() ? text : null;
    } catch { return null; }
  };
}
