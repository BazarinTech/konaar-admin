'use server';

import { revalidatePath } from 'next/cache';
import { api, ApiError } from '@/lib/api';
import type { ActionResult } from '../actions';

const PAGE = '/platform/domains';

function failed(err: unknown): ActionResult {
  return {
    error:
      err instanceof ApiError ? err.message : 'That did not go through. Try again.',
  };
}

export async function saveDomainPrice(
  extension: string,
  input: {
    registrationKes: number;
    renewalKes: number;
    transferKes: number | null;
    active: boolean;
  },
): Promise<ActionResult> {
  try {
    await api(`/admin/domain-prices/${encodeURIComponent(extension)}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  } catch (err) {
    return failed(err);
  }
  revalidatePath(PAGE);
  return { ok: true, message: `.${extension} saved. Searches use it within a few minutes.` };
}

export async function removeDomainPrice(extension: string): Promise<ActionResult> {
  try {
    await api(`/admin/domain-prices/${encodeURIComponent(extension)}`, {
      method: 'DELETE',
    });
  } catch (err) {
    return failed(err);
  }
  revalidatePath(PAGE);
  return {
    ok: true,
    message: `.${extension} removed. It goes back to HostPinnacle's API prices, or Dynadot where Dynadot sells it.`,
  };
}
