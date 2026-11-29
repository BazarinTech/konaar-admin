'use client';

import { useTransition } from 'react';
import { toast } from 'sonner';
import { Trash2Icon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { removeDomainPrice } from './actions';

export function RemoveButton({ extension }: { extension: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={`Remove .${extension}`}
      disabled={pending}
      onClick={() => {
        if (!window.confirm(`Stop pricing .${extension} by hand? It goes back to the API's prices.`)) return;
        start(async () => {
          const result = await removeDomainPrice(extension);
          if (result.error) toast.error(result.error);
          else toast.success(result.message ?? 'Removed.');
        });
      }}
    >
      <Trash2Icon />
    </Button>
  );
}
