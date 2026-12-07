#!/usr/bin/env bash
# Builds both web front-ends into the API's static folder (served by Spring Boot).
set -euo pipefail
cd "$(dirname "$0")"
STATIC=backend/src/main/resources/static
(cd mobile && EXPO_OFFLINE=1 npx expo export --platform web --output-dir dist)
(cd admin && npm run build)
rm -rf "$STATIC" && mkdir -p "$STATIC/admin"
cp -r mobile/dist/. "$STATIC/"
cp -r admin/dist/. "$STATIC/admin/"
echo "web assets copied to $STATIC"
