# Development record

## What was used

PyCharm Community Edition 2024.3.5 for Linux, build **PC-243.26053.29**, ran in a private cloud workspace. An existing free installation was reused. The archive matched the [JetBrains SHA-256 file](https://download.jetbrains.com/python/pycharm-community-2024.3.5.tar.gz.sha256) for the [official Linux distribution](https://download.jetbrains.com/python/pycharm-community-2024.3.5.tar.gz). The digest and tool hashes are in `evidence/ide/toolchain.log`. No account, purchase, paid trial or GUI was used.

The browser game and development harness were created with extensive Codex assistance under a user-directed brief. The assistant selected the detailed game, rules and shapes, wrote the source, ran tools, performed the automated play tests and prepared the documents. Standard Python utilities for local serving, IDE profiles, an MIT proposal and the test dependency pin were carried forward from the private Splitfin workspace. No Splitfin gameplay code, branding or artwork is used in this game. No user authorship or human test session is inferred.

## A gameplay defect and its correction

1. The map compiler built a graph for every playable tile. The bundled PyCharm test runner checked equal distances to mirrored lamps, legal reverse moves and an alternative route to each lamp after removal of any single interior square. The initial tests are recorded in `01-layout.log`.
2. The first circuit prototype worked, but two equally fast opponents could repeatedly target the same neutral lamp. The new test drove the actual JS engine from Python using Node. JetBrains' runner recorded a failure with **95 consecutive steps without movement** on Club. See `02-cpu.log` and the original sources in `arena-before.py.txt` and `match-before.js.txt`. Their SHA-256 values are in that run.
3. A collision now records the intended squares for ten steps. The CPU temporarily omits its contested square from its path search, considers another approach, and values cuts as well as restores. The two sides explore neighbors in reverse order. The human is free to keep blocking. `detour.diff` is the contemporary source change. `03-detour.log` records the passing test. The later rules checks in `04-tests.log` and `05-final.log` also pass. A five-step maximum applies to the tested mirrored bots. If someone deliberately parks, both sides can still stand still.
4. PyCharm's [command-line code inspector](https://www.jetbrains.com/help/pycharm/command-line-code-inspector.html) scanned this project. Its real session log and four findings files are in `evidence/ide/inspection/`. A test helper shadowed the board loop's index. It was replaced by a named helper with a separate argument. Python files were also formatted using the bundled formatter. The inspection predates the fix and later tests. The reports retain spelling suggestions and two HTTP adapter diagnostics. The standard library requires the spelling `do_GET` and accepts the handler class used by the verified local server. The headless session logged cache warnings and refused optional package metadata connections, then completed and emitted XML. No clean inspection claim is made.

## Reproduce

Use a working directory containing `build.py`. Install Python 3.10+, Node 18+ and the official Community IDE. Set the path to the extracted IDE. The test launcher uses its bundled Python helper from a shell. The compiler, tests and game do not require the IDE after development.

```sh
export PYCHARM_HOME=/path/to/pycharm-community-2024.3.5
python3 build.py
bash tools/ide-check.sh
python3 -m tests.scripts
mkdir -p /tmp/plug-inspection
"$PYCHARM_HOME/bin/inspect.sh" "$PWD" "$PWD/tools/PlugRumble.xml" /tmp/plug-inspection -v2
```

For the original run the IDE used private temporary home, config, system, logs and plugin directories. The Java options included `-Djava.awt.headless=true` and `-Xmx2048m`. The IDE was closed between commands. The optional formatter command below rewrites source files, so use a disposable copy.

```sh
"$PYCHARM_HOME/bin/format.sh" -s "$PWD/tools/code-style.xml" "$PWD/arena.py" "$PWD/build.py" "$PWD/tests/test_grid.py" "$PWD/tests/prototype.py" "$PWD/tests/scripts.py" "$PWD/tests/a11y.py"
```

To reproduce the collision defect on a disposable copy only, replace `src/match.js` with `evidence/ide/match-before.js.txt`, then rerun `bash tools/ide-check.sh`. The current tests include Rookie, so the first reported failure can be at a different difficulty. Use the original and corrected games in separate directories.

## Scope

PyCharm is explicitly listed as an eligible tool. Its headless inspection CLI and bundled runner were used for debugging and verification during development. The simulation itself ran in Node. The code was authored through Codex in the shared workspace. No IDE screenshots, user actions or project metadata were fabricated. Only the organizers can decide whether this workflow and the level of AI assistance satisfy the rules.
