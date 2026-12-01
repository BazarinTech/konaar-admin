/** The filters a page was loaded with, carried into "Load more". */
export function promptQuery(filters: { q?: string; kind?: string }, cursor?: string) {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.kind) params.set('kind', filters.kind);
  if (cursor) params.set('cursor', cursor);
  const s = params.toString();
  return `/admin/ai/prompts${s ? `?${s}` : ''}`;
}
