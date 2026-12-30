'use client';

import { useMemo } from 'react';
import type { Alert } from '@/types/api';
import { notDeleted, useDeletedIds } from './deletes';
import { useApi } from './useApi';

/** The person's alerts, without any that are being deleted. */
export function useAlerts() {
  const state = useApi<{ alerts: Alert[] }>('/api/alerts');
  const gone = useDeletedIds();
  const { data } = state;
  return { ...state, data: useMemo(() => data && { alerts: notDeleted(data.alerts, gone) }, [data, gone]) };
}
