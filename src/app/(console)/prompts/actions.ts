'use server';

import { api } from '@/lib/api';
import { promptQuery } from './query';

export type PromptKind = 'build' | 'plan' | 'chat' | 'refused';

export interface PromptEntry {
  id: string;
  createdAt: string;
  prompt: string;
  user: { id: string; email: string | null; name: string | null } | null;
  workspace: { id: string; name: string };
  projectName: string | null;
  run: {
    id: string;
    kind: PromptKind | null;
    status: string | null;
    creditsSpent: string;
    errorCode: string | null;
  } | null;
}

export interface PromptPage {
  data: PromptEntry[];
  pageInfo: { nextCursor: string | null; hasMore: boolean };
  summary: Record<PromptKind, number>;
}

export async function loadPrompts(
  filters: { q?: string; kind?: string },
  cursor: string,
): Promise<PromptPage | null> {
  try {
    return await api<PromptPage>(promptQuery(filters, cursor));
  } catch {
    return null;
  }
}
