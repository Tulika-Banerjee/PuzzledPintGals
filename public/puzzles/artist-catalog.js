let lastRequest = 0;
const resultsByName = new Map();
const wikiHeaders = { 'Api-User-Agent': 'PuzzledPintGals/1.0 (https://github.com/Tulika-Banerjee/PuzzledPintGals)' };

export const artistKey = name => String(name).normalize('NFKD').toLowerCase().replace(/[\p{M}]/gu, '').replace(/[^\p{L}\p{N}]/gu, '');

export function catalogFields(artist, columns) {
  const begin = artist['life-span']?.begin;
  const birthYear = artist.type === 'Person' && /^\d{4}(?:-|$)/.test(begin || '') ? Number(begin.slice(0, 4)) : null;
  const genre = artist.tags?.find(tag => /^(pop|rock|soul|hip hop|r&b|country|jazz|classical|electronic)$/i.test(tag.name))?.name;
  const country = code => /^[A-Z]{2}$/.test(code || '') ? new Intl.DisplayNames(['en'], { type: 'region' }).of(code) : null;
  return [artist.name, [], ...columns.map(label => {
    switch (label) {
      case 'Birth year': return birthYear;
      case 'Birth country': return country(artist['begin-area']?.['iso-3166-1-codes']?.[0]);
      case 'Country':
      case 'Nationality': return country(artist.country);
      case 'Group': return artist.type === 'Group' ? artist.name : null;
      case 'Genre': return genre || null;
      default: return null;
    }
  })];
}

export async function searchArtistCatalog(name) {
  const key = artistKey(name);
  if (resultsByName.has(key)) return resultsByName.get(key);
  const delay = 1100 - (Date.now() - lastRequest);
  if (delay > 0) await new Promise(resolve => setTimeout(resolve, delay));
  lastRequest = Date.now();
  const url = new URL('https://musicbrainz.org/ws/2/artist');
  url.searchParams.set('query', 'artist:' + JSON.stringify(name));
  url.searchParams.set('fmt', 'json');
  url.searchParams.set('limit', '8');
  const { artists = [] } = await read(url).catch(() => ({}));
  const matches = artists.length ? artists : await wikidataArtists(name);
  resultsByName.set(key, matches);
  return matches;
}

async function read(url, headers) {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(5500), credentials: 'omit' });
  if (!response.ok) throw new Error('Artist catalog unavailable');
  return response.json();
}

function wiki(params) {
  const url = new URL('https://www.wikidata.org/w/api.php');
  url.search = new URLSearchParams({ origin: '*', format: 'json', ...params });
  return read(url, wikiHeaders);
}

async function wikidataArtists(name) {
  const { search = [] } = await wiki({ action: 'wbsearchentities', search: name, language: 'en', type: 'item', limit: '10' });
  const matches = search.filter(item => /\b(singer|rapper|musician|vocalist|band|music(?:al)? (?:group|duo|producer|ensemble)|recording artist)\b/i.test(item.description || ''));
  return matches.map(item => {
    const description = item.description || '';
    const birth = description.match(/\bborn (\d{4})\b/i)?.[1];
    const genre = description.match(/\b(hip hop|pop|rock|soul|jazz|classical|country|electronic)(?= (?:music|singer|band|duo|musician))/i)?.[1];
    return {
      id: item.id,
      name: item.label,
      type: /\b(band|duo|ensemble|music(?:al)? group)\b/i.test(description) ? 'Group' : 'Person',
      disambiguation: description,
      'life-span': birth ? { begin: birth } : undefined,
      tags: genre ? [{ name: genre }] : [],
    };
  });
}
