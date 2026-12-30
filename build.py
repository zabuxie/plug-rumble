"""Generate one standalone game from the same rules exercised by the simulator."""
import json
from pathlib import Path
from arena import pack

ROOT = Path(__file__).resolve().parent
SRC = ROOT / 'src'


def engine():
    code = (SRC / 'match.js').read_text(encoding='utf8')
    data = json.dumps(pack(), separators=(',', ':'))
    assert code.count('/*BOARDS*/') == 1
    return code.replace('/*BOARDS*/', data)


def build():
    html = (SRC / 'shell.html').read_text(encoding='utf8')
    for name in ('engine', 'arena.css', 'draw.js', 'play.js', 'scores.js'):
        value = engine() if name == 'engine' else (SRC / name).read_text(encoding='utf8')
        tag = '<!--' + name + '-->'
        assert html.count(tag) == 1
        html = html.replace(tag, value)
    (ROOT / 'index.html').write_text(html, encoding='utf8', newline='\n')
    print('Built Plug Rumble', len(html), 'characters')


if __name__ == '__main__':
    build()
