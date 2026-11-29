'use client';

import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { PencilIcon, PlusIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Spinner } from '@/components/ui/spinner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { money } from '@/lib/format';
import { Field } from '../rule-fields';
import { saveDomainPrice } from './actions';
import type { DomainPrice } from './types';

interface Rates {
  kesPerUsd: number;
  marginMultiplier: number;
  taxPercent: number;
}

/** What a customer pays for a cost in shillings, the way the API works it out. */
function customerPrice(kes: number, r: Rates) {
  const cost = Math.ceil((kes / r.kesPerUsd) * 100);
  const charge = Math.ceil(cost * r.marginMultiplier);
  const tax = r.taxPercent > 0 ? Math.ceil((charge * r.taxPercent) / 100) : 0;
  return { cost, charge, tax };
}

const whole = (v: string) => {
  const n = Number(v.replace(/[, ]/g, ''));
  return Number.isInteger(n) && n > 0 ? n : null;
};

/**
 * Adding or changing one extension. The customer's price is worked out as you
 * type, so a slip of a zero shows up before it is saved.
 */
export function PriceDialog({
  price,
  extension: preset,
  rates,
  trigger,
}: {
  price?: DomainPrice;
  /** A suggested extension to start a new row with. */
  extension?: string;
  rates: Rates;
  trigger?: 'add' | 'edit' | 'suggest';
}) {
  const [open, setOpen] = useState(false);
  const [extension, setExtension] = useState(price?.extension ?? preset ?? '');
  const [registration, setRegistration] = useState(price ? String(price.registrationKes) : '');
  const [renewal, setRenewal] = useState(price ? String(price.renewalKes) : '');
  const [transfer, setTransfer] = useState(price?.transferKes ? String(price.transferKes) : '');
  const [active, setActive] = useState(price?.active ?? true);
  const [pending, start] = useTransition();

  const reg = whole(registration);
  const ren = whole(renewal);
  const ext = extension.trim().toLowerCase().replace(/^\.+/, '');
  const valid = Boolean(ext) && reg !== null && ren !== null && (transfer === '' || whole(transfer) !== null);

  const save = () =>
    start(async () => {
      const result = await saveDomainPrice(ext, {
        registrationKes: reg!,
        renewalKes: ren!,
        transferKes: transfer === '' ? null : whole(transfer),
        active,
      });
      if (result.error) toast.error(result.error);
      else {
        toast.success(result.message ?? 'Saved.');
        setOpen(false);
      }
    });

  const preview = (kes: number | null, label: string) => {
    if (kes === null) return null;
    const p = customerPrice(kes, rates);
    return (
      <div className="flex items-baseline justify-between gap-3 text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="tabular">
          cost {money(p.cost / 100)} → customer pays <span className="font-medium">{money(p.charge / 100)}</span>
          {p.tax ? <span className="text-muted-foreground"> + {money(p.tax / 100)} tax</span> : null}
        </span>
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger === 'edit' ? (
          <Button variant="ghost" size="icon" aria-label={`Edit .${price?.extension}`}>
            <PencilIcon />
          </Button>
        ) : trigger === 'suggest' ? (
          <Button variant="outline" size="sm">
            <PlusIcon />.{preset}
          </Button>
        ) : (
          <Button size="sm">
            <PlusIcon />
            Add extension
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{price ? `.${price.extension}` : 'Price an extension'}</DialogTitle>
          <DialogDescription>
            What HostPinnacle charges you, in shillings, from their price list. Konaar adds your domain margin
            ({rates.marginMultiplier}×) and converts at KES {rates.kesPerUsd} per dollar.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          {price ? null : (
            <Field label="Extension">
              <Input
                value={extension}
                onChange={(e) => setExtension(e.target.value)}
                placeholder="co.ke"
                autoFocus
              />
            </Field>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Register, first year (KES)">
              <Input inputMode="numeric" value={registration} onChange={(e) => setRegistration(e.target.value)} placeholder="250" />
            </Field>
            <Field label="Renew, per year (KES)">
              <Input inputMode="numeric" value={renewal} onChange={(e) => setRenewal(e.target.value)} placeholder="1200" />
            </Field>
          </div>
          <Field label="Transfer in (KES), optional" hint="Leave empty if transfers are not offered.">
            <Input inputMode="numeric" value={transfer} onChange={(e) => setTransfer(e.target.value)} placeholder="250" />
          </Field>
          <label className="flex items-center justify-between gap-3 text-sm">
            <span>
              Selling
              <span className="text-muted-foreground block text-xs">
                Off keeps the price but stops selling .{ext || 'this'} through this list.
              </span>
            </span>
            <Switch checked={active} onCheckedChange={setActive} />
          </label>

          {reg !== null || ren !== null ? (
            <div className="bg-muted/40 grid gap-1.5 rounded-lg p-3">
              {preview(reg, 'Register')}
              {preview(ren, 'Renew')}
              {reg !== null && ren !== null ? (
                <p className="text-muted-foreground pt-1 text-[11px]">
                  Longer terms are priced at the higher of the two for every year.
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button onClick={save} disabled={!valid || pending}>
            {pending ? <Spinner /> : null}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
