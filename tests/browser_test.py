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
        browser = p.chromium.launch(**({'executable_path': os.environ['CHROMIUM']} if os.environ.get('CHROMIUM') else {}), args=['--no-sandbox'])
        page=browser.new_page(viewport={'width':1366,'height':768})
        failures=[]
        external=[]
        page.on('pageerror',lambda err:failures.append(str(err)))
        page.on('request',lambda req:external.append(req.url) if not req.url.startswith(url) else None)
        page.goto(url)
        expect(page.get_by_role('heading',name='Choose a chapter')).to_be_visible()
        expect(page.get_by_role('button',name='Save Progress',exact=True)).to_have_attribute('aria-pressed','true')
        assert page.evaluate('localStorage.length===0')
        assert page.locator('#speech').bounding_box()['x'] < page.locator('#save-progress').bounding_box()['x']
        page.get_by_role('button',name='Save Progress',exact=True).click()
        page.reload()
        expect(page.get_by_role('button',name='Save Progress',exact=True)).to_have_attribute('aria-pressed','false')
        page.get_by_role('button',name='Save Progress',exact=True).click()
        expect(page.get_by_role('button',name='Save Progress',exact=True)).to_have_attribute('aria-pressed','true')
        expect(page.locator('.chapter')).to_have_count(8)
        expect(page.locator('.chapter-icon')).to_have_count(8)
        for image in page.locator('.chapter-icon').all():
            expect(image).to_be_visible()
            assert image.evaluate('(e) => e.complete && e.naturalWidth > 0')
            expect(image).to_have_attribute('alt','')
        pager=page.get_by_role('navigation',name='Chapter pages')
        expect(pager.get_by_text('Page 1 of 2')).to_be_visible()
        expect(pager.get_by_role('button',name='Previous',exact=True)).to_be_disabled()
        expect(pager.get_by_role('button',name='Next',exact=True)).to_be_enabled()
        pager.get_by_role('button',name='Next',exact=True).click()
        expect(page.locator('.chapter')).to_have_count(3)
        expect(page.locator('.chapter-icon')).to_have_count(3)
        for image in page.locator('.chapter-icon').all():
            assert image.evaluate('(e) => e.complete && e.naturalWidth > 0')
        expect(pager.get_by_text('Page 2 of 2')).to_be_visible()
        expect(pager.get_by_role('button',name='Next',exact=True)).to_be_disabled()
        pager.get_by_role('button',name='Previous',exact=True).click()
        expect(page.locator('.chapter:disabled')).to_have_count(4)
        page.get_by_role('button',name='Speak',exact=True).click()
        expect(page.get_by_role('button',name='Speak',exact=True)).to_have_attribute('aria-pressed','false')
        page.get_by_role('button',name='1. Off-Screen Menu').click()
        expect(page.get_by_role('button',name='Next',exact=True)).to_be_disabled()
        expect(page.locator('.coach > :first-child')).to_have_text('Chapter 1: Off-Screen Menu')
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
        expect(page.get_by_role('button',name='Speak',exact=True)).to_have_attribute('aria-pressed','false')
        expect(page.get_by_text('In progress',exact=True)).to_be_visible()
        expect(page.get_by_role('button',name='Continue · Off-Screen Menu')).to_have_count(0)
        page.get_by_role('button',name='1. Off-Screen Menu').click()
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
        expect(page.get_by_role('heading',name='Choose a chapter')).to_be_visible()
        expect(page.get_by_text('Complete',exact=True)).to_be_visible()
        page.reload()
        expect(page.get_by_text('Complete',exact=True)).to_be_visible()
        page.screenshot(path='/tmp/tdtrainer-menu.png',full_page=True)
        page.get_by_role('link',name='Privacy',exact=True).click()
        expect(page.get_by_role('heading',name='Privacy Policy',exact=True)).to_be_visible()
        expect(page.get_by_role('button',name='Clear saved trainer data')).to_be_visible()
        page.get_by_role('button',name='Clear saved trainer data').click()
        expect(page.get_by_role('button',name='Cancel',exact=True)).to_be_focused()
        page.get_by_role('button',name='Cancel',exact=True).click()
        expect(page.get_by_role('status')).to_have_text('No saved data was changed.')
        page.get_by_role('link',name='Return to trainer',exact=True).first.click()
        expect(page.get_by_role('heading',name='Choose a chapter')).to_be_visible()
        expect(page.get_by_text('Complete',exact=True)).to_be_visible()
        # Supported landscape and portrait Windows display sizes, plus zoomed desktop.
        for width,height in [(912,520),(1024,600),(1140,575),(1180,600),(1260,690),(1280,720),(1366,768),(1920,1080),(2560,1440),(820,1180),(768,1024)]:
            page.set_viewport_size({'width':width,'height':height})
            assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
            menu_grid=page.locator('.chapter-grid').bounding_box()
            menu_pager=pager.bounding_box()
            assert menu_pager['y'] - (menu_grid['y'] + menu_grid['height']) >= 14
            for card in page.locator('.chapter').all():
                assert card.evaluate('(e) => e.scrollHeight <= e.clientHeight + 1'), (width,height,'clipped chapter card')
            if width>=900 and height>=520:
                assert menu_pager['y']+menu_pager['height'] <= height+1,(width,height,'pagination below viewport')
            page.get_by_role('button',name='1. Off-Screen Menu').click()
            expect(page.locator('footer')).not_to_be_visible()
            expect(page.locator('.navigation button')).to_have_count(5)
            expect(page.locator('.navigation button').nth(0)).to_have_text('Previous')
            expect(page.locator('.navigation button').nth(1)).to_have_text('Next')
            expect(page.locator('.navigation button').nth(3)).to_have_text('Menu')
            expect(page.locator('.navigation button').nth(4)).to_have_text('Speak: Off')
            expect(page.get_by_role('button',name='Maximize Simulator')).to_have_count(0)
            expect(page.get_by_role('button',name='Restore Layout')).to_have_count(0)
            coach=page.locator('.coach').bounding_box()
            simulator=page.locator('.desktop').bounding_box()
            controls=page.locator('.lesson-controls').bounding_box()
            scene=page.locator('.scene').bounding_box()
            def verify_geometry():
                for original, current in [(coach,page.locator('.coach').bounding_box()),(simulator,page.locator('.desktop').bounding_box()),(controls,page.locator('.lesson-controls').bounding_box())]:
                    for k in ('x','y','width','height'):
                        assert abs(original[k]-current[k])<1, (width,height,k,original,current)
                assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                assert page.evaluate('document.documentElement.scrollHeight <= window.innerHeight + 1'), (width,height,'vertical overflow')
                assert coach['y']+coach['height']<=controls['y']+1
                assert scene['y']+scene['height']<=controls['y']+1
                assert height-controls['y']-controls['height']<14
                for item in page.locator('.coach,.progress,.desktop,.navigation button,.tool').all():
                    box=item.bounding_box()
                    assert box['x']>=-1 and box['x']+box['width']<=width+1,(width,height,box)
                    assert box['y']>=-1 and box['y']+box['height']<=height+1,(width,height,box)
                assert abs(page.locator('.desktop').evaluate('(e)=>e.clientWidth/e.clientHeight')-16/9)<.02
                if width/height>1.6 and width>760:
                    assert abs(coach['height']-scene['height'])<1
                else:
                    assert abs(coach['width']-scene['width'])<1
            verify_geometry()
            page.get_by_role('button',name='Look Below the Screen').click()
            verify_geometry()
            for step in range(3,10):
                page.get_by_role('button',name='Next',exact=True).click()
                verify_geometry()
            page.get_by_role('button',name='Next',exact=True).click()
            expect(page.get_by_role('heading',name='Choose a chapter')).to_be_visible()
            # Chapter Two shares the same fixed coach/simulator/navigation layout.
            page.get_by_role('button',name='2. Dashboard').click()
            page.get_by_role('button',name='Restart Lesson').click()
            expect(page.get_by_role('progressbar')).to_have_attribute('aria-valuetext','Page 1 of 14')
            expect(page.get_by_role('button',name='Next',exact=True)).to_be_disabled()
            expect(page.locator('.tool')).to_have_count(0)
            coach=page.locator('.coach').bounding_box()
            simulator=page.locator('.desktop').bounding_box()
            controls=page.locator('.lesson-controls').bounding_box()
            scene=page.locator('.scene').bounding_box()
            verify_geometry()
            page.get_by_role('button',name='Look Below the Screen').click()
            expect(page.get_by_role('progressbar')).to_have_attribute('aria-valuetext','Page 2 of 14')
            expect(page.get_by_role('button',name='Next',exact=True)).to_be_disabled()
            expect(page.locator('.tool')).to_have_count(6)
            verify_geometry()
            page.get_by_role('button',name='Dashboard',exact=True).click()
            expect(page.get_by_role('progressbar')).to_have_attribute('aria-valuetext','Page 3 of 14')
            expect(page.locator('.dashboard-tool')).to_have_count(10)
            for icon in page.locator('.dashboard-tool img').all():
                assert icon.evaluate('(e) => e.complete && e.naturalWidth > 0')
            for step,label in enumerate(['Copy','Cut','Paste','Quick Calibration','Notepad','Settings','Sleep','Help','Exit or Restart','Close'],4):
                page.get_by_role('button',name='Next',exact=True).click()
                expect(page.get_by_role('progressbar')).to_have_attribute('aria-valuetext',f'Page {step} of 14')
                expect(page.locator('.dashboard-tool.highlight')).to_have_attribute('aria-label',label+', highlighted')
                verify_geometry()
                for item in page.locator('.dashboard-tool,.dashboard-label,.dashboard-icon').all():
                    box=item.bounding_box()
                    assert box['x']>=simulator['x']-1 and box['x']+box['width']<=simulator['x']+simulator['width']+1
                    assert box['y']>=simulator['y']-1 and box['y']+box['height']<=simulator['y']+simulator['height']+1
                if width==1366 and step==6:
                    page.screenshot(path='/tmp/tdtrainer-dashboard.png',full_page=True)
            page.get_by_role('button',name='Next',exact=True).click()
            expect(page.get_by_role('progressbar')).to_have_attribute('aria-valuetext','Page 14 of 14')
            expect(page.locator('.dashboard-review')).to_have_count(0)
            verify_geometry()
            page.get_by_role('button',name='Next',exact=True).click()
            expect(page.get_by_role('heading',name='Choose a chapter')).to_be_visible()
            expect(page.locator('.chapter').nth(1)).to_have_attribute('data-complete','true')
        # Chapter 3: interactive target gating, normal and zoomed layouts.
        for width,height in [(1366,768),(912,520),(320,640)]:
            calibration=browser.new_page(viewport={'width':width,'height':height})
            calibration.on('pageerror',lambda err:failures.append(str(err)))
            calibration.on('request',lambda req:external.append(req.url) if not req.url.startswith(url) else None)
            calibration.goto(url)
            calibration.get_by_role('button',name='3. Quick Calibrate').click()
            next_button=calibration.get_by_role('button',name='Next',exact=True)
            def click_visible(primary,alternative):
                item=calibration.locator(primary)
                if calibration.locator(alternative).is_visible():
                    item=calibration.locator(alternative)
                item.click()
            next_button.click()
            expect(next_button).to_be_disabled()
            click_visible('.desktop button.tool-action','.reflow-action')
            click_visible('.dashboard-action','.reflow-action')
            next_button.click()
            expect(calibration.locator('.calibration-feedback')).to_have_text('Simulated: Too high.')
            expect(calibration.locator('.calibration-feedback')).to_have_text('Simulated: Too low.',timeout=6000)
            click_visible('.calibration-playback','.calibration-playback-reflow')
            expect(calibration.get_by_role('button',name='Play demonstration')).to_be_visible()
            click_visible('.calibration-playback','.calibration-playback-reflow')
            for _ in range(7):
                next_button.click()
                assert calibration.evaluate('document.documentElement.scrollWidth <= innerWidth')
            expect(calibration.get_by_role('progressbar')).to_have_attribute('aria-valuetext','Page 12 of 18')
            field=calibration.locator('.accuracy-field').bounding_box()
            row=calibration.locator('.accuracy-field .calibration-controls').bounding_box()
            assert field['x'] <= row['x'] and row['x']+row['width'] <= field['x']+field['width']+1
            assert field['y'] <= row['y'] and row['y']+row['height'] <= field['y']+field['height']+1
            assert abs(row['x']+row['width']/2-field['x']-field['width']/2)<2
            assert field['y']+field['height']-row['y']-row['height'] < field['height']*.06
            click_visible('.calibration-control','.reflow-action')
            click_visible('.calibration-target','.calibration-alternatives button')
            expect(next_button).to_be_disabled()
            for _ in range(4):
                target=calibration.locator('.calibration-alternatives button:not([hidden])').first
                if not target.is_visible():
                    target=calibration.locator('.calibration-target:not([hidden])').first
                box=target.bounding_box()
                assert box['width']>=44 and box['height']>=44
                target.click()
            expect(calibration.get_by_role('progressbar')).to_have_attribute('aria-valuetext','Page 15 of 18')
            next_button.click()
            next_button.click()
            click_visible('.calibration-control','.reflow-action')
            expect(calibration.get_by_role('progressbar')).to_have_attribute('aria-valuetext','Page 18 of 18')
            next_button.click()
            expect(calibration.locator('.chapter').nth(2)).to_have_attribute('data-complete','true')
            calibration.close()
        # Chapter 4: guided pause/resume and persistent orange status line.
        for width,height in [(1366,768),(912,520),(320,640)]:
            pause=browser.new_page(viewport={'width':width,'height':height})
            pause.on('pageerror',lambda err:failures.append(str(err)))
            pause.on('request',lambda req:external.append(req.url) if not req.url.startswith(url) else None)
            pause.goto(url)
            pause.get_by_role('button',name='4. Pause Gaze').click()
            next_button=pause.get_by_role('button',name='Next',exact=True)
            video=pause.locator('.desktop .cat-video-media')
            expect(video).to_be_visible()
            expect(video).to_have_attribute('src','assets/cat-demo.mp4?v=1')
            assert video.evaluate('(e) => e.muted && e.loop && e.playsInline')
            pause.wait_for_function("() => { const v=document.querySelector('.cat-video-media'); return v && !v.paused && v.readyState>=2; }")
            video.evaluate('(e)=>{ window.originalCatVideo=e; }')
            next_button.click()
            assert video.evaluate('(e)=> e===window.originalCatVideo && !e.paused')
            toggle=pause.get_by_role('button',name='Pause sample video')
            toggle.click()
            assert video.evaluate('(e) => e.paused')
            pause.get_by_role('button',name='Play sample video').click()
            next_button.click()
            assert video.evaluate('(e)=> e===window.originalCatVideo')
            expect(next_button).to_be_disabled()
            def click_pause_action(primary,alternative):
                item=pause.locator(primary)
                if pause.locator(alternative).is_visible():
                    item=pause.locator(alternative)
                item.click()
            click_pause_action('.desktop button.reveal','.reflow-action')
            expect(next_button).to_be_disabled()
            click_pause_action('.desktop button.tool-action','.reflow-action')
            line=pause.locator('.paused-gaze-line')
            expect(line).to_be_visible()
            assert video.evaluate('(e)=> e===window.originalCatVideo && !e.paused')
            expect(pause.locator('.pause-flash')).to_have_attribute('src','assets/tdcontrol/pause-accent.svg?v=1')
            assert pause.locator('.pause-flash').evaluate('(e) => e.complete && e.naturalWidth > 0')
            next_button.click()
            expect(line).to_be_visible()
            click_pause_action('.desktop button.reveal','.reflow-action')
            expect(line).to_be_visible()
            expect(next_button).to_be_disabled()
            expect(pause.locator('.resume-tool .glyph')).to_have_attribute('src','assets/tdcontrol/resume.svg?v=1')
            assert pause.locator('.resume-tool .glyph').evaluate('(e) => e.complete && e.naturalWidth > 0')
            desktop=pause.locator('.desktop').bounding_box()
            indicator=line.bounding_box()
            assert abs(indicator['x']-desktop['x'])<2
            assert abs(indicator['width']-desktop['width'])<2
            assert abs(indicator['y']+indicator['height']-desktop['y']-desktop['height'])<2
            click_pause_action('.resume-tool','.reflow-action')
            expect(line).to_have_count(0)
            assert video.evaluate('(e)=> e===window.originalCatVideo && !e.paused')
            expect(pause.get_by_role('progressbar')).to_have_attribute('aria-valuetext','Page 8 of 9')
            expect(pause.get_by_role('heading',name='Helpful Tip')).to_be_visible()
            expect(pause.locator('#lesson-title .tip-icon')).to_be_visible()
            next_button.click()
            expect(pause.get_by_role('progressbar')).to_have_attribute('aria-valuetext','Page 9 of 9')
            assert video.evaluate('(e)=> e===window.originalCatVideo && !e.paused')
            next_button.click()
            expect(pause.locator('.chapter').nth(3)).to_have_attribute('data-complete','true')
            expect(video).to_have_count(0)
            assert pause.evaluate('window.originalCatVideo.paused && !window.originalCatVideo.hasAttribute("src")')
            pause.close()
        # Narrow CSS viewports approximate the available layout width at
        # increased browser zoom; separate tests override text spacing/size.
        for width,height in [(640,900),(320,640),(320,256)]:
            zoom=browser.new_page(viewport={'width':width,'height':height})
            zoom.goto(url)
            assert zoom.evaluate('document.documentElement.scrollWidth <= innerWidth')
            zoom.get_by_role('button',name='2. Dashboard').click()
            expect(zoom.locator('.lesson-view')).to_have_class('lesson-view scroll-layout')
            expect(zoom.get_by_role('button',name='Reveal Off-Screen Menu')).to_be_visible()
            zoom.get_by_role('button',name='Reveal Off-Screen Menu').click()
            zoom.get_by_role('button',name='Select Dashboard').click()
            expect(zoom.locator('.reflow-tools')).to_be_visible()
            for _ in range(11):
                assert zoom.evaluate('document.documentElement.scrollWidth <= innerWidth')
                assert zoom.locator('.coach').evaluate('(e)=>e.scrollHeight<=e.clientHeight+2')
                assert zoom.locator('.desktop').evaluate('(e)=>Math.abs(e.clientWidth/e.clientHeight-16/9)<.03')
                zoom.get_by_role('button',name='Next',exact=True).click()
            zoom.get_by_role('button',name='Next',exact=True).click()
            expect(zoom.get_by_role('heading',name='Choose a chapter')).to_be_visible()
            zoom.close()
        spacing=browser.new_page(viewport={'width':1366,'height':768})
        spacing.goto(url)
        spacing.get_by_role('button',name='2. Dashboard').click()
        spacing.add_style_tag(content=':root{font-size:32px!important} *{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important} p{margin-bottom:2em!important}')
        expect(spacing.locator('.lesson-view')).to_have_class('lesson-view scroll-layout')
        assert spacing.evaluate('document.documentElement.scrollWidth <= innerWidth')
        spacing.get_by_role('button',name='Reveal Off-Screen Menu').click()
        spacing.get_by_role('button',name='Select Dashboard').click()
        assert spacing.locator('.coach').evaluate('(e)=>e.scrollHeight<=e.clientHeight+2')
        spacing.get_by_role('button',name='Menu',exact=True).click()
        assert spacing.evaluate('document.documentElement.scrollWidth <= innerWidth')
        for card in spacing.locator('.chapter').all():
            assert card.evaluate('(e)=>e.scrollHeight<=e.clientHeight+2')
        spacing.close()
        # End-to-end keyboard navigation and narration stop.
        keyboard=browser.new_page(viewport={'width':1366,'height':768})
        keyboard.goto(url)
        keyboard.get_by_role('button',name='2. Dashboard').focus()
        keyboard.keyboard.press('Enter')
        expect(keyboard.locator('#lesson-title')).to_be_focused()
        expect(keyboard.locator('#lesson-title')).to_have_attribute('aria-describedby','lesson-position lesson-action-instruction')
        expect(keyboard.locator('#lesson-position')).to_have_text('Chapter 2: Dashboard. Page 1 of 14.')
        expect(keyboard).to_have_title('Find the Off-Screen Menu | Chapter 2: Dashboard | TD Control Trainer')
        keyboard.keyboard.press('Escape')
        expect(keyboard.get_by_role('button',name='Speak',exact=True)).to_have_attribute('aria-pressed','false')
        expect(keyboard.locator('#announcement')).to_have_text('Lesson narration off.')
        expect(keyboard.locator('#lesson-title')).to_be_focused()
        keyboard.keyboard.press('Tab')
        expect(keyboard.get_by_role('button',name='Look Below the Screen')).to_be_focused()
        keyboard.keyboard.press('Enter')
        expect(keyboard.locator('#lesson-position')).to_have_text('Chapter 2: Dashboard. Page 2 of 14.')
        expect(keyboard.locator('#lesson-title')).to_be_focused()
        keyboard.keyboard.press('Tab')
        expect(keyboard.get_by_role('button',name='Dashboard',exact=True)).to_be_focused()
        keyboard.keyboard.press('Enter')
        expect(keyboard.locator('#lesson-position')).to_have_text('Chapter 2: Dashboard. Page 3 of 14.')
        expect(keyboard.locator('#announcement')).to_have_text('')
        keyboard.get_by_role('button',name='Menu',exact=True).click()
        expect(keyboard.get_by_role('heading',name='Choose a chapter')).to_be_focused()
        expect(keyboard).to_have_title('TD Control Trainer')
        keyboard.close()
        # Check the transparent hit area and high-contrast indicators.
        targets=browser.new_page(viewport={'width':912,'height':520})
        targets.goto(url)
        targets.get_by_role('button',name='2. Dashboard').click()
        expect(targets.locator('.simulation-cue')).to_have_text('Select: Look Below the Screen')
        targets.get_by_role('button',name='Look Below the Screen').click()
        expect(targets.locator('.menu-action-label')).to_have_text('Select: Dashboard')
        target=targets.get_by_role('button',name='Dashboard',exact=True)
        if targets.locator('.lesson-view').get_attribute('class')=='lesson-view':
            assert target.evaluate('''e=>{
              const r=e.getBoundingClientRect(), s=getComputedStyle(e,'::before');
              return r.width-parseFloat(s.left)-parseFloat(s.right)>=43
                  && r.height-parseFloat(s.top)-parseFloat(s.bottom)>=43
                  && e.contains(document.elementFromPoint(r.left+r.width/2+21,r.top+r.height/2));
            }''')
        else:
            expect(targets.get_by_role('button',name='Select Dashboard')).to_be_visible()
        targets.emulate_media(forced_colors='active')
        assert target.evaluate("e=>getComputedStyle(e,'::after').borderTopStyle==='dashed'")
        target.click()
        targets.get_by_role('button',name='Next',exact=True).click()
        expect(targets.locator('.simulation-cue')).to_have_text('Review: Copy')
        assert targets.locator('.dashboard-tool.highlight .dashboard-icon').evaluate("e=>getComputedStyle(e,'::after').borderTopStyle==='solid'")
        targets.close()
        # Separate browser context: test privacy page at narrow widths and
        # confirm that clearing removes only the trainer entry.
        private_page=browser.new_page(viewport={'width':320,'height':640})
        private_page.goto(url+'/privacy.html')
        expect(private_page.get_by_role('heading',name='Privacy Policy',exact=True)).to_be_visible()
        assert private_page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
        private_page.evaluate("localStorage.setItem('td-control-trainer-web-v1','fixture');localStorage.setItem('td-control-trainer-storage-choice-v1','on');localStorage.setItem('unrelated-key','keep')")
        private_page.get_by_role('button',name='Clear saved trainer data').click()
        private_page.get_by_role('button',name='Confirm clear').click()
        expect(private_page.get_by_role('status')).to_have_text('Saved trainer data cleared from this browser.')
        assert private_page.evaluate("localStorage.getItem('td-control-trainer-web-v1')===null && localStorage.getItem('td-control-trainer-storage-choice-v1')==='off' && localStorage.getItem('unrelated-key')==='keep'")
        expect(private_page.get_by_role('button',name='Clear saved trainer data')).to_be_focused()
        private_page.close()
        mobile=browser.new_page(viewport={'width':390,'height':844},user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)')
        mobile.goto(url)
        expect(mobile.get_by_role('heading',name='Use a Windows computer or tablet')).to_be_visible()
        expect(mobile.locator('.chapter')).to_have_count(0)
        mobile.get_by_role('link',name='Accessibility',exact=True).click()
        expect(mobile.get_by_role('heading',name='Accessibility',exact=True)).to_be_visible()
        assert mobile.evaluate('document.documentElement.scrollWidth <= innerWidth')
        mobile.close()
        nojs=browser.new_page(viewport={'width':320,'height':640},java_script_enabled=False)
        nojs.goto(url)
        expect(nojs.get_by_role('heading',name='JavaScript is needed for training')).to_be_visible()
        expect(nojs.get_by_role('button',name='Speak',exact=True)).to_be_disabled()
        nojs.get_by_role('link',name='Accessibility and help').click()
        expect(nojs.get_by_role('heading',name='Accessibility',exact=True)).to_be_visible()
        nojs.get_by_role('link',name='Privacy Policy',exact=True).click()
        expect(nojs.get_by_role('heading',name='Privacy Policy',exact=True)).to_be_visible()
        expect(nojs.get_by_text('JavaScript is disabled',exact=False)).to_be_visible()
        nojs.close()
        assert not failures, failures
        assert not external, external
        browser.close()
    print('PASS: chapter navigation, gating, highlights, resume, completion, privacy page and storage reset, responsive widths, no page errors and no external requests.')
finally:
    server.shutdown()


