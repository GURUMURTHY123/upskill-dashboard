import { X } from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

const FOCUSABLE =
  'button:not([disabled]), select:not([disabled]), input:not([disabled]), textarea:not([disabled]), a[href]';

interface Props {
  title: string;
  description?: ReactNode;
  onClose: () => void;
  /** While true, Escape, the backdrop and the close button do nothing (a request is in flight). */
  busy?: boolean;
  footer?: ReactNode;
  children?: ReactNode;
}

/**
 * A modal dialog. Not the native <dialog>: the test environment (jsdom) cannot open one, and
 * this needs only a few behaviours: focus moves in and comes back on close, Tab stays inside,
 * Escape and the backdrop close it.
 */
export function Dialog({ title, description, onClose, busy = false, footer, children }: Props) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  // The keydown listener is attached once; these refs let it see the latest props.
  const closeRef = useRef(onClose);
  const busyRef = useRef(busy);
  useLayoutEffect(() => {
    closeRef.current = onClose;
    busyRef.current = busy;
  });

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const first = panel.current?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busyRef.current) closeRef.current();
      if (event.key !== 'Tab' || !panel.current) return;
      const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (items.length === 0) return;
      const [head, tail] = [items[0]!, items[items.length - 1]!];
      if (event.shiftKey && document.activeElement === head) {
        event.preventDefault();
        tail.focus();
      } else if (!event.shiftKey && document.activeElement === tail) {
        event.preventDefault();
        head.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus();
    };
  }, []);

  return createPortal(
    <div className="fixed inset-0 z-40 flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 bg-ink/40" aria-hidden onClick={() => !busy && onClose()} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-md rounded-card border border-line bg-surface-raised p-5 shadow-card animate-rise"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="text-lg font-semibold tracking-tight text-ink">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close"
            className="-m-1 inline-flex size-9 items-center justify-center rounded-xl text-ink-muted hover:bg-surface-sunken disabled:opacity-60"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
        {description && <div className="mt-2 text-sm text-ink-soft">{description}</div>}
        {children && <div className="mt-4">{children}</div>}
        {footer && <div className="mt-5 flex flex-wrap justify-end gap-2">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
