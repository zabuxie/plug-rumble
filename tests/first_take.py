"""Record an unmodified local game. Real elapsed time, keyboard inputs only during play."""
import argparse
import os
import time
from pathlib import Path

from playwright.sync_api import sync_playwright
from tests.scripts import matches, choose, cues

parser=argparse.ArgumentParser()
parser.add_argument('--record',type=Path)
args=parser.parse_args()
url=os.getenv('PLUG_URL','http://127.0.0.1:8941/')
size=dict(width=1280,height=720)
keys=(['w','d','s','a'],['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'])
sequence=choose(matches(True),'wheel','club')
errors=[]
clock=time.perf_counter

with sync_playwright() as pw:
    browser=pw.chromium.launch()
    opts=dict(record_video_dir=args.record, record_video_size=size) if args.record else {}
    ctx=browser.new_context(viewport=size,**opts)
    page=ctx.new_page()
    page.set_default_timeout(5000)
    page.on('pageerror',lambda e:errors.append(str(e)))
    opened=clock()
    page.goto(url)
    print('Chromium',browser.version,'URL',url,'scripted keys, wall clock, mode 2 Players',flush=True)
    page.wait_for_timeout(3000)
    page.click('#how')
    page.wait_for_timeout(6500)
    page.keyboard.press('Escape')
    page.locator('#duo').focus()
    start=clock()
    page.keyboard.press('Enter')
    print('Play selected at',round(start-opened,2),'seconds')
    count=0
    max_lag=0
    for at,side,prev,new in cues(sequence,True):
        due=start+at/1000
        time.sleep(max(0,due-clock()))
        if prev>=0:
            page.keyboard.up(keys[side][prev])
        if new>=0:
            page.keyboard.down(keys[side][new])
        max_lag=max(max_lag,clock()-due)
        count+=1
    page.wait_for_selector('#result:visible')
    elapsed=clock()-start
    print(count,'control transitions, maximum dispatch completion lag',round(max_lag*1000,1),'ms')
    print('Elapsed',round(elapsed,2),'seconds including 4 seconds of ready notices')
    print('Result',' / '.join(page.inner_text('#result').splitlines()))
    assert 63.85<=elapsed<67
    assert int(page.inner_text('#totalB'))>0 and int(page.inner_text('#totalR'))>0
    page.wait_for_timeout(4300)
    page.click('#showTable')
    assert '#001' in page.inner_text('#rankList')
    page.wait_for_timeout(2600)
    page.keyboard.press('Escape')
    page.click('#again')
    assert page.inner_text('#bScore')==page.inner_text('#rScore')=='0'
    page.wait_for_timeout(1800)
    page.keyboard.down('d')
    page.keyboard.down('ArrowLeft')
    page.wait_for_timeout(840)
    page.keyboard.up('d')
    page.keyboard.up('ArrowLeft')
    page.keyboard.press('Escape')
    page.wait_for_timeout(1200)
    page.click('#end')
    page.wait_for_timeout(1300)
    assert page.is_visible('#home') and not errors,errors
    video=page.video
    ctx.close()
    if video:
        print('Capture',video.path())
    print('PASS actual elapsed match, both sets of keys, result, score table, zeroed rematch and menu')
    browser.close()
