import Link from 'next/link';
import { SearchIcon } from 'lucide-react';
import { apiPage } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { Empty } from '@/components/empty';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { PromptKind, PromptPage } from './actions';
import { promptQuery } from './query';
import { PromptFeed } from './prompt-feed';

export const metadata = { title: 'Prompts — Konaar Console' };
export const dynamic = 'force-dynamic';

const FILTERS: { kind?: PromptKind; label: string }[] = [
  { label: 'All' },
  { kind: 'build', label: 'Builds' },
  { kind: 'plan', label: 'Plans' },
  { kind: 'chat', label: 'Replies' },
  { kind: 'refused', label: 'Refused' },
];

/**
 * What people ask the builder, and what became of it: a reply, a plan, a
 * build, or a refusal. Customers' own words, so every view is in the admin
 * log.
 */
export default async function PromptsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; kind?: string }>;
}) {
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 200) || undefined;
  const kind = FILTERS.some((f) => f.kind === sp.kind) ? sp.kind : undefined;
  const filters = { q, kind };
  const page = await apiPage<PromptPage>(promptQuery(filters));

  const href = (k?: string) => ({
    pathname: '/prompts' as const,
    query: { ...(q ? { q } : {}), ...(k ? { kind: k } : {}) },
  });

  return (
    <>
      <PageHeader
        title="Prompts"
        description="Every message people send the builder, newest first, with what it became. Refused requests are the ones the builder declined as harmful."
      />

      <div className="mb-4 flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => {
            const active = (f.kind ?? undefined) === kind;
            const count = f.kind ? page.summary[f.kind] : undefined;
            return (
              <Button key={f.label} variant={active ? 'default' : 'outline'} size="sm" asChild>
                <Link href={href(f.kind)} className={cn(active && 'pointer-events-none')}>
                  {f.label}
                  {count !== undefined ? (
                    <span className="text-xs opacity-70" title="Last 24 hours">
                      {count}
                    </span>
                  ) : null}
                </Link>
              </Button>
            );
          })}
        </div>
        <form action="/prompts" className="flex max-w-md gap-2">
          {kind ? <input type="hidden" name="kind" value={kind} /> : null}
          <Input name="q" defaultValue={q} placeholder="Search prompts or email" aria-label="Search prompts or email" />
          <Button type="submit" variant="outline" size="sm">
            <SearchIcon />
            Search
          </Button>
        </form>
        <p className="text-muted-foreground text-xs">Counts beside each filter cover the last 24 hours.</p>
      </div>

      {page.data.length === 0 ? (
        <Empty>{q || kind ? 'No prompts match.' : 'No prompts yet.'}</Empty>
      ) : (
        <PromptFeed key={`${q ?? ''}|${kind ?? ''}`} initial={page} filters={filters} />
      )}
    </>
  );
}
