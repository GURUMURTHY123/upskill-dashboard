/**
 * Writes apps/api/.env for a deployed environment.
 *
 *   NODE_ENV=production AWS_REGION=ap-south-1 npm run secrets:fetch -w @upskill/api
 *
 * Sources, highest precedence first (the rules live in src/config/merge-secrets.ts and are unit tested):
 *   1. runtime   variables already set on the process (the platform can always override)
 *   2. secrets   a JSON secret in AWS Secrets Manager, named by AWS_SECRET_NAME
 *   3. profile   profile/<NODE_ENV>.env   - non-secret defaults for that environment
 *   4. common    profile/common.env       - non-secret defaults for all environments
 *
 * AWS credentials come from the standard provider chain (an IAM role on the host, SSO, or the
 * usual AWS_* variables), so no long-lived access keys have to live in this repo or an image.
 *
 * Only variable NAMES are ever printed. Values never reach the log. The file is written 0600.
 */
import { GetSecretValueCommand, SecretsManagerClient } from '@aws-sdk/client-secrets-manager';
import { parse } from 'dotenv';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  EnvMap,
  mergeLayers,
  parseSecretJson,
  toDotenv,
  validateProfile,
} from '../src/config/merge-secrets';

const root = join(__dirname, '..');
// These only say where to look. The app itself does not need them, so they are not written out.
const POINTERS = ['AWS_SECRET_NAME', 'AWS_REGION'];

const readEnvFile = (file: string): EnvMap => (existsSync(file) ? parse(readFileSync(file)) : {});

async function fetchSecret(secretName: string, region: string): Promise<EnvMap> {
  const client = new SecretsManagerClient({ region });
  const result = await client.send(new GetSecretValueCommand({ SecretId: secretName }));
  if (!result.SecretString)
    throw new Error(
      `Secret "${secretName}" has no string value. Binary secrets are not supported.`,
    );
  return parseSecretJson(result.SecretString);
}

async function main(): Promise<void> {
  const profile = validateProfile(process.env.NODE_ENV);
  const common = readEnvFile(join(root, 'profile', 'common.env'));
  const profileValues = readEnvFile(join(root, 'profile', `${profile}.env`));
  const pointer = (name: string) => process.env[name] || profileValues[name] || common[name];

  const secretName = pointer('AWS_SECRET_NAME');
  let secrets: EnvMap = {};
  if (secretName) {
    const region = pointer('AWS_REGION');
    if (!region) throw new Error('AWS_REGION is required when AWS_SECRET_NAME is set.');
    secrets = await fetchSecret(secretName, region);
  } else {
    console.warn(
      'AWS_SECRET_NAME is not set: skipping Secrets Manager. Only profile defaults will be written.',
    );
  }

  const runtime = Object.fromEntries(
    Object.entries(process.env).filter((e): e is [string, string] => e[1] !== undefined),
  );
  const merged = mergeLayers({ runtime, secrets, profile: profileValues, common });
  for (const key of POINTERS) delete merged[key];

  const outIndex = process.argv.indexOf('--out');
  const out =
    outIndex > -1 && process.argv[outIndex + 1] ? process.argv[outIndex + 1]! : join(root, '.env');
  if (existsSync(out) && !process.argv.includes('--force')) {
    throw new Error(`${out} already exists. Re-run with --force to overwrite it.`);
  }
  writeFileSync(out, toDotenv(merged), { mode: 0o600 });

  console.log(
    `Wrote ${out}  (profile: ${profile}, secret manager: ${secretName ? 'used' : 'skipped'})`,
  );
  console.log(`Variables: ${Object.keys(merged).sort().join(', ')}`);
}

main().catch((error: unknown) => {
  console.error(`secrets:fetch failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
