import { useQuery } from '@tanstack/react-query';
import { learnerSummarySchema } from '@upskill/contracts';
import { z } from 'zod';
import { apiFetch, getQueryAbortSignal } from '@/lib/api';
import { keys } from '@/lib/query-keys';

/** The student picker: every learner in the signed-in coach's center. */
export const useLearners = () =>
  useQuery({
    queryKey: keys.learners,
    queryFn: (context) =>
      apiFetch('/students', {
        schema: z.array(learnerSummarySchema),
        signal: getQueryAbortSignal(context),
      }),
  });

export const useLearner = (id: string) =>
  useQuery({
    queryKey: keys.learner(id),
    queryFn: (context) =>
      apiFetch(`/students/${id}`, {
        schema: learnerSummarySchema,
        signal: getQueryAbortSignal(context),
      }),
  });
