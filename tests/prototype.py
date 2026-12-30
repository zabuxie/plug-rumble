from playwright.sync_api import sync_playwright
from pathlib import Path

with sync_playwright() as p:
    b = p.chromium.launch()
    q = b.new_page(viewport={'width': 1000, 'height': 800})
    q.on('pageerror', lambda e: print('Error', e))
    q.clock.install()
    q.goto(Path('evidence/First-Playable.html').resolve().as_uri())
    q.clock.pause_at(q.evaluate('new Date(Date.now()+400).toISOString()'))
    for mode in ['solo', 'pair']:
        q.click('#' + mode)
        print(mode)
        for r in range(3):
            moves = 'ddddwwaawwddssssdssaaawddwwddddssssaaawwddwwaass' * 3
            for n in range(100):
                q.keyboard.press(moves[n])
                if mode == 'pair':
                    q.keyboard.press(
                        dict(a='ArrowRight', d='ArrowLeft', w='ArrowDown', s='ArrowUp')[
                            moves[(n + 5) % len(moves)]])
                q.clock.fast_forward(200)
                if n in [5, 10, 22, 55, 99]: print(n, q.inner_text('#stats'), q.evaluate('g.cuts'))
                if r == 0 and n == 22: q.screenshot(path='evidence/screens/Lab-' + mode + '.png')
    b.close()
