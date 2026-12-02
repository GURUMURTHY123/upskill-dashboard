/**
 * How a deployed environment's configuration is assembled. Pure functions, no AWS,
 * no filesystem, so the rules can be tested exhaustively without credentials.
 *
 * Precedence, highest first:
 *   1. runtime     variables passed to the process (a deploy can always override)
 *   2. secrets     values fetched from the secret manager
 *   3. profile     non-secret defaults for the environment (staging, production, ...)
 *   4. common      non-secret defaults shared by every environment
 */
export const PROFILES = ['development', 'staging', 'production'] as const;
export type Profile = (typeof PROFILES)[number];

export type EnvMap = Record<string, string>;

export interface Layers {
  runtime: EnvMap;
  secrets: EnvMap;
  profile: EnvMap;
  common: EnvMap;
}

export function validateProfile(value: string | undefined): Profile {
  const profile = value && value !== '' ? value : 'development';
  if (!(PROFILES as readonly string[]).includes(profile)) {
    throw new Error(`Invalid profile "${profile}". Expected one of: ${PROFILES.join(', ')}.`);
  }
  return profile as Profile;
}

/**
 * Merge the layers. The runtime layer is only consulted for keys the other layers
 * already define, so the process's whole environment (PATH, HOME, ...) never leaks
 * into the generated file.
 */
export function mergeLayers({ runtime, secrets, profile, common }: Layers): EnvMap {
  const merged: EnvMap = { ...common, ...profile, ...secrets };
  for (const key of Object.keys(merged)) {
    const override = runtime[key];
    if (override !== undefined && override !== '') merged[key] = override;
  }
  return merged;
}

/**
 * Quote one value for .env.
 *
 * The dotenv format has no real escaping: it never unescapes `\"` or `\\`, and it
 * only expands `\n` inside double quotes. So instead of escaping, choose a quote
 * character that does not appear in the value. Single quotes first, because they
 * expand nothing, so a literal backslash survives untouched.
 */
function quote(key: string, value: string): string {
  if (/[\r\n]/.test(value)) {
    // A newline can only be written as \n inside double quotes.
    if (value.includes('"') || /\\[nr]/.test(value)) {
      throw new Error(
        `${key}: a multi-line value that also contains a double quote or a literal "\\n" cannot be written to .env safely.`,
      );
    }
    return `"${value.replace(/\r?\n/g, '\\n')}"`;
  }
  for (const q of ["'", '`']) if (!value.includes(q)) return `${q}${value}${q}`;
  if (!value.includes('"') && !/\\[nr]/.test(value)) return `"${value}"`;
  throw new Error(
    `${key}: this value uses every quote style and cannot be written to .env safely.`,
  );
}

/** Serialise to .env syntax. Keys are sorted so the file is stable between runs. */
export function toDotenv(values: EnvMap): string {
  const lines = Object.keys(values)
    .sort()
    .map((key) => {
      if (!/^[A-Z_][A-Z0-9_]*$/.test(key))
        throw new Error(`Refusing to write unsafe variable name: ${key}`);
      return `${key}=${quote(key, values[key] ?? '')}`;
    });
  return `${lines.join('\n')}\n`;
}

/** A secret manager value is JSON. Anything that is not a string is stringified. */
export function parseSecretJson(secretString: string): EnvMap {
  let parsed: unknown;
  try {
    parsed = JSON.parse(secretString);
  } catch {
    throw new Error('The secret is not valid JSON. Store it as a JSON object of KEY: value pairs.');
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('The secret must be a JSON object of KEY: value pairs.');
  }
  return Object.fromEntries(
    Object.entries(parsed).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]),
  );
}
