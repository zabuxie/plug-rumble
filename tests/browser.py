"""Check the downloaded file and loopback booth through Chromium input dispatch.

Playwright's clock skips waiting between commands. No match values are injected.
Two-finger tests use Chromium's touch protocol for simultaneous contacts.
"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from tests.scripts import matches, choose, cues

URL=os.getenv('PLUG_URL','http://127.0.0.1:8941/')
FILE=Path(os.getenv('PLUG_FILE','index.html')).resolve().as_uri()
SHOTS=os.getenv('PLUG_SHOTS')
KEYS=(['w','d','s','a'],['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'])
DIRECTIONS=['up','right','down','left']
errors=[]
outside=[]
records=[]


def launch(browser,size=(1280,720),touch=False,offline=False,blocked=False):
    ctx=browser.new_context(viewport=dict(width=size[0],height=size[1]),is_mobile=touch,has_touch=touch,offline=offline,reduced_motion='reduce')
    if blocked:
        ctx.add_init_script("""Object.defineProperty(window,'localStorage',
        {get(){throw new DOMException('Disabled by test','SecurityError')}})""")
    ctx.set_default_timeout(4500)
    def watch(page):
        page.on('pageerror',lambda exc:errors.append(str(exc)))
        page.on('request',lambda r:outside.append(r.url) if not r.url.startswith((URL,FILE,'data:')) else None)
    ctx.on('page',watch)
    q=ctx.new_page()
    q.clock.install()
    q.goto(FILE if offline else URL)
    q.clock.pause_at(q.evaluate('new Date(Date.now()+310).toISOString()'))
    assert q.is_visible('#solo')
    return q


def xy(q,item):
    return q.locator('#'+item).evaluate("""el=>{
      const b=el.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;
      if(!el.contains(document.elementFromPoint(x,y)) || b.x<-.5||b.y<-.5||b.right>innerWidth+.5||b.bottom>innerHeight+.5)
         throw Error(el.id+' '+JSON.stringify(b)+' '+innerWidth+'x'+innerHeight);
      return [x,y]
    }""")


def hit(q,item,touch=False):
    (q.touchscreen.tap if touch else q.mouse.click)(*xy(q,item))


def shot(q,name):
    if SHOTS:
        q.screenshot(path=Path(SHOTS)/(name+'.png'))


def match(q,style,bot='club',pair=False,touch=False,retry=False,wall=None,save=''):
    record=choose(records,style,bot)
    if not pair and not retry:
        for _ in range(3):
            if q.text_content('#skill').lower()==bot:
                break
            hit(q,'more',touch)
    hit(q,'again' if retry else 'duo' if pair else 'solo',touch)
    assert q.is_visible('#match')
    assert q.inner_text('#bScore')==q.inner_text('#rScore')=='0'
    session=q.context.new_cdp_session(q) if touch else None
    points={}
    if touch:
        for s,side in enumerate('br' if pair else 'b'):
            for d,word in enumerate(DIRECTIONS):
                x,y=xy(q,side+word)
                points[s,d]=dict(id=s+1,x=x,y=y)
    active={}
    def dispatch(kind,contacts):
        session.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=contacts))
    t=0
    stage=0
    check=([5400,12100,26400,38500,50600,62000] if save else [8100]) if save or wall else []
    for at,side,old,new in cues(record,pair):
        while stage<len(check) and at>check[stage]:
            next_t=check[stage]
            q.clock.fast_forward(next_t-t)
            t=next_t
            if save:shot(q,save+'-'+str(t))
            if wall:
                q.wait_for_timeout(90)
                assert q.inner_text('#bScore')+' – '+q.inner_text('#rScore') in wall.text_content('#live'),(t,wall.text_content('#live'))
                if stage==3:shot(wall,'Wall-Live')
            stage+=1
        if at>t:
            q.clock.fast_forward(at-t)
            t=at
        if touch:
            if old>=0:
                # Chromium releases the listed contact, not the remaining finger.
                dispatch('touchEnd',[active.pop(side)])
            if new>=0:
                active[side]=points[side,new]
                dispatch('touchStart',list(active.values()))
        else:
            if old>=0:q.keyboard.up(KEYS[side][old])
            if new>=0:q.keyboard.down(KEYS[side][new])
    q.clock.fast_forward(64055-t)
    assert q.is_visible('#result'),q.inner_text('body')
    actual=[int(q.inner_text('#totalB')),int(q.inner_text('#totalR'))]
    if save:shot(q,save+'-Finish')
    assert actual==record['score'],(style,bot,pair,touch,actual,record['score'],q.inner_text('#result'))
    prev=[0,0]
    for i,totals in enumerate(record['history']):
        expect=' – '.join(str(v-prev[j]) for j,v in enumerate(totals))
        assert q.locator('#rounds strong').nth(i).inner_text()==expect,(i,expect)
        prev=totals
    print('PASS 3 rounds', 'touch' if touch else 'keys','pair' if pair else 'vs CPU',bot,style,actual,flush=True)


def desktop(browser):
    q=launch(browser)
    shot(q,'Title')
    hit(q,'how')
    shot(q,'How')
    q.keyboard.press('Escape')
    hit(q,'scores')
    with q.context.expect_page() as popup:
        hit(q,'display')
    wall=popup.value
    wall.wait_for_selector('#wall:visible')
    assert wall.url==URL+'#display'
    q.bring_to_front()
    q.keyboard.press('Escape')
    match(q,'wheel',pair=True,wall=wall,save='Duel')
    q.wait_for_timeout(90)
    assert '#001' in wall.inner_text('#wallRank')
    shot(wall,'Wall-Finish')
    hit(q,'showTable')
    assert '120' in q.inner_text('#rankList')
    q.keyboard.press('Escape')
    match(q,'double',pair=True,retry=True)
    hit(q,'quit')
    match(q,'park','club')
    match(q,'wheel','club',retry=True)
    hit(q,'showTable')
    assert '120' in q.inner_text('#rankList')
    assert '#002' in q.inner_text('#rankList tbody tr:first-child')
    q.keyboard.press('Escape')
    q.clock.fast_forward(20400)
    assert q.is_visible('#solo')
    q.reload()
    hit(q,'more')
    hit(q,'scores')
    assert '#002' in q.inner_text('#rankList')
    q.clock.fast_forward(86400000)
    hit(q,'scores')
    assert '#002' not in q.inner_text('#rankList')
    q.context.close()
    print('PASS live score and finished table on a second page, reload, mode isolation and next day')


def mobile(browser):
    q=launch(browser,(390,844),True,True)
    shot(q,'Phone')
    match(q,'wheel','rookie',touch=True,save='Mobile')
    match(q,'double','rookie',touch=True,retry=True)
    hit(q,'quit',True)
    match(q,'wheel',touch=True,pair=True,save='Pair-Touch')
    match(q,'double',touch=True,pair=True,retry=True)
    hit(q,'showTable',True)
    assert '#002' in q.inner_text('#rankList')
    q.context.close()
    print('PASS airplane-mode file, two-finger play and rematches')


def response(browser):
    p=launch(browser,(844,390),True,True)
    hit(p,'solo',True)
    p.clock.fast_forward(1600)
    hit(p,'bright',True)
    assert p.evaluate('pending[0]')==1
    p.clock.fast_forward(190)
    assert p.evaluate('match.pos[0]')==27
    p.clock.fast_forward(30)
    assert p.evaluate('match.pos[0]')==28
    b=p.locator('#arena').bounding_box()
    p.touchscreen.tap(b['x']+2.5*b['width']/9,b['y']+3.5*b['height']/7)
    p.clock.fast_forward(400)
    assert p.evaluate('match.pos[0]===29 && match.grid[0].watts===1')
    hit(p,'pause',True)
    p.clock.fast_forward(600)
    hit(p,'resume',True)
    p.clock.fast_forward(64800)
    assert 'Practice' in p.text_content('#resultMode')
    hit(p,'quit',True)
    hit(p,'solo',True)
    p.clock.fast_forward(64300)
    assert 'Practice' in p.text_content('#resultMode')
    hit(p,'quit',True)
    p.context.close()
    print('PASS buffered touch, 200 ms boundary, solo tile target, unranked pause and no-input match')


def stress(browser):
    q=launch(browser)
    for i in range(14):
        hit(q,'how' if i%2 else 'scores')
        q.keyboard.press('Escape')
        hit(q,'duo')
        q.keyboard.down('d')
        q.keyboard.down('ArrowLeft')
        q.clock.fast_forward(2280)
        q.keyboard.press('Escape')
        q.keyboard.up('d')
        q.keyboard.up('ArrowLeft')
        hit(q,'end')
        assert q.evaluate('!playing&&!match&&!held.flat().length&&pending.every(d=>d<0)&&!document.querySelector("dialog[open]")')
    hit(q,'duo')
    q.clock.fast_forward(2390)
    assert q.evaluate('match.pos.join()')=='27,35'
    hit(q,'pause')
    q.clock.fast_forward(30600)
    assert q.is_visible('#home')
    hit(q,'how')
    q.clock.fast_forward(45600)
    assert q.is_visible('#home') and not q.is_visible('#help')
    q.evaluate("localStorage.setItem('plugrumble.1.pair','malformed')")
    for i in range(10):
        hit(q,'duo')
        q.keyboard.down('d')
        q.clock.fast_forward(2410)
        q.keyboard.up('d')
        q.clock.fast_forward(62000)
        assert q.is_visible('#result')
        hit(q,'quit')
    hit(q,'scores')
    for _ in range(3):hit(q,'category')
    assert q.locator('#rankList tbody tr').count()==8
    assert '#001' in q.inner_text('#rankList tbody tr:first-child')
    assert '#008' in q.inner_text('#rankList tbody tr:last-child')
    q.context.close()
    q=launch(browser,blocked=True)
    hit(q,'duo')
    q.keyboard.down('d')
    q.clock.fast_forward(64300)
    q.keyboard.up('d')
    hit(q,'showTable')
    assert '#001' in q.inner_text('#rankList') and 'Storage off' in q.inner_text('#storeNote')
    q.context.close()
    print('PASS 14 aborts with held keys, unattended reset, 10 consecutive finishes, tie order, top 8, corrupt and disabled storage')


def fit(browser):
    q=launch(browser,touch=True)
    for w,h in [(320,568),(360,640),(390,844),(430,932),(667,375),(844,390),(768,1024),(1024,768),(1366,768),(1920,1080)]:
        q.set_viewport_size(dict(width=w,height=h))
        for item in ['solo','duo','how','scores','more','less']:xy(q,item)
        hit(q,'duo',True)
        q.clock.fast_forward(2500)
        for item in ['pause','arena']+[s+d for d in DIRECTIONS for s in 'br']:xy(q,item)
        q.clock.fast_forward(62000)
        for item in ['again','quit','showTable']:xy(q,item)
        hit(q,'quit',True)
        print('PASS visible hittable controls',w,h)
    q.context.close()


if __name__=='__main__':
    records=matches(True)
    with sync_playwright() as pw:
        b=pw.chromium.launch()
        print('Chromium',b.version,'loopback',URL,'offline',FILE)
        desktop(b)
        mobile(b)
        response(b)
        stress(b)
        fit(b)
        b.close()
        assert not errors and not outside,(errors,outside)
        print('PASS no uncaught page errors or external requests')
