import Link from 'next/link';
import { ArrowLeftIcon } from 'lucide-react';
import { apiPage } from '@/lib/api';
import { date, money } from '@/lib/format';
import { PageHeader } from '@/components/page-header';
import { Empty } from '@/components/empty';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { PriceDialog } from './price-dialog';
import { RemoveButton } from './remove-button';
import type { DomainPriceList, Preview } from './types';

export const metadata = { title: 'Domain prices — Konaar Console' };

const kes = (n: number) => `KES ${n.toLocaleString('en-US')}`;

function Customer({ p }: { p: Preview }) {
  return (
    <span className="tabular">
      {money(p.chargeCents / 100)}
      {p.taxCents ? (
        <span className="text-muted-foreground block text-[11px]">+ {money(p.taxCents / 100)} tax</span>
      ) : null}
    </span>
  );
}

export default async function DomainPricesPage() {
  const list = await apiPage<DomainPriceList>('/admin/domain-prices');
  const rates = {
    kesPerUsd: list.kesPerUsd,
    marginMultiplier: list.marginMultiplier,
    taxPercent: list.taxPercent,
  };

  return (
    <>
      <Button variant="ghost" size="sm" asChild className="mb-4 -ml-2">
        <Link href="/platform">
          <ArrowLeftIcon />
          Platform
        </Link>
      </Button>
      <PageHeader
        title="Domain prices"
        description="What HostPinnacle charges per extension, kept by hand as HostPinnacle asked. Extensions listed here are sold through HostPinnacle at these prices; everything else uses Dynadot."
      >
        <PriceDialog rates={rates} trigger="add" />
      </PageHeader>

      <div className="text-muted-foreground mb-4 flex flex-wrap gap-x-6 gap-y-1 text-xs">
        <span>KES {list.kesPerUsd} per dollar</span>
        <span>Domain margin {list.marginMultiplier}×</span>
        <span>
          Domain tax {list.taxPercent}% ·{' '}
          <Link href="/platform" className="underline underline-offset-2">
            change on Platform
          </Link>
        </span>
      </div>

      {list.suggested.length ? (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground text-xs">Not priced yet:</span>
          {list.suggested.map((e) => (
            <PriceDialog key={e} extension={e} rates={rates} trigger="suggest" />
          ))}
        </div>
      ) : null}

      {list.data.length === 0 ? (
        <Empty>No extensions priced yet. Add .co.ke first: it is the one HostPinnacle&rsquo;s API prices wrong.</Empty>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Extension</TableHead>
                  <TableHead className="text-right">HostPinnacle: register</TableHead>
                  <TableHead className="text-right">HostPinnacle: renew</TableHead>
                  <TableHead className="text-right">Customer: register</TableHead>
                  <TableHead className="hidden text-right sm:table-cell">Customer: renew</TableHead>
                  <TableHead className="hidden lg:table-cell">Updated</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.data.map((p) => (
                  <TableRow key={p.extension}>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <span className="font-medium">.{p.extension}</span>
                        {p.active ? null : <Badge variant="secondary">off</Badge>}
                      </div>
                      {p.transferKes ? (
                        <div className="text-muted-foreground text-[11px]">transfer {kes(p.transferKes)}</div>
                      ) : null}
                    </TableCell>
                    <TableCell className="tabular text-right">{kes(p.registrationKes)}</TableCell>
                    <TableCell className="tabular text-right">{kes(p.renewalKes)}</TableCell>
                    <TableCell className="text-right">
                      <Customer p={p.registration} />
                    </TableCell>
                    <TableCell className="hidden text-right sm:table-cell">
                      <Customer p={p.renewal} />
                    </TableCell>
                    <TableCell className="text-muted-foreground hidden text-xs lg:table-cell">
                      {date(p.updatedAt)}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end">
                        <PriceDialog price={p} rates={rates} trigger="edit" />
                        <RemoveButton extension={p.extension} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </>
  );
}
