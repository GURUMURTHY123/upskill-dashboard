import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** The API's version, read once from package.json (works from src/ in tests and dist/ in production). */
export const VERSION: string = (() => {
  try {
    return (
      JSON.parse(readFileSync(join(__dirname, '..', '..', 'package.json'), 'utf8')) as {
        version: string;
      }
    ).version;
  } catch {
    return 'unknown';
  }
})();
