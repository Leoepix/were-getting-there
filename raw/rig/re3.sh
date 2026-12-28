#!/bin/bash
# reload all three pages at once after a code change
cd "$(dirname "$0")"; for p in 9000 9001 9002; do (P=$p ./j -r "?r$RANDOM" | grep -v "ERR_FAILED\|PAGE-ERRS\|^\]") & done; wait
