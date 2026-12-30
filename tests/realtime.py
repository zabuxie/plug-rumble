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
size=dict(width=1024,height=640)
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
    print('Chromium',browser.version,'URL',url,'scripted DOM keyboard events, wall clock, mode 2 Players',flush=True)
    page.wait_for_timeout(3000)
    page.click('#how')
    page.wait_for_timeout(6500)
    page.keyboard.press('Escape')
    page.locator('#duo').focus()
    start=clock()
    page.keyboard.press('Enter')
    print('Play selected at',round(start-opened,2),'seconds')
    # Schedule both input streams locally to avoid inter-process delays when
    # recording a headless browser on a shared machine. No state or clock writes.
    metrics=page.evaluate("""async ({moves,keys})=>{
      const epoch=started;
      let lag=0;
      function press(side,index,type){
        if(index<0)return;
        const key=keys[side][index];
        const code=side===0?'Key'+key.toUpperCase():key;
        document.dispatchEvent(new KeyboardEvent(type,{key,code,bubbles:true,cancelable:true}));
      }
      await Promise.all(moves.map(([when,s,a,b])=>new Promise(resolve=>{
        setTimeout(()=>{
          lag=Math.max(lag,performance.now()-epoch-when);
          press(s,a,'keyup');press(s,b,'keydown');
          resolve()
        },Math.max(0,epoch+when-performance.now()))
      })));
      return {moves:moves.length,ms:lag}
    }""",dict(moves=list(cues(sequence,True)),keys=keys))
    page.wait_for_selector('#result:visible')
    elapsed=clock()-start
    print('Real browser timers and DOM keyboard events',metrics)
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
    page.wait_for_timeout(850)
    page.click('#more')
    page.click('#solo')
    page.wait_for_timeout(1700)
    area=page.locator('#arena').bounding_box()
    for tile in [31,13,29,49]:
        page.mouse.click(area['x']+(tile%9+.5)*area['width']/9,area['y']+(tile//9+.5)*area['height']/7)
        page.wait_for_timeout(1280)
    page.keyboard.press('Escape')
    page.click('#end')
    page.wait_for_timeout(1450)
    assert page.is_visible('#home') and not errors,errors
    video=page.video
    ctx.close()
    if video:
        print('Capture',video.path())
    print('PASS actual elapsed match, scripted controls, result, score table, zeroed rematch, CPU tile clicks and menu')
    browser.close()
