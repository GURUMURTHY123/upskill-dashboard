import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { checkInSchema, type CheckIn, type CreateCheckInRequest } from '@upskill/contracts';
import { z } from 'zod';
import { apiFetch } from '@/lib/api';
import { keys } from '@/lib/query-keys';

export const useCheckIns = (studentId: string) =>
  useQuery({
    queryKey: keys.checkIns(studentId),
    queryFn: ({ signal }) =>
      apiFetch(`/students/${studentId}/check-ins`, { schema: z.array(checkInSchema), signal }),
  });

export function useCreateCheckIn(studentId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCheckInRequest) =>
      apiFetch(`/students/${studentId}/check-ins`, {
        method: 'POST',
        body: input,
        schema: checkInSchema,
      }),
    onSuccess: (created) => {
      queryClient.setQueryData<CheckIn[]>(keys.checkIns(studentId), (current) => [
        created,
        ...(current ?? []),
      ]);
      // The queue shows each learner's latest note.
      void queryClient.invalidateQueries({ queryKey: keys.riskQueue });
    },
  });
}
