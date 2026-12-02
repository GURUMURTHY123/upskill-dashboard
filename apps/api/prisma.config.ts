import path from 'node:path';
import { defineConfig } from 'prisma/config';

// Environment variables (DATABASE_URL) are supplied by the npm scripts via dotenv-cli,
// or by the container/host in deployment. This file only says where things live.
export default defineConfig({
  schema: path.join('prisma', 'schema.prisma'),
  migrations: {
    path: path.join('prisma', 'migrations'),
    seed: 'ts-node --transpile-only prisma/seed/seed.ts',
  },
});
