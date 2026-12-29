"""Run with Python Playwright and Chromium installed."""
import os
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
ROOT = Path(__file__).resolve().parents[1]
server = ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(ROOT/'public')))
Thread(target=server.serve_forever,daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}'
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
        page=browser.new_page(viewport={'width':1366,'height':768})
        failures=[]
        external=[]
        page.on('pageerror',lambda err:failures.append(str(err)))
        page.on('request',lambda req:external.append(req.url) if not req.url.startswith(url) else None)
        page.goto(url)
        expect(page.get_by_role('heading',name='Choose a chapter')).to_be_visible()
        expect(page.locator('.chapter')).to_have_count(11)
        expect(page.locator('.chapter:disabled')).to_have_count(10)
        page.get_by_role('button',name='Speak: On').click()
        expect(page.get_by_role('button',name='Speak: Off')).to_be_visible()
        page.get_by_role('button',name='1. Off-Screen Menu').click()
        expect(page.get_by_role('button',name='Next',exact=True)).to_be_disabled()
        expect(page.locator('.coach > :last-child')).to_have_class('progress')
        expect(page.locator('.step-label')).to_have_count(0)
        page.get_by_role('button',name='Look Below the Screen').click()
        expect(page.get_by_role('progressbar')).to_have_attribute('aria-valuetext', 'Page 2 of 9')
        expect(page.locator('.tool')).to_have_count(6)
        page.get_by_role('button',name='Next',exact=True).click()
        expect(page.locator('.tool.highlight')).to_have_attribute('aria-label','Help, highlighted')
        expect(page.locator('.tool img')).to_have_count(6)
        for image in page.locator('.tool img').all():
            expect(image).to_be_visible()
            assert image.evaluate('(e) => e.complete && e.naturalWidth > 0')
            assert '/assets/tdcontrol/' in image.get_attribute('src') or image.get_attribute('src').startswith('assets/tdcontrol/')
        page.get_by_role('button',name='Menu',exact=True).click()
        page.reload()
        expect(page.get_by_role('button',name='Speak: Off')).to_be_visible()
        page.get_by_role('button',name='Continue · Off-Screen Menu').click()
        expect(page.get_by_role('progressbar')).to_have_attribute('aria-valuetext', 'Page 3 of 9')
        page.get_by_role('button',name='Previous',exact=True).click()
        expect(page.get_by_role('progressbar')).to_have_attribute('aria-valuetext', 'Page 2 of 9')
        page.get_by_role('button',name='Previous',exact=True).click()
        expect(page.get_by_role('button',name='Next',exact=True)).to_be_disabled()
        page.get_by_role('button',name='Look Below the Screen').click()
        for step in range(3,9):
            page.get_by_role('button',name='Next',exact=True).click()
            expect(page.get_by_role('progressbar')).to_have_attribute('aria-valuetext', f'Page {step} of 9')
            expect(page.locator('.tool.highlight')).to_have_count(1)
            assert page.locator('.scene').evaluate('(e)=>e.scrollWidth<=e.clientWidth')
        page.screenshot(path='/tmp/tdtrainer-lesson.png',full_page=True)
        page.get_by_role('button',name='Next',exact=True).click()
        expect(page.get_by_role('progressbar')).to_have_attribute('aria-valuetext', 'Page 9 of 9')
        expect(page.locator('.tool')).to_have_count(0)
        expect(page.get_by_role('button',name='Look Below the Screen')).to_have_count(0)
        page.get_by_role('button',name='Next',exact=True).click()
        expect(page.get_by_role('heading',name='Chapter complete')).to_be_visible()
        page.get_by_role('button',name='Return to chapters').click()
        expect(page.get_by_text('Completed · replay')).to_be_visible()
        page.reload()
        expect(page.get_by_text('Completed · replay')).to_be_visible()
        page.screenshot(path='/tmp/tdtrainer-menu.png',full_page=True)
        page.get_by_role('button',name='Privacy',exact=True).click()
        expect(page.get_by_role('dialog')).to_be_visible()
        page.get_by_role('button',name='Close',exact=True).click()
        expect(page.get_by_role('dialog')).not_to_be_visible()
        for width,height in [(390,844),(820,1180),(1920,1080)]:
            page.set_viewport_size({'width':width,'height':height})
            assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
            page.get_by_role('button',name='1. Off-Screen Menu').click()
            page.get_by_role('button',name='Look Below the Screen').click()
            assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
            page.get_by_role('button',name='Menu',exact=True).click()
        assert not failures, failures
        assert not external, external
        browser.close()
    print('PASS: chapter navigation, gating, highlights, resume, completion, privacy dialog, responsive widths, no page errors and no external requests.')
finally:
    server.shutdown()
