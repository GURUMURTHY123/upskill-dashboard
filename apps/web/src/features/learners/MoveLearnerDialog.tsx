import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/features/auth/AuthProvider';
import { errorMessage } from '@/lib/api';
import { useCenters, useMoveLearner } from './move';

/** Confirm a move to another center, saying plainly what goes with the learner and what stays. */
export function MoveLearnerDialog({
  studentId,
  name,
  onClose,
}: {
  studentId: string;
  name: string;
  onClose: () => void;
}) {
  const { coach } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const centers = useCenters(true);
  const move = useMoveLearner(studentId);
  const [toCenterId, setToCenterId] = useState('');

  const here = coach?.center.name ?? 'this center';
  const options = (centers.data ?? []).filter((c) => c.id !== coach?.center.id);
  const firstName = name.split(' ')[0];

  const confirm = () =>
    move.mutate(toCenterId, {
      onSuccess: (result) => {
        toast.notify(`${name} moved to ${result.toCenterName}`);
        onClose();
        navigate('/learners');
      },
    });

  return (
    <Dialog
      title={`Move ${name}`}
      busy={move.isPending}
      onClose={onClose}
      description={
        <>
          <p>
            {firstName}&apos;s courses, lesson progress, activity, goals and earned skills move with
            them, unchanged.
          </p>
          <p className="mt-2">
            Your check-in notes stay in {here}. After the move, {firstName} leaves your list.
          </p>
        </>
      }
      footer={
        <>
          <Button onClick={onClose} disabled={move.isPending}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={confirm}
            disabled={!toCenterId}
            loading={move.isPending}
          >
            Move {name}
          </Button>
        </>
      }
    >
      <label htmlFor={`move-${studentId}`} className="mb-1.5 block text-sm font-medium text-ink">
        New center
      </label>
      <select
        id={`move-${studentId}`}
        value={toCenterId}
        onChange={(event) => setToCenterId(event.target.value)}
        disabled={move.isPending}
        className="block min-h-11 w-full rounded-xl border border-line-strong bg-surface px-3 text-base"
      >
        <option value="">{centers.isPending ? 'Loading centers…' : 'Choose a center'}</option>
        {options.map((center) => (
          <option key={center.id} value={center.id}>
            {center.name}
          </option>
        ))}
      </select>
      {centers.isError && (
        <p className="mt-2 text-sm font-medium text-danger-ink">{errorMessage(centers.error)}</p>
      )}
      {move.isError && (
        <p role="alert" className="mt-3 text-sm font-medium text-danger-ink">
          {errorMessage(move.error)}
        </p>
      )}
    </Dialog>
  );
}
