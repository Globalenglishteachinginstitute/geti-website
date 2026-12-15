from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for width in [1366,390,320]:
  p=b.new_page(viewport=dict(width=width,height=850))
  p.set_default_timeout(2500)
  p.route('https://**',lambda r:r.abort())
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(Path('practice.html').resolve().as_uri())
  print(width,errors)
  p.screenshot(path='/tmp/s%d.png'%width)
  p.evaluate('answer(questions[topic][4])')
  assert 'Correct!' in p.inner_text('#feedback')
  for i in range(13):
   p.evaluate('go(%d)'%i)
   if p.evaluate('document.documentElement.scrollWidth>innerWidth'):print('overflow',width,i)
  frame=p.frames[-1]
  frame.locator('button:text("Check Answers")').click()
  print(frame.inner_text('#score')[:60])
  p.evaluate('go(9)')
  p.fill('#word','world')
  p.click('form button')
  assert p.locator('details').count()==1
  p.evaluate('go(11);theme();go(1);auth()')
  assert p.locator('dialog').is_visible()
  print(errors)
  p.close()
