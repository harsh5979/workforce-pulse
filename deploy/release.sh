#!/usr/bin/env bash
# Build and start the new version. Restore the previous images if it is unhealthy.
set -Eeuo pipefail
cd "$(dirname "$0")"
compose() { sudo docker compose --env-file .env -f compose.yml "$@"; }
images=(workforcepulse-backend workforcepulse-frontend)

# Save the running images first. Rebuilding moves the "latest" tag and Docker may drop the old image.
for image in "${images[@]}"; do sudo docker tag "$image:latest" "$image:previous"; done
compose build

if ! compose up -d --no-build --wait --wait-timeout 150 backend frontend; then
  echo 'New version is unhealthy. Restoring the previous one.' >&2
  for image in "${images[@]}"; do sudo docker tag "$image:previous" "$image:latest"; done
  compose up -d --no-build --wait --wait-timeout 150 backend frontend
  exit 1
fi
echo 'Workforce Pulse is live.'
