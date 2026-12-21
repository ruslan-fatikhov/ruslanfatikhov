#!/usr/bin/env bash
set -euo pipefail

REMOTE="cc91451@vh440.timeweb.ru"
REMOTE_ROOT="/home/c/cc91451/RuslanFatikhov/public_html"
SSH_KEY="${SSH_KEY:-$HOME/.ssh/id_ed25519_ruslanfatikhov_deploy}"
BACKUP="$(date +%Y%m%d-%H%M%S)"

ssh -i "$SSH_KEY" -o IdentitiesOnly=yes "$REMOTE" \
  "mkdir -p /home/c/cc91451/RuslanFatikhov/deploy-backups/$BACKUP && cp -a $REMOTE_ROOT/routes.py $REMOTE_ROOT/content $REMOTE_ROOT/templates $REMOTE_ROOT/data/cv.pdf /home/c/cc91451/RuslanFatikhov/deploy-backups/$BACKUP/"

rsync -az --delete-delay -e "ssh -i $SSH_KEY -o IdentitiesOnly=yes" \
  --exclude='.env' --exclude='content/' --exclude='data/*.json' --exclude='data/.write.lock' \
  --exclude='data/cv.pdf' --exclude='data/Ruslan_Fatikhov_CV_*.pdf' \
  --exclude='static/img/uploads/' --exclude='static/img/thumbnails/' \
  --exclude='__pycache__/' --exclude='*.log' --exclude='venv/' --exclude='pydeps/' --exclude='.git/' \
  public_html/ "$REMOTE:$REMOTE_ROOT/"

rsync -az -e "ssh -i $SSH_KEY -o IdentitiesOnly=yes" \
  public_html/data/cv.pdf public_html/data/Ruslan_Fatikhov_CV_RU.pdf \
  public_html/data/Ruslan_Fatikhov_CV_EN.pdf public_html/data/site.json \
  public_html/data/mountains.json public_html/data/translations.json \
  public_html/data/home.json "$REMOTE:$REMOTE_ROOT/data/"

echo "Deployed to $REMOTE:$REMOTE_ROOT; backup: $BACKUP"
