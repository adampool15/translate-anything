#!/usr/bin/env bash
# Fails when a source file exceeds the project limit.
set -euo pipefail
limit=200
status=0
while IFS= read -r -d '' file; do
  [[ -f "$file" ]] || continue
  lines=$(wc -l < "$file")
  if (( lines > limit )); then
    echo "$file: $lines lines (limit $limit)"
    status=1
  fi
done < <(git ls-files -z --cached --others --exclude-standard -- '*.rs' '*.ts' '*.vue' '*.js' '*.sh')
exit $status
