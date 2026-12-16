#!/bin/zsh
set -euo pipefail
PROJECT="$(cd "${0:A:h}" && pwd)"
DEPLOY="$HOME/Desktop/Claude Workspace/claude-capabilities/scripts/deploy-github/deploy-snel.sh"
if [[ ! -x "$DEPLOY" ]]; then
  print -u2 "Deployscript niet gevonden: $DEPLOY"
  exit 1
fi
TAG="$(date -u +%Y%m%d%H%M%S)"
MESSAGE="${*:-Update De Bijbel Online}"
cd "$PROJECT"
exec zsh "$DEPLOY" "$TAG" "$MESSAGE"
