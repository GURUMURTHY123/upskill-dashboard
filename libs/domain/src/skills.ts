/** `user-research` -> `user research`. Used when no display name is supplied. */
export const humanizeSkill = (slug: string, names?: Readonly<Record<string, string>>): string =>
  names?.[slug] ?? slug.replace(/-/g, ' ');
