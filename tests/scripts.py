"""Generate key sequences without reading or changing a live browser match."""
import json
import os
from pathlib import Path
import subprocess
from build import engine


def matches(controls=False):
    src = engine() + '\n' + Path('tests/duel.cjs').read_text(encoding='utf8')
    env = os.environ.copy()
    if controls:
        env['PLUG_CONTROLS'] = '1'
    r = subprocess.run(['node'], input=src, text=True, capture_output=True, env=env)
    if r.returncode:
        raise AssertionError(r.stderr)
    return json.loads(r.stdout)


def choose(records, style, bot):
    return next(x for x in records if x['style'] == style and x['bot'] == bot)


def cues(record, pair):
    # Move only when input changes. Exercise real holds, releases and repeated taps.
    for r, sequence in enumerate(record['script']):
        previous = [-1, -1]
        for i, dirs in enumerate(sequence):
            at = 1600 + r * 21200 + i * 200 + 58
            for side in range(2 if pair else 1):
                if dirs[side] != previous[side]:
                    yield at, side, previous[side], dirs[side]
                    previous[side] = dirs[side]
        for side, old in enumerate(previous):
            if old != -1:
                yield 1600 + r * 21200 + 20009, side, old, -1


if __name__ == '__main__':
    for entry in matches():
        print(entry['bot'].ljust(7), entry['style'].ljust(7), entry['history'], 'cuts',
              entry['cuts'], 'longest still runs', [x['maxStuck'] for x in entry['log']])
