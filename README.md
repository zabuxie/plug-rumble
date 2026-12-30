# Plug Rumble

**Walk to lay wire. Connect lamps to your side to score. Step on a rival wire to cut it.**

A standalone arcade game for a local event. Three 20-second rounds share one score. Two people can play on the same controls, or one person can take on a local opponent. The game makes no network requests after loading.

![Two players fighting over a circuit](evidence/screens/Duel-38500.png)

## Play immediately

Open **index.html** in a current desktop browser. The separate download named **Plug-Rumble.html** is byte-for-byte identical. Download it first if a document preview blocks scripts. The main game has no dependency on Python, internet access, a server, a login, fonts or other files.

| Mode | Controls |
| --- | --- |
| VS CPU | Steer Blue with WASD, the arrow keys or the blue pad. Tap, click or drag on the grid to choose a destination. |
| 2 Players | Blue uses WASD and Red uses the arrows on one keyboard. Alternatively, hold directions on the two touch pads. |
| Both | Tap for a single move or hold to keep going. Escape or the pause button pauses play. Pausing turns the match into practice. |

The two outside strips are power rails. Each connected lamp pays once a second. Lamp **2** pays double. Opposing players cannot enter your rail. They can cut any stretch of wire beyond it. Thin wires have lost power. A colored arrow points to a way back. You can also cut an enemy wire while disconnected. Build a loop to keep a second feed in reserve.

Moving into the same cell or swapping places stops both players. Try walking around a blocker and taking the wire behind them. Each round clears the wires and moves the double lamp. The sum of all three rounds decides the winner. A tie stands.

Start on **Rookie**. The CPU takes steps on every third beat, Club takes every second beat and Pro can take four steps out of five. The human can take every beat. The opponent sees the current public board and cannot read pending input.

## Run an offline booth

1. Extract the ZIP. From its top-level project folder, run `python3 booth.py` or `py -3 booth.py` on Windows. Python 3.10+ is recommended.
2. Open **http://127.0.0.1:8941/** on the player computer.
3. Choose **Scores → Open second display** and move that window to the other monitor. If popups are blocked, open **http://127.0.0.1:8941/#display** in a new window.
4. Return focus to the player window. Keep both windows visible in the same browser profile. Use one player station per profile. Stop the server with Ctrl+C.

Keep the same host and port. A direct file URL is suitable for quick play. Browsers can isolate storage for individual local files, so use the loopback address for a shared scoreboard. No Wi-Fi or local network access is required. The server serves only the game on this machine.

- The second window follows the active mode, its live scores and the day's top eight. Solo ranks Blue's points by difficulty. The two-player list ranks the higher score in each match. Earlier equal scores win the tiebreak in the list. The on-screen match number identifies a result without collecting names.
- Scores reset at local midnight. Use a dedicated browser profile for a new event. With storage disabled, scores survive only in memory in that tab and the display cannot synchronize.
- Rematch starts from zero. A finished match returns to the title after 20 seconds. The pause panel resets in 30 seconds and help or score panels in 45. Leaving the tab pauses the match. **Pause → End match** is the staff reset.
- This is a casual, local scoreboard. Someone with access to browser storage can edit it. It is unsuitable as proof for prize payouts.

## Build and inspect

```sh
python3 build.py
python3 booth.py
```

The Python compiler in `arena.py` turns three handwritten designs into graphs, lamps and rails. The browser engine in `src/match.js` resolves simultaneous inputs, recomputes each side's connected component, credits pulses and plans CPU routes. `src/draw.js` paints the field. The SVG characters and custom lettering live in `src/shell.html`. Controls, timing and storage live in `src/play.js` and `src/scores.js`.

See [testing and limitations](docs/QA.md), [JetBrains evidence](docs/TOOLING.md). The early mechanics lab is in `evidence/First-Playable.html` for comparison. Launch the finished `index.html` for play.

## Release and AI disclosure

This program is released under the MIT license to the extent of the publisher's rights. The user directed the overall project and asked for a different game. Codex designed and implemented the detailed rules, opponent, artwork, tests and draft materials, with its use of PyCharm's headless tools documented in the development record. All recorded inputs are automated. No personal human coding or testing is claimed. Actual audience response and eligibility for a contest have not been confirmed. This public repository is not itself a contest submission.

Recorded evidence is preserved with local temporary paths and recording identifiers normalized for privacy. The original private package is unchanged.
