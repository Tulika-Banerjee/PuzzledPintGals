export const MAX_CAPTION_LENGTH = 80;
export const CAPTIONS_FILE = 'data/memory-captions.json';

export function readCaptionOverrides(friend) {
  try {
    const saved = JSON.parse(localStorage.getItem(`pint:memory-captions:${friend}`));
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) return saved;
  } catch {}
  return {};
}
