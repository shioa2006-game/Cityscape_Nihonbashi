from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True)
    for width,height in ((1152,800),(393,852)):
        p=b.new_page(viewport={'width':width,'height':height},offline=True)
        err=[]
        p.on('pageerror',lambda e:err.append(str(e)))
        p.goto(Path('comparison.html').resolve().as_uri())
        assert p.locator('button').count()==7
        for i in (0,4,3,2,5,6,1):
            p.locator('nav button').nth(i).click()
            p.wait_for_function("Array.from(document.images).every(i=>i.complete&&i.naturalWidth===1360)")
        assert p.evaluate("document.body.scrollWidth<=innerWidth")
        slider=p.locator('input')
        slider.fill("44")
        slider.press('ArrowRight')
        assert p.evaluate("getComputedStyle(document.querySelector('figure')).getPropertyValue('--split').trim()")=='45%'
        assert not err,err
        p.screenshot(path=f'work/slider{width}.jpg')
        p.close()
    b.close()
    print('Seven image pairs and keyboard slider verified offline on desktop and mobile layouts.')
