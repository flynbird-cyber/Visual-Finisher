// Host-side selection and display. Only the chosen frame is imported.
import { buttonId } from './buttons.mjs';

// A superseded request must finish even if a pending import cannot be aborted.
async function bounded(task, controller, ms) {
  const { signal } = controller;
  signal.throwIfAborted();
  let cancel;
  const aborted = new Promise((_, reject) => {
    cancel = () => reject(signal.reason);
    signal.addEventListener('abort', cancel, { once: true });
  });
  const timer = setTimeout(() => controller.abort(new Error('timeout')), ms);
  try { return await Promise.race([task(), aborted]); }
  finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', cancel);
  }
}

export function createLanguagePort(catalog, {
  english, onState = () => {}, timeoutMs = 10000,
  root = new URL('./', import.meta.url), loadFrame = url => import(url.href), readFile
} = {}) {
  const ids = Object.keys(english);
  const recoveries=new Map();
  const groups = new Map();
  for (const group of ['basic', 'extra']) {
    for (const [locale] of catalog[group]) {
      if (groups.has(locale)) throw new Error('Duplicate locale');
      groups.set(locale, group);
    }
  }

  let state = Object.freeze({ status: 'idle', choice: null });
  let displayed = english;
  let selection, pendingHelp, readHelp;

  function text(id) {
    const key = String(id).padStart(3, '0');
    return Object.hasOwn(english, key) ? displayed[key] : null;
  }

  // The caller supplies the caption span for composite buttons, null for icon buttons.
  // Never replace children, icons, event listeners or user-entered values.
  function label(button, id, caption = button) {
    const key = String(id).padStart(3, '0');
    const value = text(key);
    if (value === null || caption?.childElementCount) return false;
    button.dataset.vfId = buttonId[key] ?? key;
    button.dataset.vfLabelId = key;
    if (caption === null) {
      button.title = value;
      button.setAttribute('aria-label', value);
    } else {
      caption.textContent = value;
    }
    return true;
  }

  function report(status, choice, reason) {
    const next = Object.freeze({ status, choice, reason });
    state = next;
    onState(next);
    return next;
  }

  function detach() {
    selection?.abort();
    pendingHelp?.abort();
    selection = pendingHelp = readHelp = undefined;
  }

  async function prepare(group, locale, signal) {
    // Only invalidate a failed module import. Successful switches reuse stateless code.
    const url=new URL(group+'/frame.mjs',root);
    if (recoveries.has(group)) url.searchParams.set('retry',recoveries.get(group));
    const frame = await loadFrame(url);
    signal.throwIfAborted();
    const pack = await frame.openPack({ locale }, { readFile, signal });
    signal.throwIfAborted();
    let labels;
    try { labels = pack.engine.match(ids); }
    catch { throw new Error('engine'); }
    if (!labels || typeof labels !== 'object' || Array.isArray(labels) ||
        Object.entries(labels).some(([id, value]) => !Object.hasOwn(english, id) ||
          typeof value !== 'string' || !value.trim())) throw new Error('engine');
    const slots=text=>(text.match(/\{\d+\}/g)||[]).sort().join(',');
    if (Object.entries(labels).some(([id,value])=>slots(value)!==slots(english[id]))) throw new Error('map');
    return { labels: Object.freeze({ ...english, ...labels }), help: pack.help };
  }

  async function select(group, locale) {
    detach();
    const choice = Object.freeze({ group, locale });
    if (typeof locale !== 'string' || !groups.has(locale) || groups.get(locale) !== group) {
      displayed = english;
      return report('fallback', choice, 'unknown-locale');
    }
    // Keep only the last complete set of captions while the new pack loads.
    const request = new AbortController();
    selection = request;
    report('starting', choice);
    let next;
    try {
      next = await bounded(() => prepare(group, locale, request.signal), request, timeoutMs);
    } catch (error) {
      if (selection !== request) return { status: 'cancelled' };
      selection = undefined;
      displayed = english;
      const reason = ['map', 'engine', 'timeout', 'invalid-pack'].includes(error?.message)
        ? error.message : 'frame';
      if (reason==='engine' || reason==='frame') recoveries.set(group,(recoveries.get(group)??0)+1);
      return report('fallback', choice, reason);
    }
    if (selection !== request) return { status: 'cancelled' };
    selection = undefined;
    displayed = next.labels;
    readHelp = next.help;
    return report('ready', choice);
  }

  async function help(key) {
    pendingHelp?.abort();
    if (!readHelp) return { status: 'unavailable' };
    const request = new AbortController();
    pendingHelp = request;
    let value;
    try { value = await bounded(() => readHelp(key, request.signal), request, timeoutMs); }
    catch { value = null; }
    if (pendingHelp !== request) return { status: 'cancelled' };
    pendingHelp = undefined;
    return typeof value === 'string' && value.trim()
      ? { status: 'ready', text: value } : { status: 'missing' };
  }

  return Object.freeze({
    get state() { return state; },
    select, text, label, help,
    retry() {
      if (state.status === 'fallback') return select(state.choice.group, state.choice.locale);
    },
    stop() {
      detach();
      displayed = english;
      report('idle', null);
    }
  });
}
