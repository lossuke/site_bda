#!/usr/bin/env bash
set -e

npm ci
npm run build
exec npx serve dist -l 4321
