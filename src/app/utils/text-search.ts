import { SEARCH_TERM_SYNONYMS } from '../services/cbs-api.service';

/** True when every word of the query (or a synonym of it) occurs in the text. */
export function matchesQuery(text: string, query: string): boolean {
  const haystack = text.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => [term, ...(SEARCH_TERM_SYNONYMS[term] ?? [])].some((v) => haystack.includes(v)));
}
