// Creates .env from .env.example if there is not one yet. Never overwrites an existing .env.
import { copyFileSync, existsSync } from 'node:fs';

if (existsSync('.env')) {
  console.log('.env already exists, leaving it alone.');
} else {
  copyFileSync('.env.example', '.env');
  console.log('Created .env from .env.example (local development defaults, no real secrets).');
}
