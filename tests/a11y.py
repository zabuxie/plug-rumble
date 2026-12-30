"""Local automated WCAG checks with a separately provided axe-core distribution."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

source = Path(os.environ['AXE_JS']).read_text(encoding='utf8')
url = os.getenv('PLUG_URL', 'http://127.0.0.1:8941/')
with sync_playwright() as pw:
    b = pw.chromium.launch()
    q = b.new_page(reduced_motion='reduce')
    q.add_init_script(script=source)
    q.goto(url)
    issues = []


    def audit(label):
        findings = q.evaluate("""async()=> (await axe.run({runOnly:{type:'tag',values:[
          'wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations
            .map(e=>[e.id,e.nodes.map(n=>n.target),e.nodes[0].failureSummary])""")
        print(label, len(findings), 'violations', *findings)
        issues.extend(findings)


    print('axe', q.evaluate('axe.version'), 'Chromium', b.version)
    audit('Home')
    q.click('#how')
    audit('Help')
    q.keyboard.press('Escape')
    q.click('#scores')
    audit('Scores')
    q.keyboard.press('Escape')
    q.click('#solo')
    audit('Solo')
    q.keyboard.press('Escape')
    audit('Pause')
    q.click('#end')
    q.clock.install()
    q.click('#duo')
    audit('Two players')
    q.clock.fast_forward(65300)
    audit('Result')
    q.goto(url + '#display')
    q.reload()
    audit('Display')
    b.close()
    assert not issues
