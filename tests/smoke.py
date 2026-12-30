"""Portable smoke test for an unpacked release. Exercise both entry points in a new profile."""
from pathlib import Path
from hashlib import sha256
from playwright.sync_api import sync_playwright
from tests.browser import launch, hit, errors, outside

if __name__ == '__main__':
    print('Packed page', sha256(Path('index.html').read_bytes()).hexdigest())
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        print('Chromium',browser.version)
        for direct in (True,False):
            page=launch(browser, offline=direct)
            print(page.url)
            hit(page,'duo')
            page.keyboard.down('d')
            page.keyboard.down('ArrowLeft')
            page.clock.fast_forward(2240)
            page.keyboard.up('d')
            page.keyboard.up('ArrowLeft')
            page.clock.fast_forward(61820)
            assert page.is_visible('#result')
            assert page.inner_text('#totalB')==page.inner_text('#totalR')=='20'
            hit(page,'again')
            assert page.inner_text('#bScore')==page.inner_text('#rScore')=='0'
            page.keyboard.press('Escape')
            hit(page,'end')
            assert page.is_visible('#home')
            hit(page,'solo')
            page.clock.fast_forward(1620)
            page.keyboard.down('d')
            page.clock.fast_forward(720)
            page.keyboard.up('d')
            page.clock.fast_forward(62100)
            assert int(page.inner_text('#totalB'))>0 and int(page.inner_text('#totalR'))>0
            print('PASS offline' if direct else 'PASS localhost', '20-20 tie, replay, abort and CPU finish')
            page.context.close()
        browser.close()
        assert not errors and not outside,(errors,outside)
