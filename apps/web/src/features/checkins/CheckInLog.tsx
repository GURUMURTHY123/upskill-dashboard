import { createCheckInRequestSchema, type CheckIn, type CheckInKind } from '@upskill/contracts';
import { MessageSquare, Phone, Send, BellRing } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, SectionHeader } from '@/components/ui/Card';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { errorMessage } from '@/lib/api';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/format';
import { useCheckIns, useCreateCheckIn } from './api';

const KINDS: Array<{ value: CheckInKind; label: string; Icon: typeof Phone }> = [
  { value: 'note', label: 'Note', Icon: MessageSquare },
  { value: 'nudge', label: 'Nudge', Icon: BellRing },
  { value: 'call', label: 'Call', Icon: Phone },
];
const MAX = 1000;

function CheckInForm({ studentId, autoFocus }: { studentId: string; autoFocus: boolean }) {
  const create = useCreateCheckIn(studentId);
  const { notify } = useToast();
  const [kind, setKind] = useState<CheckInKind>('note');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (autoFocus) {
      ref.current?.focus();
      ref.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [autoFocus]);

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const parsed = createCheckInRequestSchema.safeParse({ kind, note });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check the note and try again.');
      return;
    }
    create.mutate(parsed.data, {
      onSuccess: () => {
        setNote('');
        notify('Check-in saved');
      },
      onError: (e) => setError(errorMessage(e)),
    });
  }

  return (
    <form onSubmit={submit} className="space-y-3" aria-label="Log a check-in">
      <fieldset>
        <legend className="sr-only">Type of check-in</legend>
        <div className="inline-flex rounded-xl bg-surface-sunken p-1">
          {KINDS.map(({ value, label, Icon }) => (
            <label
              key={value}
              className={cn(
                'inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-sm font-medium',
                kind === value ? 'bg-surface text-ink shadow-card' : 'text-ink-muted',
              )}
            >
              <input
                type="radio"
                name="kind"
                value={value}
                checked={kind === value}
                onChange={() => setKind(value)}
                className="sr-only"
              />
              <Icon className="size-4" aria-hidden />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor={`note-${studentId}`} className="sr-only">
          What happened?
        </label>
        <textarea
          id={`note-${studentId}`}
          ref={ref}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          maxLength={MAX}
          placeholder="What happened, and what did you agree?"
          className="block w-full resize-y rounded-xl border border-line-strong bg-surface px-3 py-2.5 text-base"
        />
        <div className="mt-1 flex items-center justify-between text-xs text-ink-muted">
          <span
            role={error ? 'alert' : undefined}
            className={error ? 'font-medium text-danger-ink' : ''}
          >
            {error ?? 'Only coaches in your center can see this.'}
          </span>
          <span className="tabular">
            {note.length}/{MAX}
          </span>
        </div>
      </div>

      <Button
        type="submit"
        variant="primary"
        size="sm"
        loading={create.isPending}
        disabled={note.trim().length === 0}
        icon={<Send className="size-4" aria-hidden />}
      >
        Save check-in
      </Button>
    </form>
  );
}

function CheckInItem({ item }: { item: CheckIn }) {
  const meta = KINDS.find((k) => k.value === item.kind)!;
  return (
    <li className="animate-rise rounded-xl bg-surface-sunken p-3">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <Badge tone="brand" icon={<meta.Icon className="size-3.5" aria-hidden />}>
          {meta.label}
        </Badge>
        <span className="tabular text-xs text-ink-muted">
          {item.coach.name} · {formatDateTime(item.createdAt)}
        </span>
      </div>
      <p className="whitespace-pre-wrap text-sm text-ink-soft">{item.note}</p>
    </li>
  );
}

export function CheckInLog({
  studentId,
  autoFocus = false,
}: {
  studentId: string;
  autoFocus?: boolean;
}) {
  const { data, isPending, error, refetch } = useCheckIns(studentId);
  return (
    <Card aria-labelledby="check-ins" id="check-ins">
      <SectionHeader
        id="check-ins"
        title="Coach check-ins"
        description="What you tried, and what happened."
      />
      <CheckInForm studentId={studentId} autoFocus={autoFocus} />

      <div className="mt-5">
        {isPending && <SkeletonCard lines={2} />}
        {error && (
          <ErrorState
            error={error}
            onRetry={() => void refetch()}
            title="Could not load check-ins"
          />
        )}
        {data && data.length === 0 && (
          <EmptyState
            icon={<MessageSquare className="size-5" aria-hidden />}
            title="No check-ins yet"
            description="Your notes and nudges for this learner will be listed here."
          />
        )}
        {data && data.length > 0 && (
          <ul className="space-y-2" aria-label="Check-in history">
            {data.map((item) => (
              <CheckInItem key={item.id} item={item} />
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
