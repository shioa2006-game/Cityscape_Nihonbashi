from pathlib import Path
from playwright.sync_api import sync_playwright
import subprocess
Path('work').mkdir(exist_ok=True)
# Exercise movement, area bounds and the six presets with deterministic simulation time.
js = """const fs=require('node:fs');
const result=require('esbuild').buildSync({
 stdin:{contents:fs.readFileSync('src/app.js','utf8').replace('renderer.setAnimationLoop(frame)', 'window.test={w,camera,frame,state,traffic}'),resolveDir:process.cwd()+'/src'},
 write:false,bundle:true,minify:true,loader:{'.png':'dataurl','.jpg':'dataurl','.hdr':'binary'}})
process.stdout.write(result.outputFiles[0].contents)"""
bundle=subprocess.check_output(['node','-e',js]).decode()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1440,'height':900})
 p.on('console',lambda m:print(m.text[:400],flush=True))
 p.on('pageerror',lambda e:print(e))
 p.set_content(Path('src/index.html').read_text(encoding='utf8').replace('<!--STYLE-->','<style>'+Path('src/view.css').read_text(encoding='utf8')+'</style>'))
 p.add_script_tag(content=bundle)
 p.wait_for_function('window.test!==undefined',timeout=60000)
 p.wait_for_timeout(520)
 def snap(i):
    p.evaluate('test.frame(performance.now())')
    p.screenshot(path=f'work/check{i}.jpg',quality=94)
 def pos():
    print(p.evaluate('test.camera.position.toArray()'),flush=True)
 p.keyboard.press('h')
 p.evaluate('test.camera.position.x=11.86')
 snap(0)
 p.keyboard.press('g')
 p.evaluate('test.camera.position.y=88')
 p.keyboard.down('ArrowDown')
 p.evaluate('test.state.update(.492,1)')
 p.keyboard.up('ArrowDown')
 snap(1)
 p.keyboard.press('g')
 for i in range(6):
    p.keyboard.press('m')
    p.locator('#list button').nth(i).click()
    pos()
    if i in [2,4,5]:snap(i)
 print('Testing walking corridors', flush=True)
 print(p.evaluate("""()=>{
 const {w}=test;
 return [-1,1].map(side=>[11.2,11.55,11.75,12].map(x=>[side*x,w.blockers.filter(([a,b,c,d])=>side*x>a-.265&&side*x<c+.265&&d>-441&&b<441).length]))
 }"""),flush=True)
 p.keyboard.press('Home')
 p.evaluate('test.camera.position.set(11.75,1.79,440.9)')
 p.keyboard.down('ArrowRight')
 p.evaluate('test.state.update(.536/1.74,1)')
 p.keyboard.up('ArrowRight')
 p.keyboard.down('Shift')
 p.keyboard.down('w')
 p.evaluate('for(let i=0;i<9600;i++){test.state.update(1/60,1)}')
 pos()
 assert p.evaluate('test.camera.position.z < -440')
 p.keyboard.up('w')
 p.keyboard.up('Shift')
 p.keyboard.press('Home')
 p.keyboard.press('g')
 p.keyboard.down('e')
 p.evaluate('for(let i=0;i<300;i++)test.state.update(1/60,2)')
 assert p.evaluate('test.camera.position.y>50')
 p.keyboard.up('e')
 p.keyboard.press('g')
 pos()
 assert p.evaluate('Math.abs(test.camera.position.z+136)<.1')
 b.close()
