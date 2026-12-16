#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "============================================================"
echo "  Travel CRM SaaS - Starting Local Master Admin Server"
echo "============================================================"
echo ""

if ! command -v node >/dev/null 2>&1; then
  echo "[ERROR] Node.js is not installed on this computer."
  echo "You can still open public/master-admin/index.html directly in your browser using Local PC Mode."
  exit 1
fi

echo "Master Admin URL: http://localhost:3000/master-admin/"
echo "Travel CRM URL:   http://localhost:3000/travel-crm-website/index.html"
echo "Press Ctrl+C to stop the server."
echo ""

node "$SCRIPT_DIR/master-admin-server/server.mjs"
