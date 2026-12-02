/** Join class names, skipping anything falsy. A tiny stand-in for clsx. */
export const cn = (...parts: Array<string | false | null | undefined>): string =>
  parts.filter(Boolean).join(' ');
