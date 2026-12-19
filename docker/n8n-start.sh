#!/bin/sh
set -eu
MARKER="/home/node/.n8n/.veraqa-workflows-imported"
if [ ! -f "$MARKER" ]; then
  echo "Importing VeraQA n8n workflows (inactive by default)..."
  n8n import:workflow --separate --input=/opt/veraqa/workflows
  touch "$MARKER"
else
  echo "VeraQA workflows already imported; keeping existing n8n data."
fi
exec n8n start
