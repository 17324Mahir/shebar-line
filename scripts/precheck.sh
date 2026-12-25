#!/bin/sh
# Fails if tracked files hold secrets, personal email addresses or local paths.
if git grep -nIE '(/Users/[a-z]+/|/home/[a-z]+/|@gmail\.com|gh[pousr]_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9_-]{20,}|vck_[A-Za-z0-9]{10,}|BEGIN [A-Z ]*PRIVATE KEY|eyJ[A-Za-z0-9_-]{20,}\.)' -- . ':!scripts/precheck.sh' ':!package-lock.json'; then
  echo "precheck: FAILED"; exit 1
fi
if git ls-files | grep -E '(^|/)((node_modules|\.next|\.vercel)(/|$)|\.env)'; then echo "precheck: excluded files tracked"; exit 1; fi
echo "precheck: clean"
