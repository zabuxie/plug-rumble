# Plug Rumble · Private QA report

30 December 2026. Linux, Python 3.12.14, Node 24.22.3, Playwright 1.62.0 and Chromium 151.0.7922.34. All input was scripted. No human test subjects were involved.

## What makes a rematch different

The decisive moment is leaving a scoring tile. Parking on the center lamp feels safe until the rival cuts the feed one square from home. A detour can connect a second supply. Alternatively, leave the first lamp dark, sever a larger enemy circuit, then reconnect both of your own lamps with one move. This is the main reason to keep testing this design. The board is persistent, so the other player's choices keep changing the best move.

The first prototype was played through with arrow keys and WASD against a CPU and a second script. Its simple squares made it hard to distinguish a severed wire from a powered one. The final version uses thick moving cables, thin disconnected stubs, a direction to reconnect, a visible pulse, live scoring rates and a lamp value under an occupying player.

The strongest evidence for counterplay is a change in which opening wins. These are deterministic Club runs, with **cumulative** scores.

| Blue policy | After Switchyard | After High Line | Final |
| --- | ---: | ---: | ---: |
| Rush the middle and stop | 9–70 | 15–158 | 21–246 |
| Alternate the double lamp and the home lamp | 48–32 | 54–63 | 67–117 |
| Rotate between the home, center, north and south lamps | 37–40 | 75–88 | **120–116** |

The double route wins the first board decisively. The rotation is stronger against Club on the third. It loses 43–168 against Pro. A route that reacts to the actual wiring has a large advantage over fixed scripts on easier settings. This supports a tactical learning curve. It cannot show whether two visitors will ask for a rematch. The next useful human trial is to see whether first-time players notice a cut, reconnect without coaching, and deliberately use a second path in their next game.

## Evidence

- The early prototype and its results are in `evidence/First-Playable.html`, `prototype.log` and `screens/Lab-*.png`. The final package's launch point is `index.html`.
- Four Python tests cover map geometry, backup connectivity, legal movement and the CPU. The last invokes the actual compiled JavaScript under Node. Fifteen three-round simulations compare five policies across three CPU speeds. Additional assertions check simultaneous movement, collisions, power loss, a surviving alternate feed, a tie, no extra moves after the final step and a comeback. See `evidence/tests.log` and `evidence/strategy.log`.
- The bundled PyCharm runner caught a **95-step collision lock** during development. A temporary detour fixed the tested mirrored cases. The final logs, original sources, diff and real IDE output are under `evidence/ide/`. The initial red test is preserved. Optional IDE metadata services refused connection. Inspections finished with diagnostics, including naming and handler-type warnings on the Python HTTP adapter. See `docs/TOOLING.md`.
- No runtime assets are fetched from a third party. Solo scoring records Blue's points. Two-player standings use the higher local score. Each game has a local number. The scoreboard is intended for one player station with read-only displays.

## Browser runs through the visible entry points

The browser tests use real Playwright keyboard and Chromium touch dispatch. A virtual clock advances game time between inputs. It does not write match data. A separate execution of the same JavaScript produces the comparison scores. This checks input integration and timing. The rule assertions provide additional independent expectations.

| Entry | Mode | Final Blue–Red |
| --- | --- | --- |
| Localhost | Shared keyboard, WASD and arrow keys | 120–116 and 67–117 |
| Localhost | Keyboard against Club CPU, loss followed by a comeback | 21–246 and 120–116 |
| Standalone HTML, offline | Touch against Rookie CPU | 83–74 and 107–130 |
| Standalone HTML, offline | Two simultaneous touch contacts on separate pads | 120–116 and 67–117 |

All eight runs matched their expected per-round and final scores. The two-player tests use prerecorded directions on the red control pad. No computer opponent is secretly enabled in two-player mode. An early test incorrectly sent the remaining contact on touch release. The pointer log showed why that lifted the wrong finger. The corrected harness sends the released ID. See `evidence/touch-protocol.log` and `browser.log`.

The suite also checks the following.

- Buffering a tap before the next synchronized 200 ms move, a tap-to-route destination, pause and resume, no-input practice, rematches from zero and staff reset.
- Fourteen aborts with held keys, ten consecutive completed matches, capped leaderboard, first-in ties, corrupted and unavailable storage, reload, midnight rollover and automatic handoff.
- Same-profile two-window live totals and final results on the loopback origin. Local files alone have browser-dependent storage isolation.
- Start, board, direction pads, pause and result controls at ten viewport sizes from 320×568 through 1920×1080. These are geometric hit and visibility checks. See the screenshots folder for selected actual captures.
- axe-core 4.10.3 under WCAG 2.0 and 2.1 A/AA tags reported zero violations across eight views. That does not certify accessibility. Keyboard access, reduced motion and clear line weights help, but the moving grid requires visual perception.

## Recorded demo

`Plug-Rumble-Demo.mp4` is a separate 98.04-second, 1024×712, 25 fps H.264 file. It is silent and contains no music. The continuous browser capture shows the title, rules, full two-player match, scoreboard, restart, pause, solo CPU excerpt and return to the menu. A caption strip labels scripted input throughout. The game image is preserved at 1024×640.

The first recording used remote Playwright keyboard calls. The slowest dispatch completed 427 ms late under recording load and the score was 39–143. The final build caches the circuit drawing between steps and limits redraw work during play. For the delivered take, two input streams used DOM keyboard events timed inside the browser, leaving game time, actions, scoring and the result untouched. The CPU excerpt uses Playwright mouse clicks. The full two-player segment took 64.33 seconds including notices. The observed score was **139–91**, with a maximum scheduled-event delay of 205 ms. The video and fixed-time simulation differ because inputs can miss a movement step while recording. Delay is measured for the scripted capture, not as a guarantee of input latency on event hardware. See `evidence/first-recording.log`, `realtime.log` and `video.json`.

## Clean package

A fresh extraction passed every listed hash. Rebuilding gave a byte-identical copy of the separately downloaded HTML. The extracted file and the loopback launcher both completed a 20–20 two-player tie, a rematch from zero, a staff abort and a solo CPU finish in a new Chromium profile. The pre-release test is recorded in `evidence/clean-package.log`. The final package includes that log and the same playable code.

## Reproduce

Run these commands from the extracted project directory. Only the optional browser test tools require a separate installation. To test a specific downloaded copy, set `PLUG_FILE` to its absolute path. To save screenshots, set `PLUG_SHOTS` to a writable directory.

```sh
python3 build.py
python3 -m unittest -v tests.test_grid
python3 -m tests.scripts
python3 -m pip install -r requirements-test.txt
python3 -m playwright install chromium
python3 booth.py
```

With that local server running, use another terminal in the project directory.

```sh
python3 -m tests.smoke
python3 -m tests.browser
AXE_JS=/path/to/axe.min.js python3 -m tests.a11y
python3 -m tests.realtime --record /tmp/plug-capture
```

Use `python3 tools/caption.py INPUT.webm OUTPUT.mp4` with FFmpeg, ffprobe and Liberation Sans Bold installed. Check the cue times against any new take. The media tools and fonts are not needed for the game. On Linux, verify a clean extraction with `sha256sum --check SHA256SUMS` before and after rebuilding.

## Boundaries

No physical phone, touch panel, crowded booth, second hardware monitor, screen reader, Safari or Firefox was tested. The runs used Chromium on a cloud computer. Keyboard rollover, player comfort, long event-day reliability and audience enjoyment require an on-site trial. No anti-cheat service, public hosting, eligibility ruling or contest entry is included. This is an AI-assisted prototype.
