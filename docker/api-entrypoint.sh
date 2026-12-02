#!/bin/sh
# Apply pending database migrations, then start the API.
# Set SKIP_MIGRATIONS=1 if migrations are run as a separate deploy step instead.
set -e

if [ "${SKIP_MIGRATIONS:-0}" != "1" ]; then
  echo "Applying database migrations..."
  npx prisma migrate deploy --schema prisma/schema.prisma
fi

echo "Starting the API..."
exec node dist/main
