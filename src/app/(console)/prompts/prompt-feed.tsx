'use client';

import { loadPrompts, type PromptEntry, type PromptKind, type PromptPage } from './actions';
import { LoadMoreButton, useLoadMore } from '@/components/load-more';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ago, dateTime } from '@/lib/format';

const KIND: Record<PromptKind, { label: string; variant: 'default' | 'secondary' | 'success' | 'destructive' | 'outline' }> = {
  build: { label: 'Build', variant: 'success' },
  plan: { label: 'Plan', variant: 'secondary' },
  chat: { label: 'Reply', variant: 'outline' },
  refused: { label: 'Refused', variant: 'destructive' },
};

export function PromptFeed({
  initial,
  filters,
}: {
  initial: PromptPage;
  filters: { q?: string; kind?: string };
}) {
  const { rows, cursor, pending, failed, loadMore } = useLoadMore<PromptEntry>(
    initial,
    (next) => loadPrompts(filters, next),
  );

  return (
    <>
      <Card>
        <CardContent className="flex flex-col divide-y p-0">
          {rows.map((entry) => {
            const kind = entry.run?.kind ? KIND[entry.run.kind] : null;
            return (
              <div key={entry.id} className="flex flex-col gap-2 px-4 py-3 sm:px-5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {kind ? <Badge variant={kind.variant}>{kind.label}</Badge> : null}
                  {entry.run?.status && entry.run.status !== 'ready' ? (
                    <Badge variant={entry.run.status === 'failed' ? 'warning' : 'outline'}>
                      {entry.run.status}
                    </Badge>
                  ) : null}
                  <span className="font-medium">{entry.user?.email ?? 'unknown user'}</span>
                  <span className="text-muted-foreground">
                    {entry.workspace.name}
                    {entry.projectName ? ` · ${entry.projectName}` : ''}
                  </span>
                  <span className="text-muted-foreground ml-auto" title={dateTime(entry.createdAt)}>
                    {ago(entry.createdAt)}
                  </span>
                </div>
                <p className="line-clamp-6 text-sm break-words whitespace-pre-wrap">{entry.prompt}</p>
                {entry.run ? (
                  <p className="text-muted-foreground text-xs">
                    {credits(entry.run.creditsSpent)} credits
                    {entry.run.errorCode ? ` · ${entry.run.errorCode}` : ''}
                    <span className="ml-2 font-mono">{entry.run.id}</span>
                  </p>
                ) : null}
              </div>
            );
          })}
        </CardContent>
      </Card>

      <LoadMoreButton
        hasMore={cursor.hasMore}
        pending={pending}
        failed={failed}
        onClick={loadMore}
        shown={rows.length}
      />
    </>
  );
}

/**
 * Credits as text. Tolerates the older object form ({ balance }) so the page
 * survives a console deployed before the API it reads.
 */
function credits(value: unknown): string {
  const n =
    typeof value === 'number'
      ? value
      : typeof value === 'object' && value !== null && 'balance' in value
        ? Number((value as { balance: unknown }).balance)
        : Number(value);
  return Number.isFinite(n) ? n.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '—';
}
