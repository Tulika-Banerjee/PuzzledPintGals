const memory = new Map();

export function puzzleProgress(slug, day) {
  const key = 'adv:' + slug + ':day:' + day;
  function load() {
    if (memory.has(key)) return memory.get(key);
    try {
      const data = JSON.parse(localStorage.getItem(key));
      return data && typeof data === 'object' ? data : {};
    } catch {
      return {};
    }
  }
  return {
    read: (name, fallback) => load()[name] ?? fallback,
    write(name, value) {
      const data = { ...load(), [name]: value };
      try {
        localStorage.setItem(key, JSON.stringify(data));
        memory.delete(key);
      } catch {
        memory.set(key, data);
      }
    },
    clear() {
      memory.delete(key);
      try { localStorage.removeItem(key); } catch {}
    },
  };
}
