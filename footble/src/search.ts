// Name search shared by the guess box and the challenge dialogs.
// Matching ignores case, accents and special letters, so "odegaard" finds "Ødegaard"
// and "altintop" finds "Altıntop", while names are still shown as they are written.

// Letters that do not decompose into a base letter + accent under NFD.
const SPECIAL_LETTERS: Record<string, string> = {
  ø: 'o',
  ł: 'l',
  ı: 'i',
  ß: 'ss',
  æ: 'ae',
  œ: 'oe',
  đ: 'd',
  ð: 'd',
  þ: 'th'
}

const cache = new Map<string, string>()

export function normalize(text: string): string {
  let key = cache.get(text)
  if (key === undefined) {
    key = text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[øłıßæœđðþ]/g, c => SPECIAL_LETTERS[c])
      .replace(/[^a-z0-9 ]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    cache.set(text, key)
  }
  return key
}

/**
 * Items whose name contains the query, best matches first: names starting with it,
 * then names with a word starting with it, then anywhere in the name.
 */
export function searchByName<T extends { name: string }>(
  items: T[],
  query: string,
  limit = 20
): T[] {
  const q = normalize(query)
  if (!q) return []
  const ranked: [number, T][] = []
  for (const item of items) {
    const name = normalize(item.name)
    const at = name.indexOf(q)
    if (at === -1) continue
    const rank = at === 0 ? 0 : name.includes(` ${q}`) ? 1 : 2
    ranked.push([rank, item])
  }
  return ranked
    .sort((a, b) => a[0] - b[0] || a[1].name.localeCompare(b[1].name))
    .slice(0, limit)
    .map(([, item]) => item)
}
