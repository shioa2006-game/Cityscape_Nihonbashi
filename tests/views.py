"""Freeze the scene at the same world coordinates for material and light comparisons."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import subprocess,sys
out=Path('work') / sys.argv[1]
out.mkdir(exist_ok=True,parents=True)
views=[
  (11.26,-136,.536,.213),   # Mitsukoshi
  (9,-146,.663,-.126),       # taxi
  (-10.93,-143,1.227,.109),  # display
  (10.08,6.3,-.31,.335),    # kirin
  (10.35,-224,.57,.225),     # Mitsui
  (-11.18,378,-.614,.224),   # Takashimaya
  (-11.75,-82,-.193,.177),   # pavement
  (11.6,-152,.03,.012),      # pedestrians
  (-10.4,30.9,-.158,.156),   # bridge
  (2.5,-108,.1,-.232),       # asphalt
  (11.26,-136,.536,.213,2),  # night
  (-11.18,378,-.614,.224,1), # sunset
  (-10.1,-228,-.67,.32),     # office
  (11.6,-135,.362,-.05),     # sidewalk
  (11.2,-145.92,-.329,-.26,0,1.59),    # east pavement
  (-11.15,-150.74,.328,-.24,0,1.59),    # west pavement
  (8.67,-148.9,.655,-.132,0,1.26),      # taxi
  (-10.96,-198.07,.35,-.196,0,1.60),    # Mitsukoshi
  (-11.5,-60.27,.364,-.262,0,1.58),     # street
  (2.28,-155.37,-.96,-.093,0,1.329),    # taxi side
  (1.9,-163.86,.795,-.18,0,1.367),      # sedan
]
js="""const fs=require('node:fs');
 const result=require('esbuild').buildSync({
 stdin:{contents:fs.readFileSync('src/app.js','utf8').replace('renderer.setAnimationLoop(frame)', `window.photo=([x,z,yaw,pitch,time=0,y=1.78])=>{
  camera.position.set(x,y,z);camera.rotation.set(pitch,yaw,0,'YXZ')
  if(state.period!==time)document.querySelectorAll('#time button')[time].click()
  const p=camera.position
  traffic(0,p);walkers(0,p);w.cull(p,false);sun.follow(p)
  post.draw(scene,false,time)
 }`),resolveDir:process.cwd()+'/src'},
 write:false,bundle:true,minify:true,loader:{'.png':'dataurl','.jpg':'dataurl','.webp':'dataurl','.hdr':'binary','.glb':'binary'}})
process.stdout.write(result.outputFiles[0].contents)"""
if 'before' in sys.argv[1]:
 js=js.replace("'src/app.js'","'work/previous/src/app.js'").replace("+'/src'","+'/work/previous/src'")
bundle=subprocess.check_output(['node','-e',js]).decode()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader'])
 size=544 if 'thumb' in sys.argv[1] else 1360
 p=b.new_page(viewport={'width':size,'height':int(size*.625)})
 p.on('console',lambda m:print(m.text[:1900],flush=True))
 p.on('pageerror',lambda e:print(e,flush=True))
 p.set_content(Path('src/index.html').read_text(encoding='utf8').replace('<!--STYLE-->','<style>'+Path('src/view.css').read_text(encoding='utf8')+' #hud,#load,#notice{display:none}</style>'))
 p.add_script_tag(content=bundle)
 p.wait_for_function('typeof window.photo==="function"',timeout=60000)
 if 'full' in sys.argv[1]:p.evaluate("document.querySelectorAll('#quality button')[2].click()")
 for i in (list(map(int,sys.argv[2:])) or range(len(views))):
    p.evaluate('pos=>window.photo(pos)',views[i])
    p.screenshot(path=out/f'{i}.jpg',quality=95)
 print('Rendered',out,flush=True)
 b.close()
