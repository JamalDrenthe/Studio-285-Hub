"""Authenticated navigation regression against isolated demo-studio285 only."""
import os
from playwright.sync_api import sync_playwright, expect
assert os.environ.get('FIREBASE_AUTH_EMULATOR_HOST') == '127.0.0.1:9198'
assert os.environ.get('FIRESTORE_EMULATOR_HOST') == '127.0.0.1:8186'
origin = 'http://127.0.0.1:4192'
allowed = (origin+'/', 'http://127.0.0.1:9198/', 'http://127.0.0.1:8186/')
labels = [
    ('Overzicht', 'Welkom, Alpha Demo'), ('Projecten', 'Projecten'),
    ('Presets', 'Presets'), ('Music Drive', 'Music Drive'),
    ('Quantum Feed', 'Quantum Feed'), ('VoiceNotes', 'VoiceNotes'),
    ('Knowledge OS', 'Knowledge OS'), ('Studio Chat', 'Studio Chat'),
    ('Rechtenkluis', 'Beats & rechtenkluis'), ('Account & beveiliging', 'Account & beveiliging'),
    ('API & integraties', 'API & integraties'), ('Lidmaatschap & opslag', 'Lidmaatschap & opslag'),
]
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'), headless=True,
        args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--proxy-server=http://127.0.0.1:9',
              '--proxy-bypass-list=127.0.0.1;localhost','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1'])
    context = browser.new_context(viewport={'width':390,'height':844}, service_workers='block', reduced_motion='reduce')
    context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(allowed) else r.abort())
    context.route_web_socket('**/*',lambda ws:ws.close())
    page = context.new_page()
    page.goto(origin+'/hub/')
    page.get_by_label('Gebruikersnaam',exact=True).fill('hub-alpha')
    page.get_by_label('Wachtwoord',exact=True).fill('fixture-only')
    page.get_by_role('button',name='Inloggen',exact=True).click()
    expect(page.get_by_text('Welkom, Alpha Demo',exact=True)).to_be_visible(timeout=30000)
    expect(page.get_by_text('Starter',exact=True).first).to_be_visible(timeout=20000)
    toggle=page.get_by_role('button',name='Hub menu openen')
    dialog=page.get_by_role('dialog',name='Member Hub')
    nav=page.get_by_role('navigation',name='Hub navigatie')
    close=page.get_by_role('button',name='Hub menu sluiten')
    def assert_closed():
        expect(toggle).to_have_attribute('aria-expanded','false')
        expect(dialog).not_to_be_visible()
        expect(nav).not_to_be_visible()
        expect(toggle).to_be_visible()
    def open_menu():
        toggle.click()
        expect(dialog).to_be_visible()
        expect(toggle).to_have_attribute('aria-expanded','true')
        expect(close).to_be_focused()
        expect(nav.get_by_role('button')).to_have_count(len(labels))
        assert not nav.get_by_role('button',name='Beheer',exact=True).count()
    def go(label):
        open_menu()
        nav.get_by_role('button',name=label,exact=True).click()
        assert_closed()
        expect(toggle).to_be_focused()
    def no_overflow():
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), page.evaluate('({width:innerWidth,scroll:document.documentElement.scrollWidth})')
    for width in [320,360,375,390,414,480,600,768,820,850,851,1024,1280,1440,1920,2560,3840]:
        page.set_viewport_size({'width':width,'height':844})
        assert_closed()
        no_overflow()
        open_menu()
        assert dialog.evaluate('(d)=>d.scrollWidth <= d.clientWidth+1')
        expect(nav.get_by_role('button',name='Overzicht',exact=True)).to_have_attribute('aria-current','page')
        page.keyboard.press('Escape')
        assert_closed()
        expect(toggle).to_be_focused()
    for width,height in [(320,640),(390,844),(768,1024),(1440,900)]:
        page.set_viewport_size({'width':width,'height':height})
        for label,heading in labels:
            go(label)
            expect(page.locator('main').get_by_role('heading',name=heading,exact=True).first).to_be_visible(timeout=15000)
            no_overflow()
            open_menu()
            expect(nav.get_by_role('button',name=label,exact=True)).to_have_attribute('aria-current','page')
            close.click()
            assert_closed()
        go('Overzicht')
        print('all 12 member routes and reopening',width,height,flush=True)
    # Active form remains mounted while opening, closing and resizing.
    go('Account & beveiliging')
    field=page.get_by_label('Artiestennaam',exact=True)
    expect(field).to_be_visible()
    field.fill('Unsaved local draft')
    open_menu()
    page.set_viewport_size({'width':844,'height':390})
    expect(dialog).to_be_visible()
    for _ in range(18):
        page.keyboard.press('Tab')
        assert page.evaluate("document.getElementById('hub-menu').contains(document.activeElement) || document.activeElement===document.body")
    page.keyboard.press('Escape')
    assert_closed()
    expect(toggle).to_be_focused()
    expect(field).to_have_value('Unsaved local draft')
    go('Overzicht')
    page.set_viewport_size({'width':1440,'height':900})
    open_menu()
    page.mouse.click(15,100)
    assert_closed()
    expect(toggle).to_be_focused()
    no_overflow()
    if os.environ.get('HUB_MENU_SCREENSHOTS'):
        for width,height in [(390,844),(768,1024),(1440,900)]:
            page.set_viewport_size({'width':width,'height':height})
            page.screenshot(path=f"{os.environ['HUB_MENU_SCREENSHOTS']}/hub-{width}-closed.png")
            open_menu()
            page.screenshot(path=f"{os.environ['HUB_MENU_SCREENSHOTS']}/hub-{width}-open.png")
            close.click()
    print('PASS: closed by default, all viewport boundaries, keyboard focus, escape, backdrop, active route, scroll, draft state, no overflow',flush=True)
    browser.close()
