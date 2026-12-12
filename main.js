import {build as draw0} from './terrain.js'
import {build as draw1} from './castle.js'
import {build as draw2} from './hall.js'
import {build as draw3} from './bridge.js'
import {build as draw4} from './forest.js'
import {build as draw5} from './pitch.js'
import {build as draw6} from './library.js'
import {build as draw7} from './details.js'
import {build as draw8} from './plaza.js'
import {build as draw9} from './dorms.js'
import {build as draw10} from './heraldic.js'
import {build as draw11} from './creepers.js'
import {build as draw12} from './approach.js'
import {build as draw13} from './corridor.js'
import {build as draw14} from './village.js'
import {build as draw15} from './station.js'
import {build as draw16} from './train.js'
import {build as draw17} from './sky.js'
import {build as draw18} from './kelp.js'
import {build as draw19} from './winter.js'
import {build as draw20} from './wildlife.js'
import {build as draw21} from './saddle.js'
import {build as draw22} from './outrider.js'
import {build as draw23} from './passers.js'
import {build as draw24} from './villagers.js'
import {build as draw25} from './gathering.js'
import {build as draw26} from './finish.js'
const registry={
  "terrain":{build:draw0},
  "castle":{build:draw1},
  "hall":{build:draw2},
  "bridge":{build:draw3},
  "forest":{build:draw4},
  "pitch":{build:draw5},
  "library":{build:draw6},
  "details":{build:draw7},
  "plaza":{build:draw8},
  "dorms":{build:draw9},
  "heraldic":{build:draw10},
  "creepers":{build:draw11},
  "approach":{build:draw12},
  "corridor":{build:draw13},
  "village":{build:draw14},
  "station":{build:draw15},
  "train":{build:draw16},
  "sky":{build:draw17},
  "kelp":{build:draw18},
  "winter":{build:draw19},
  "wildlife":{build:draw20},
  "saddle":{build:draw21},
  "outrider":{build:draw22},
  "passers":{build:draw23},
  "villagers":{build:draw24},
  "gathering":{build:draw25},
  "finish":{build:draw26}
}
import {mix} from './soundscape.js'
import * as T from 'three'
const $=s=>document.getElementById(s)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(44,innerWidth/innerHeight,.18,3600),renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
$('scene').append(renderer.domElement)
renderer.setSize(innerWidth,innerHeight)
camera.position.set(153,66,296);camera.lookAt(0,58,0);camera.rotation.reorder('YXZ')
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.16
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
scene.background=new T.Color(0xffc693);scene.fog=new T.FogExp2(0xa9b5cc,.00124)
const sun=new T.DirectionalLight(0xffcf94,3.65),hemi=new T.HemisphereLight(0xc1d9ff,0x998783,1.24)
sun.position.set(-220,138,125);scene.add(sun,hemi)
sun.castShadow=true;sun.shadow.mapSize.set(4096,4096)
Object.assign(sun.shadow.camera,{left:-164,right:164,top:189,bottom:-140,near:1,far:650})
sun.shadow.normalBias=.09;sun.shadow.bias=-.00009;sun.shadow.radius=3
import {masonry,weather} from './stone.js'
import {height} from './terrain.js'
const materials=masonry(),updates=[],floors=[],obstacles=[]
const rect=(x,z,w,d)=>obstacles.push({x,z,w:w/2,d:d/2}),circle=(x,z,r)=>obstacles.push({x,z,r})
const ctx={motion:{},barriers:[],obstacles,scene,camera,renderer,sun,hemi,THREE:T,rect,circle,materials,updates,floors,height}
const status={"devMs":8565846,"frames":3412,"cached":424087680,"uncached":4198645,"output":1126022,"total":429412347,"requests":3140,"threads":42,"reasoning":148980,"cost":248.265112}
const layers=['terrain','castle','hall','bridge','forest','pitch','library','details','plaza','dorms','heraldic','creepers','approach','corridor','village','station','train','sky','kelp','winter','wildlife','saddle','outrider','passers','villagers','gathering','finish']
const modules=layers.map(name=>registry[name])
for(const layer of modules)layer.build(ctx)
import {installInteriors,shortcut,halls,doorLabel} from './suites.js'
await installInteriors(ctx,stops)
weather(materials,ctx.atmosphere.field.value,ctx.atmosphere.clock)
import {navigation,stops} from './tour.js'
let prev=0,fps=0,frames=0,mark=performance.now(),nav
const fmt=n=>n?.toLocaleString('en-US')??'—'
const stat=(name,value,cl='')=>'<span class="'+cl+'">'+name+' <b>'+value+'</b></span>'
function stats(){
 const dev=status.devMs,elapsed=new Date(dev).toISOString().slice(11,19)
 if(ctx.riding&&nav)$('region').textContent=(nav.manual?'Free flight':'Broom flight')+' · '+Math.round((ctx.airspeed||0)*3.6)+' km/h'
 const line1=stat('Dev time',elapsed,'strong')+stat('Three.js','r'+T.REVISION)+stat('FPS',fps||'—')+stat('Tris',fmt(ctx.tris))+stat('<em class="off"></em>Frames',fmt(status.frames))
 const line2=stat('Cached',fmt(status.cached))+stat('Uncached',fmt(status.uncached))+stat('Output',fmt(status.output))+stat('Total',fmt(status.total))+stat('API est.',status.cost==null?'—':'$'+status.cost.toFixed(2),'strong')
 $('stats').innerHTML='<div>'+line1+'</div><div>'+line2+'</div>'
 $('stats').title='Build snapshot · Standard API rate estimate · '+fmt(status.requests)+' requests · '+fmt(status.threads)+' threads · '+fmt(status.reasoning)+' reasoning tokens included in output'
}
const modes=['Vigil','Tour','Broom','Fly','Walk']
function closeMap(){
 $('panel').hidden=true;$('locations').setAttribute('aria-expanded','false')
}
function toggleMap(){
 if($('panel').hidden)requestAnimationFrame(()=>$('choices').querySelector('.current')?.scrollIntoView({block:'center'}))
 $('panel').hidden=!$('panel').hidden;$('locations').setAttribute('aria-expanded',String(!$('panel').hidden))
}
function sync(){
 const m=nav.modeName
 const riding=m==='Broom'
 const movie=m==='Vigil'
 document.body.classList.toggle('tour',m==='Tour'||riding||movie)
 document.body.classList.toggle('vigil',movie)
 if(ctx.trackChanged)ctx.trackChanged(riding)
 resizeView()
 for(let mode of modes)$(mode).setAttribute('aria-pressed',String(mode===m))
 $('ride').hidden=!(nav.index===13&&m==='Walk')
 $('place').textContent=nav.label
 $('region').textContent=['Scottish Highlands','Castle approach','South wing','South wing','West wing','West wing','North tower','School grounds','Northern woods','Forest edge','Lakeside','North wing','Central tower','Upper landing','East & west towers','South oriel','West wing','Station passage','High Street','Southern ridge','Platform one','Castle passages','Lower levels','Upper levels','Clock mechanism','North tower','Seventh floor','Below the lake','Underground chambers','Gryffindor Tower','Basement','Ravenclaw Tower','Dungeons','Dungeons','North wing','North tower','Greenhouses','Entrance court','East court','Second floor'][nav.index]
 $('period').textContent=['Sunset','Moonlight','Daylight'][nav.light]
 $('lighting').setAttribute('aria-label','Lighting · '+$('period').textContent+' · change light')
 if(movie)$('region').textContent='The Vigil'
 $('line').hidden=!movie&&m!=='Tour'&&(!riding||nav.manual)
 $('keys').innerHTML=m==='Tour'?'<b>Space</b> '+(nav.paused?'resume':'pause')+'　 ·　 <b>[ ]</b> shots　 ·　 <b>B</b> score　 ·　 <b>T</b> exit':matchMedia('(pointer:coarse)').matches?'Drag left to move　 ·　 Drag right to look':'<b>WASD</b> move　 ·　 Drag to look　 ·　 '+(m==='Fly'?'<b>Q / E</b> altitude　 ·　 ':'')+'<b>Shift</b> faster　 ·　 <b>L</b> lighting　 ·　 <b>M</b> locations'
 if(movie)$('keys').innerHTML='<b>Space</b> '+(nav.paused?'resume':'pause')+'　 ·　 <b>[ ]</b> shots　 ·　 <b>B</b> score　 ·　 <b>Esc</b> leave'
 if((m==='Walk'||m==='Fly')&&nav.index===3){
  $('region').textContent=ctx.assembly?'Night assembly':'Great Hall · Supper'
  $('keys').innerHTML='<b>WASD</b> move　 ·　 Drag to look　 ·　 '+(ctx.assembly?'<b>4</b> supper':'<b>Shift 4</b> assembly')+'　 ·　 <b>F</b> '+(m==='Fly'?'walk':'fly')
 }
 if(m==='Walk'&&nav.index>=17&&nav.index<=20){
  $('keys').innerHTML=nav.index===20?'<b>J</b> walk to school　 ·　 <b>Drag</b> look around　 ·　 <b>M</b> locations':'<b>W</b> follow the path to school　 ·　 <b>Shift</b> run　 ·　 <b>X</b> train　 ·　 <b>M</b> locations'
 }
 if(ctx.room&&m==='Walk'){
  $('keys').innerHTML=nav.index===28?'<b>Y</b> board view　 ·　 <b>Space</b> select square　 ·　 <b>Shift Y</b> new game　 ·　 <b>M</b> travel':
    halls[nav.index-21]?'<b>WASD</b> approach a door　 ·　 <b>Enter</b> open　 ·　 <b>M</b> locations':
    '<b>WASD</b> move　 ·　 <b>Drag</b> look　 ·　 Return to the door to leave　 ·　 <b>M</b> locations'
 }
 if(riding){
  $('region').textContent=nav.manual?'Broom · Free flight':'Broom · First person'
  $('keys').innerHTML=nav.manual?'<b>WASD</b> fly　 ·　 <b>Q / E</b> altitude　 ·　 Drag to steer　 ·　 <b>R</b> restart':'<b>Space</b> '+(nav.paused?'resume':'pause')+'　 ·　 Drag or <b>WASD</b> to steer　 ·　 <b>Shift O</b> '+(ctx.leadRider===false?'chase':'solo')+'　 ·　 <b>B</b> sound　 ·　 <b>R</b> restart'
 }
 ;[...$('choices').children].forEach((el,i)=>el.classList.toggle('current',nav.index===i))
}
nav=navigation(ctx,sync)
const door=document.createElement('button'),tips=document.createElement('div')
door.id='door';tips.id='tips';door.hidden=tips.hidden=true
document.body.append(door,tips)
door.onclick=()=>{nav.use();door.blur()}
function prompts(){
 const target=nav.door()
 const active=target!=null&&!ctx.room?.boardView
 door.hidden=!active
 if(active){
   const label=nav.index===39&&target===27?(ctx.room.open<1?'Turn tap':'Descend'):nav.index===27&&target===39?'Climb back':doorLabel(target,stops)
   const line=(label??'Open')+'   ↵'
   if(door.textContent!==line)door.textContent=line
 }
 const hint=nav.modeName==='Walk'?ctx.roomTip:''
 tips.hidden=!hint
 if(hint&&hint!==tips.textContent)tips.textContent=hint
}

$('ride').onclick=()=>nav.board()
stops.forEach(([name],i)=>{
 const b=document.createElement('button')
 b.innerHTML='<small>'+String(i+(i>27?0:1)).padStart(2,'0')+'</small>'+name
 b.hidden=i===27
 b.onclick=()=>{nav.go(i===27?39:i);closeMap()}
 const jump=i<10?String((i+1)%10):({13:'G',14:'H',15:'V',23:"/",25:"'",35:'−',37:',',38:';'})[i]||Object.keys(shortcut).find(k=>shortcut[k]===i)?.replace('Key','')
 if(jump){const k=document.createElement('kbd');k.textContent=jump;b.append(k)}
 $('choices').append(b)
})
modes.forEach(m=>$(m).onclick=()=>{nav.mode(m);closeMap()})
$('locations').onclick=toggleMap
$('close').onclick=closeMap
$('lighting').onclick=nav.cycle
$('scene').onpointerdown=closeMap
addEventListener('keydown',e=>{if(!e.repeat&&e.code==='KeyM')toggleMap();if(e.code==='Escape'||/^Digit/.test(e.code))closeMap()})
nav.mode("Vigil")
function resizeView(){
 const w=innerWidth
 const h=document.body.classList.contains('vigil')&&w>730&&innerHeight>555?
  Math.round(Math.min(innerHeight-178,Math.max(w*67/160,Math.min(innerHeight*.69,w/1.89)))):document.body.classList.contains('tour')&&w>730&&innerHeight>555?
  Math.round(Math.min(innerHeight-178,Math.max(innerHeight*.748,w/2.22))):innerHeight
 if(renderer.domElement.width===w&&renderer.domElement.height===h)return
 camera.aspect=w/h;camera.updateProjectionMatrix()
 renderer.setSize(w,h)
 ctx.resize?.(w,h)
}
onresize=resizeView
const sound=mix(ctx,nav,$('sound'))
stats()
setInterval(stats,400)
function loop(now){
 const dt=prev?Math.min(.08,(now-prev)*.001):0;prev=now
 frames++
 if(now-mark>=750){fps=Math.round(frames*1000/(now-mark));frames=0;mark=now}
 nav.update(dt)
 if(!$('line').hidden)$('line').style.setProperty('--progress',(100*nav.progress)+'%')
 prompts()
 if(!$('ride').hidden){
  const side=ctx.motion.angle<0?'East':'West'
  const state=ctx.motion.docked?side+' landing':'In motion'
  const next=state+(camera.position.y>65.72?'　 ·　 Walk ahead [W]':'　 ·　 Board [Space]')
  if($('ride').dataset.stage!==next){
   $('ride').textContent=next
   $('ride').dataset.stage=next
  }
 }
 const time=ctx.vigilTime??now/1000
 for(const step of updates)step(time,dt,camera)
 sound.update(dt)
 if(ctx.render)ctx.render(time)
 else {renderer.render(scene,camera);ctx.tris=renderer.info.render.triangles}
 $('preparing').hidden=true
 requestAnimationFrame(loop)
}
requestAnimationFrame(loop)

