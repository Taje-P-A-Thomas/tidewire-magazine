// Pure helpers for story search, kept apart from the database query so they can be tested.

/** The words of a search, lower-cased, at most eight. Every one has to appear in a story. */
export const searchWords = (q: string) => q.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 8)

/** An ILIKE pattern that matches the word anywhere, with \, % and _ escaped so they match literally. */
export const likePattern = (w: string) => `%${w.replace(/[\\%_]/g, (c) => `\\${c}`)}%`
