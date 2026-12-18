import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { centerSchema, transferResponseSchema } from '@upskill/contracts';
import { z } from 'zod';
import { apiFetch, getQueryAbortSignal } from '@/lib/api';
import { keys } from '@/lib/query-keys';

/** Every center; the move dialog leaves out the coach's own. Loaded only while the dialog is open. */
export const useCenters = (enabled: boolean) =>
  useQuery({
    queryKey: keys.centers,
    enabled,
    staleTime: 5 * 60_000,
    queryFn: (context) =>
      apiFetch('/centers', {
        schema: z.array(centerSchema),
        signal: getQueryAbortSignal(context),
      }),
  });

/**
 * Move a learner to another center. Only the membership changes on the server; their courses,
 * progress and activity go with them. Afterwards this coach can no longer see them, so their
 * cached data is dropped and the list and queue are refreshed.
 */
export function useMoveLearner(studentId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (toCenterId: string) =>
      apiFetch(`/students/${studentId}/transfer`, {
        method: 'POST',
        body: { toCenterId },
        schema: transferResponseSchema,
      }),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: keys.learner(studentId) });
      void queryClient.invalidateQueries({ queryKey: keys.learners });
      void queryClient.invalidateQueries({ queryKey: keys.riskQueue });
    },
  });
}
