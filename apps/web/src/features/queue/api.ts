import { useQuery } from '@tanstack/react-query';
import { riskQueueSchema } from '@upskill/contracts';
import { apiFetch } from '@/lib/api';
import { keys } from '@/lib/query-keys';

export const useRiskQueue = () =>
  useQuery({
    queryKey: keys.riskQueue,
    queryFn: ({ signal }) => apiFetch('/risk-queue', { schema: riskQueueSchema, signal }),
  });
