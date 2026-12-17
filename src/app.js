import * as T from 'three'
import {World} from './world.js'
import {sky} from './sky.js'
import {finish} from './post.js'
import {buildBridge} from './bridge.js'
import {buildLandmarks} from './landmarks.js'
import {buildSubway} from './subway.js'
import {streets,lamplight} from './streets.js'
import {district} from './district.js'
import {buildTraffic} from './traffic.js'
import {buildWalkers} from './walkers.js'
import {controls} from './control.js'
import {finishes} from './finishes.js'
import {movingShadows} from './movingShadows.js'

const $=s=>document.querySelector(s)
async function progress(n){
  $('.track div').style.width=n+'%'
  await new Promise(resolve=>requestAnimationFrame(resolve))
}
async function start(){
  await progress(14)
  const scene=new T.Scene()
  const renderer=new T.WebGLRenderer({canvas:$('#view'),antialias:false,powerPreference:'high-performance',alpha:false})
  const camera=new T.PerspectiveCamera(66,innerWidth/innerHeight,.055,1200)
  const w=new World(scene)
  const sun=sky(w,renderer)
  await progress(24)
  const [tide]=await Promise.all([streets(w),finishes(w)])
  await progress(39)
  buildBridge(w)
  buildLandmarks(w)
  buildSubway(w)
  await progress(54)
  await district(w)
  lamplight(w)
  w.flush()
  await progress(66)
  const staticCount=scene.children.length
  const traffic=buildTraffic(w),walkers=await buildWalkers(w)
  const moving=movingShadows(renderer,camera,scene,sun.sun,scene.children.slice(staticCount))
  const post=finish(renderer,camera,moving)
  function resize(level){
    const cap=Math.sqrt([1.1,2.7,7.7][level]*1e6/(innerWidth*innerHeight))
    const ratio=Math.min(cap,[.85,Math.min(devicePixelRatio,1.45),Math.min(devicePixelRatio*1.44,2.25)][level])
    renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight,false)
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
    const pixels=[1536,3072,4096][level]
    if(pixels!==sun.sun.shadow.mapSize.x){
      sun.sun.shadow.mapSize.set(pixels,pixels)
      sun.sun.shadow.map?.dispose();sun.sun.shadow.map=null
      renderer.shadowMap.needsUpdate=true
    }
    post.resize()
  }
  await progress(74)
  const state=controls({w,camera,traffic,walkers,sun,resize})
  sun.reflections()
  window.addEventListener('resize',()=>resize(state.quality))
  let prev=0
  function frame(ms){
    const now=ms/1000,dt=prev?Math.min(.084,now-prev):0
    prev=now
    state.update(dt,now)
    const p=camera.position
    traffic(dt,p);walkers(dt,p)
    tide.value+=dt
    w.cull(p,state.quality===0)
    sun.follow(p)
    post.draw(scene,state.quality===0,state.period)
    state.after()
  }
  await progress(85)
  frame(performance.now())
  await progress(100)
  $('#load').classList.add('end')
  setTimeout(()=>$('#load')?.remove(),500)
  renderer.setAnimationLoop(frame)
}
start().catch(e=>{
  console.error(e)
  $('#load p').textContent='3D表示を開始できませんでした。WebGL 2 対応のブラウザでお試しください。'
})
