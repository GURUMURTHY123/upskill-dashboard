import { useQuery } from '@tanstack/react-query';
import { learnerSummarySchema } from '@upskill/contracts';
import { z } from 'zod';
import { apiFetch } from '@/lib/api';
import { keys } from '@/lib/query-keys';

/** The student picker: every learner in the signed-in coach's center. */
export const useLearners = () =>
  useQuery({
    queryKey: keys.learners,
    queryFn: ({ signal }) =>
      apiFetch('/students', { schema: z.array(learnerSummarySchema), signal }),
  });

export const useLearner = (id: string) =>
  useQuery({
    queryKey: keys.learner(id),
    queryFn: ({ signal }) => apiFetch(`/students/${id}`, { schema: learnerSummarySchema, signal }),
  });
