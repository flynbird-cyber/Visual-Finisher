// A pack uses the same permanent decimal IDs as the panel. No locale rules.
export function attach({ messages }) {
  // Own keys only. An absent or blank translation leaves the host's English intact.
  function lookup(id) {
    const key = String(id).padStart(3, '0');
    if (!Object.hasOwn(messages, key)) return null;
    const value = messages[key];
    return typeof value === 'string' && value.trim() ? value : null;
  }

  function match(ids) {
    const result = Object.create(null);
    for (const id of ids) {
      const text = lookup(id);
      if (text !== null) result[id] = text;
    }
    return result;
  }

  return Object.freeze({ lookup, match });
}
