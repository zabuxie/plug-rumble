#!/usr/bin/env bash
set -euo pipefail
: "${PYCHARM_HOME:?Set PYCHARM_HOME to the PyCharm installation root}"
helpers="$PYCHARM_HOME/plugins/python-ce/helpers/pycharm"
date -u
cat "$PYCHARM_HOME/build.txt"
echo
sha256sum arena.py tests/test_grid.py
if [ -f src/match.js ]; then sha256sum src/match.js; fi
export PYTHONPATH="$PWD:$helpers"
set -x
python3 "$helpers/_jb_unittest_runner.py" --path tests/test_grid.py
