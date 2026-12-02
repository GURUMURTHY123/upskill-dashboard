// Waits until the Postgres container reports healthy, so `migrate` never races a database that is still starting.
import { execSync } from 'node:child_process';

const deadline = Date.now() + 60_000;
process.stdout.write('Waiting for the database');
while (Date.now() < deadline) {
  try {
    const status = execSync('docker inspect --format "{{.State.Health.Status}}" upskill-db', {
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim();
    if (status === 'healthy') {
      console.log(' ... ready.');
      process.exit(0);
    }
  } catch {
    /* the container may not exist for a moment yet */
  }
  process.stdout.write('.');
  await new Promise((r) => setTimeout(r, 1000));
}
console.error(
  '\nThe database did not become healthy within 60 seconds. Check `docker compose logs db`.',
);
process.exit(1);
