import * as T from 'three'
import {footHeight,junctions} from './streets.js'
import spot0 from '../assets/spot0.jpg'
import spot1 from '../assets/spot1.jpg'
import spot2 from '../assets/spot2.jpg'
import spot3 from '../assets/spot3.jpg'
import spot4 from '../assets/spot4.jpg'
import spot5 from '../assets/spot5.jpg'

const $=s=>document.querySelector(s)
const clamp=T.MathUtils.clamp
const spots=[
 ['日本橋三越本店','Mitsukoshi',spot0,11.26,-136,.536,.213],
 ['日本橋・麒麟像','Kirin Statues',spot1,10.08,6.3,-.31,.335],
 ['日本橋南詰','Nihonbashi Bridge',spot2,-10.4,30.9,-.158,.156],
 ['三井本館','Mitsui Main Building',spot3,10.35,-224,.57,.225],
 ['日本橋髙島屋','Takashimaya',spot4,-11.18,378,-.614,.224],
 ['室町の店先','Muromachi',spot5,-11.75,-82,-.193,.177]
]
function address(p){
  const z=p.z
  if(Math.abs(z)<24.55)return ['日本橋','日本橋川']
  if(Math.abs(z)<42 && Math.abs(p.x)>15)return ['日本橋川','川沿い']
  if(z< -315)return ['室町三丁目','中央通り']
  if(z< -220)return ['三井本館前','室町二丁目']
  if(z< -65)return ['三越前','中央通り']
  if(z<0)return ['日本橋北詰','中央通り']
  if(z<58)return ['日本橋南詰','中央通り']
  if(z<154)return ['日本橋一丁目','中央通り']
  if(z<185)return ['日本橋交差点','永代通り']
  if(z<280)return ['日本橋駅前','中央通り']
  if(z<385)return ['髙島屋前','中央通り']
  return ['日本橋三丁目','中央通り']
}
function map(w,p,yaw,fly){
  const c=$('#minimap').getContext('2d')
  const scale=fly?.83:1.91
  c.setTransform(1,0,0,1,168,168)
  c.clearRect(-168,-168,336,336)
  c.save();c.scale(scale,scale);c.translate(-p.x,-p.z)
  c.fillStyle='#87b6cc9e';c.fillRect(-400,-24.56,800,49.12)
  c.fillStyle='#3c4551';c.fillRect(-13.4,-24.56,26.8,49.12)
  c.fillStyle='#e4edf6a8';c.strokeStyle='#fff9';c.lineWidth=.4
  for(const [x,z,b,d] of w.land){
    const n=Math.max(1,Math.round(b/29))
    if(Math.abs(z-p.z)>290)continue
    for(let i=0;i<n;i++){
      const xx=x-b/2+i*b/n
      c.fillStyle='#b9c9d150';c.fillRect(xx+1,z-d/2+.8,b/n-2,d-1.6)
      c.strokeRect(xx+1,z-d/2+.8,b/n-2,d-1.6)
    }
  }
  c.lineWidth=1.45;c.strokeStyle='#e3dfdcb0';c.beginPath()
  for(const s of [-1,1]){
    c.moveTo(s*9,-580);c.lineTo(s*9,580)
    for(const [z,b] of junctions){
      c.moveTo(s*10,z);c.lineTo(s*170,z)
    }
  }
  c.stroke()
  c.fillStyle='#e4ebf779'
  for(const s of [-1,1])for(let x=0;x<6;x++)c.fillRect(s*10,(-53+7.5)+x*1.33,s*5,.65)
  c.restore()
  c.save();c.rotate(-yaw)
  const beam=c.createRadialGradient(0,0,0,0,0,144)
  beam.addColorStop(0,'#ffb17dbd');beam.addColorStop(1,'#ffb17d00')
  c.fillStyle=beam;c.beginPath();c.moveTo(0,0);c.arc(0,0,144,-2.17,-.97);c.fill()
  c.beginPath();c.moveTo(0,-24);c.lineTo(15,15);c.lineTo(0,9);c.lineTo(-15,15);c.closePath()
  c.lineWidth=3.4;c.lineJoin='round';c.strokeStyle='#fff';c.fillStyle='#ed6248'
  c.shadowColor='#1b2428';c.shadowBlur=8;c.fill();c.stroke()
  c.restore()
  c.strokeStyle='#ffffff9e';c.lineWidth=1.8
  for(let j=0;j<36;j++){
    c.rotate(Math.PI/18)
    if(j===35)continue
    c.beginPath();c.moveTo(0,-165);c.lineTo(0,j%9===8?-150:-159);c.stroke()
  }
  c.font='bold 25px Arial';c.textAlign='center';c.shadowBlur=4;c.shadowColor='#0c151c';c.fillStyle='white';c.fillText('N',0,-131)
  c.shadowBlur=0
  const [here,street]=address(p)
  $('#here').textContent=fly?'自由飛行':here
  $('#street').textContent=fly?Math.round(p.y)+' m':street
}

export function controls({w,camera,traffic,walkers,sun,resize}){
  let yaw=0,pitch=0,travel=0,speed=0,bob=0,dy=0,dx=0,lastMap=-1,shot=false
  let flight=false,drag=null,timer,timer2,timer3,lift=0
  const keys=new Set(),stick=new T.Vector2(),canvas=$('#view'),p=camera.position
  const hud=$('#hud'),prefs=$('#options'),places=$('#places'),ground=new T.Vector3()
  const state={quality:1,period:0}
  const held=key=>Number(keys.has(key))
  const blocked=(x,z)=>Math.abs(x)>98||Math.abs(z)>441||
    (Math.abs(z)<24.96&&Math.abs(x)>12.86)||
    w.blockers.some(([l,t,r,b])=>x>l-.264&&x<r+.264&&z>t-.264&&z<b+.264)
  function say(text,ms=2100){
    clearTimeout(timer)
    $('#notice').textContent=text
    $('#notice').classList.add('show')
    timer=setTimeout(()=>$('#notice').classList.remove('show'),ms)
  }
  function hints(){
    $('#hints').classList.remove('fade');clearTimeout(timer2)
    timer2=setTimeout(()=>$('#hints').classList.add('fade'),6700)
  }
  function select(id,n){
    $(id).querySelectorAll('button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===n)))
  }
  function reset(){
    keys.clear();stick.set(0,0);lift=0;drag=null;dx=dy=speed=0
    $('#stick span').style.transform=''
  }
  function period(i){
    state.period=i;sun.apply(i);select('#time',i)
  }
  function fly(on){
    if(flight===on)return
    flight=on;reset()
    if(on){
      ground.copy(p)
      p.y=Math.max(p.y,3.9)
    }else p.copy(ground)
    hud.classList.toggle('flying',on)
    $('#mod').textContent=on?'Q / E':'Shift'
    $('#dash').textContent=on?'下降・上昇':'走る'
    select('#mode',Number(on));hints()
  }
  function jump(i){
    const [name,,,x,z,y,a]=spots[i]
    fly(false);reset()
    p.set(x,1.64+footHeight(x,z),z)
    if(blocked(x,z))p.x=Math.sign(x)*11.84
    yaw=y;pitch=a
    if(places.open){places.close();say(name,1300)}
    lastMap=-1
  }
  function quality(i){
    state.quality=i;select('#quality',i);resize(i)
  }
  function dialog(el){
    reset()
    if(document.pointerLockElement)document.exitPointerLock()
    if(el.open)el.close()
    else el.showModal()
  }
  function pointer(e){
    const unit=Number($('#sensitivity').value)*.000029
    yaw-=e[0]*unit;pitch=clamp(pitch-e[1]*unit,-1.51,1.51)
  }
  function fullscreen(){
    const action=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
    action?.catch(()=>say('全画面に切り替えられませんでした'))
  }
  function unlock(){
    hud.classList.toggle('locked',!!document.pointerLockElement)
    $('#look').textContent=document.pointerLockElement?'Esc で解除':'ドラッグで見回す'
    reset();hints()
  }
  function requestShot(){shot=true}
  state.after=()=>{
    if(!shot)return
    shot=false
    canvas.toBlob(blob=>{
      if(!blob){say('写真を保存できませんでした');return}
      const a=document.createElement('a')
      a.href=URL.createObjectURL(blob);a.download='日本橋_'+Date.now()+'.png';a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),2000)
      say('写真を保存しました')
    })
  }
  document.addEventListener('fullscreenchange',()=>{
    $('#expand use').setAttribute('href',document.fullscreenElement?'#normal':'#full')
  })
  document.addEventListener('pointerlockchange',unlock)
  document.addEventListener('pointerlockerror',()=>say('ドラッグで視点を動かせます'))
  $('#photo').onclick=requestShot
  $('#prefs').onclick=()=>dialog(prefs)
  $('#go').onclick=$('#radar').onclick=()=>dialog(places)
  $('#expand').onclick=fullscreen
  $('#fov').oninput=e=>{camera.fov=Number(e.target.value);camera.updateProjectionMatrix();$('#degrees').textContent=camera.fov+'°'}
  $('#walkers').onchange=e=>walkers.visible=e.target.checked
  for(const el of [prefs,places]){
    el.querySelector('.close').onclick=()=>el.close()
    el.addEventListener('close',()=>{hints();canvas.focus()})
    el.onclick=e=>{if(e.target!==el)return
      const r=el.getBoundingClientRect()
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)el.close()
    }
  }
  for(const [id,cb] of [['#mode',i=>fly(!!i)],['#time',period],['#quality',quality]]){
    $(id).querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>cb(i))
  }
  spots.forEach(([title,sub,img],i)=>{
    const b=document.createElement('button')
    b.innerHTML='<img alt="" src="'+img+'"><span>'+title+'<small>'+sub+'</small></span>'
    b.onclick=()=>jump(i);$('#list').append(b)
  })
  const cmd={KeyT:()=>period((state.period+1)%3),KeyH:()=>hud.classList.toggle('hidden'),KeyG:()=>fly(!flight),KeyM:()=>dialog(places),KeyF:fullscreen,KeyP:requestShot,Home:()=>jump(0)}
  addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||prefs.open)return
    if(places.open){if(e.code==='KeyM')places.close();return}
    if(e.code==='Escape'){hud.classList.remove('hidden');reset();hints();return}
    if(!e.repeat && cmd[e.code]){cmd[e.code]();return}
    if(e.code.startsWith('Arrow'))e.preventDefault()
    keys.add(e.code)
  })
  addEventListener('keyup',e=>keys.delete(e.code))
  addEventListener('blur',reset)
  document.addEventListener('visibilitychange',reset)
  canvas.addEventListener('pointerdown',e=>{
    if(document.pointerLockElement||drag||e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    drag={x:e.clientX,y:e.clientY,id:e.pointerId,moved:0}
  })
  canvas.addEventListener('pointermove',e=>{
    if(drag&&drag.id===e.pointerId&&!document.pointerLockElement){
      const x=e.clientX-drag.x,y=e.clientY-drag.y
      drag.x=e.clientX;drag.y=e.clientY;drag.moved+=Math.hypot(x,y)
      const k=e.pointerType==='touch'?1.92:1.29
      pointer([x*k,y*k])
    }
  })
  canvas.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId)return
    if(drag.moved<4&&e.pointerType==='mouse'&&canvas.requestPointerLock){
      const entry=canvas.requestPointerLock()
      entry?.catch(()=>say('ドラッグで視点を動かせます'))
    }
    drag=null
  })
  canvas.onpointercancel=()=>drag=null
  document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas)pointer([e.movementX,e.movementY])})
  const pad=$('#stick')
  const track=e=>{
    const r=pad.getBoundingClientRect()
    stick.set(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2).divideScalar(37).clampLength(0,1)
    $('#stick span').style.transform='translate('+stick.x*30+'px,'+stick.y*30+'px)'
  }
  pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);track(e)}
  pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))track(e)}
  pad.onlostpointercapture=()=>{stick.set(0,0);$('#stick span').style.transform=''}
  $('#lift').querySelectorAll('button').forEach((b,i)=>{
    b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);lift=i?-1:1}
    b.onlostpointercapture=()=>lift=0
  })
  function walk(dt){
    yaw+=(held('ArrowLeft')-held('ArrowRight'))*dt*1.74
    pitch=clamp(pitch+(held('ArrowUp')-held('ArrowDown'))*dt*1.3,-1.51,1.51)
    const x=held('KeyD')-held('KeyA')+stick.x,z=held('KeyS')-held('KeyW')+stick.y
    const rate=(held('ShiftLeft')||held('ShiftRight')||stick.length()>.87)?(flight?29:5.8):(flight?10:2.34)
    const v=rate/Math.max(1,Math.hypot(x,z)),lerp=1-Math.exp(-14*dt)
    dx+=((x*Math.cos(yaw)+z*Math.sin(yaw))*v-dx)*lerp
    dy+=((z*Math.cos(yaw)-x*Math.sin(yaw))*v-dy)*lerp
    speed=Math.hypot(dx,dy)
    if(flight){
      p.x=clamp(p.x+dx*dt,-275,275);p.z=clamp(p.z+dy*dt,-519,519)
      p.y=clamp(p.y+(held('KeyE')-held('KeyQ')+lift)*dt*rate,.7,252)
      bob=0
    }else{
      const n=Math.ceil(speed*dt/.14)||1
      let edge=false
      const valid=(a,b)=>{
        if(Math.abs(a)>98||Math.abs(b)>441)edge=true
        return !blocked(a,b)&&!traffic.collides(a,b)
      }
      const px=p.x,pz=p.z
      for(let i=0;i<n;i++){
        const ax=p.x+dx*dt/n,az=p.z+dy*dt/n
        if(valid(ax,p.z))p.x=ax
        if(valid(p.x,az))p.z=az
      }
      if(edge&&!timer3){say('散策エリアの端です',1700);timer3=setTimeout(()=>{timer3=null},4000)}
      const distance=Math.hypot(px-p.x,pz-p.z)
      travel+=distance
      bob+=(Math.sin(travel*4.9)*Math.min(.021,distance/Math.max(.01,dt)*.008)-bob)*lerp
      p.y+=(1.64+footHeight(p.x,p.z)+bob-p.y)*lerp
    }
    camera.rotation.set(pitch,yaw,0,'YXZ')
  }
  state.update=(dt,now)=>{
    if(!places.open&&!prefs.open)walk(dt)
    if(lastMap===-1||now-lastMap>.066){
      map(w,p,yaw,flight);lastMap=now
    }
  }
  jump(0);period(0);quality(1);hints()
  return state
}
