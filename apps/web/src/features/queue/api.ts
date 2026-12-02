import { useQuery } from '@tanstack/react-query';
import { riskQueueSchema } from '@upskill/contracts';
import { apiFetch, getQueryAbortSignal } from '@/lib/api';
import { keys } from '@/lib/query-keys';

export const useRiskQueue = () =>
  useQuery({
    queryKey: keys.riskQueue,
    queryFn: (context) =>
      apiFetch('/risk-queue', { schema: riskQueueSchema, signal: getQueryAbortSignal(context) }),
  });
