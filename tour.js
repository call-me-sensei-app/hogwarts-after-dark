import {bathroom,rooms,halls,routes,shortcut} from './suites.js'
import {vigilShots,vigilDuration} from './vigil.js'
import {flightDuration,flyPath} from './flight.js'
import * as T from 'three'
import {height} from './terrain.js'
const h=(x,z,e=1.74)=>[x,height(x,z)+e,z]
export const stops=[
 ['Black Lake',[153,69,301],[0,54,0],'Fly'],
 ['Viaduct',[22,41.74,165],[22,54,46]],
 ['Entrance Court',[22,41.74,68],[22,51,38]],
 ['Great Hall',[22,41.74,36],[22,46,2]],
 ['West Library',[-50,41.74,29],[-50,48,0]],
 ['Celestial Gallery',[-59.22,47.74,7],[-50,51,11]],
 ['Astronomy Tower',[48,93.74,-26.8],[-9,97,15]],
 ['Quidditch Pitch',[234,19.74,-20],[234,28,-100]],
 ['Forbidden Forest',h(-162,-188),h(-171,-199,2.6)],
 ['Hagrid’s Hut',[-136,25.74,-118],[-145,27,-139]],
 ['Boathouse',[64,2.94,138],[64,8,118]],
 ['Clock Courtyard',[-31.5,41.74,-22],[-10,56,-22]],
 ['Grand Staircase',[-9,41.74,25.1],[-9,47.4,10]],
 ['Moving Staircase',[-9,65.54,21.4],[-9,69.25,10]],
 ['Dormitories',[-2.45,70.94,12.4],[-2.44,70.85,21.1]],
 ['Heraldic Window',[5.6,45.8,36.1],[.55,53.6,27.95],'Fly'],
 ['Vaulted Gallery',[-27.5,41.82,30.45],[-27.5,43.18,8]],
 ['Hogsmeade Station',[22,33.99,423.5],[22,34.1,400]],
 ['Hogsmeade',[22,32.74,377.8],[22,34.7,363]],
 ['School Path',[22,33.28,296],[22,41.9,254]],
 ['Hogwarts Express',[3.7,33.99,422.7],[10,34.2,427]],
 ...rooms.map(r=>[r.name,r.entry,r.aim]),
 ['Armillary Fountain',[-10.6,41.78,52.2],[-14.42,42.84,44.83]],
 ['East Fountain',[45.8,41.8,14.35],[47,42.26,7]],
 [bathroom.name,bathroom.entry,bathroom.aim]
]
// Each shot uses separate smooth position and focus curves. Cuts allow the
// camera to cross a wall or valley without ever passing through geometry.
export const shots=[
 [0,14,[[110,11,201],[122,18,208],[131,41,215],[138,72,220],[145,87,212]],[[22,55,31],[19,58,30],[15,61,28],[10,66,20],[6,68,16]],46],
 [10,8,[[104,4.3,170],[82,2.1,154],[54,2.8,147]],[[64,11,121],[64,9,117],[63,9,116]],51],
 [20,6,[[5.74,32.43,434.1],[8.55,32.04,432.78],[9.76,31.94,431.35]],[[12.17,33.46,427],[12.06,32.81,427.82],[9.51,32.16,428.16]],53,-.023],
 [17,4,[[22,34.23,417.5],[22,34.38,407],[22,34.15,397.5]],[[22,34.76,400],[22,34.57,391],[22,34.38,374]],65,-.01],
 [18,5,[[42,61,397],[30,54,387],[22,43,373]],[[22,36,362],[22,35,355],[22,36,353]],55,-.05],
 [18,8,[[22.4,33.47,371],[20.85,32.72,353],[22.76,33.11,335],[22.35,33.95,314]],[[20.2,34.59,359],[23.4,34.96,339],[21,34.18,320],[21,44,231]],66,.027],
 [19,9,[[21.42,33.56,296],[22.4,38.8,261],[21.3,43.5,227],[22,47.6,195]],[[20,39,261],[23,47,201],[22,61,44],[20,62,22]],52,-.012],
 [1,8,[[22,46,167],[22,43,122],[22,43.5,79]],[[22,59,27],[22,54,35],[22,49,39]],60],
 [15,5,[[.6,42.8,42.6],[5.6,45.8,36.1],[7.65,48.2,32.2]],[[.45,53.6,27.95],[.58,54,27.85],[.66,54,27.85]],61],
 [21,3,[[0,1.7,16],[0,1.79,12.8],[0,1.84,8]],[[0,3.2,-5],[.1,2.84,-7],[0,2.83,-8]],68,.004],
 [2,4,[[18,42.65,66],[21.5,42.8,56],[22,42.5,46]],[[22,51,41],[22,47,41],[22,44,30]],67],
 [3,8,[[22,42.1,38],[22,42.5,26],[22,44.3,11]],[[22,46,9],[22,46,0],[22,46,-6]],68],
 [3,4,[[25.6,42.12,21.85],[26.9,42.4,20.8],[27.96,42.89,19.58]],[[30.73,44.65,17],[30.75,44.7,17],[30.92,44.78,17]],57],
 [12,5,[[-9,42.2,25.4],[-9,44.4,17],[-9,47.2,11.3]],[[-9,47.4,10],[-9,49,7],[-13.9,50,10]],74],
 [13,6,[[-10.1,66.1,22.1],[-9,66.95,21.6],[-7.5,67.5,20.4]],[[-10.5,68.6,13.1],[-9,68.4,13.1],[-7.2,68.7,13.3]],68],
 [14,5,[[-2.45,70.88,12.4],[-2.39,70.67,13.84],[-2.36,70.67,15.7]],[[-2.44,70.85,21.1],[-2.44,70.9,21.1],[-2.1,70.82,21.1]],68],
 [16,8,[[-27.65,41.8,30.45],[-27.46,41.73,21.2],[-27.32,42.03,10.6]],[[-27.5,43.18,8],[-27.45,43,1.7],[-27.74,43.65,-9]],63,-.008],
 [24,6,[[-.5,1.68,6.48],[0,1.97,5.57],[.58,2.48,4.62]],[[.1,5,-6.8],[0,6.4,-6.8],[-.7,7.1,-6.8]],73,.026],
 [25,6,[[.48,1.74,7.14],[0,2.07,5.6],[-.85,2.55,4.3]],[[0,3.34,-1.64],[0,3.45,-1.64],[0,3.12,-1.64]],69,-.035],
 [22,2,[[-.5,1.7,16],[.28,1.89,9],[.33,2.1,4.5]],[[0,2.85,2],[0,2.68,-2],[-3.8,2.48,3.45]],67,-.015],
 [39,4.5,[[.54,1.54,6.96],[-.26,1.72,5.24],[-.41,2.35,3.64],[.05,3.04,1.01]],[[0,2.31,0],[0,1.69,0],[0,.61,0],[0,-3.98,0]],55,.007],
 [27,6.5,[[0,1.85,33],[.16,1.42,21],[.4,1.51,9],[0,2.65,-6]],[[0,4.3,0],[0,6,-16],[0,7.2,-25],[0,8.5,-29]],66,.011],
 [28,7,[[.75,1.82,15.1],[-1.46,3.2,13.86],[-2.35,6.6,12.81]],[[0,2.77,0],[0,2.54,-.64],[0,1.38,-1.7]],68,-.029],
 [23,4,[[-2.42,1.72,12.38],[-2,1.84,10.75],[-1.32,1.87,6.37]],[[0,3.64,-12],[-.9,2.98,-12],[-4,2.61,3.34]],61,.025],
 [26,8,[[0,1.78,13],[.28,1.85,5],[0,1.82,-4.1],[0,1.61,-8.8]],[[0,3.85,-9],[0,2.45,-11],[0,1.63,-11],[0,1.57,-11]],68,-.013],
 [4,5,[[-50,42.1,31],[-50,42.7,22],[-50,44.8,14]],[[-50,48,6],[-50,49,6],[-50,51,2]],68],
 [4,3,[[-47.53,42.14,21.47],[-47.28,42.03,20.06],[-47.21,41.98,18.85]],[[-44.7,41.86,17.82],[-44.77,41.77,17.8],[-44.82,41.69,17.78]],57],
 [5,4,[[-56.1,48,21],[-56.1,49.4,13],[-56.1,49.2,5]],[[-50,51,11],[-50,51,11],[-50,51,11]],62],
 [11,12,[[-121,75,45],[-123,106,-43],[-68,128,-127]],[[-16,63,0],[-12,70,2],[0,74,0]],48],
 [6,12,[[4,132,-106],[71,108,-70],[107,104,-5]],[[26,82,0],[28,88,-9],[29,81,-14]],53],
 [7,12,[[301,117,76],[260,87,39],[235,46,-19]],[[234,22,-80],[234,25,-80],[234,25,-115]],50],
 [7,10,[[234,32,-35],[234,30,-86],[234,37,-135]],[[234,28,-165],[234,28,-166],[234,30,-173]],64],
 [8,11,[[194,116,-234],[50,106,-267],[-114,94,-295]],[[29,41,-100],[-71,36,-167],[-164,44,-196]],55],
 [8,9,[h(-161,-182,2.2),h(-162,-188,2.2),h(-169,-197,2.2)],[h(-168,-195,2.7),h(-171,-200,2.6),h(-173,-210,2.5)],68],
 [9,11,[[-155,31,-116],[-139,28,-119],[-132,27,-129]],[[-145,28,-139],[-145,28,-139],[-145,28,-139]],58],
 [37,5,[[-20.6,41.52,52.1],[-14.35,42.28,51.4],[-9.3,43.85,48.85]],Array(3).fill([-14.42,42.86,44.83]),66,.031],
 ...[29,30,31,32,33,34,35,36].flatMap((id,n)=>{
   if(id===35)return [
     [id,3.25,[[-1.28,1.64,6.32],[-.57,1.47,4.25],[.12,1.53,2.41]],[[.51,1.58,-.79],[-.32,1.82,-1.54],[-2.06,1.83,-.64]],59,-.015],
     [id,1.75,[[.49,3.47,-7.49],[.14,3.54,-7.91],[-.24,3.59,-8.22]],[[-.31,3.96,-10.9],[-.42,3.87,-11.1],[-.63,3.79,-11.5]],58,.008]
   ]
   if(id>=29&&id<=32){
     const bias=[-1.07,.83,-.56,1.1][n], aim=[2.3,-3.6,2.1,-1.8][n]
     return [[id,5,[[bias,1.59,7.15],[bias*.56,1.76,5.92],[-bias*.38,1.99,4.68]],
        [[aim,2.19,-3.42],[aim*.84,2.84,-3.77],[aim*.29,3.32,-4.28]],59+n*.91,.005*bias]]
   }
   const z=rooms[id-21].entry[2],d=n%2?1:-1
   return [[id,5,[[.47*d,1.71,z+.14],[.11*d,1.87,z-1.33],[-.42*d,2.12,z-2.6]],[[0,2.58,-4],[0,2.88,-3.28],[0,2.69,-3.78]],68,.016*d]]
 }),
 [38,5,[[41.9,42.12,12.72],[45.8,41.8,14.35],[49.9,42.76,13.72]],Array(3).fill([47,42.26,7]),60,-.019],
 [0,16,[[-216,139,-59],[-233,126,118],[-109,109,253]],[[0,59,0],[-6,59,3],[0,57,8]],46],
 [0,12,[[108,12,212],[118,5,230],[132,3.35,248]],[[1,63,9],[2,57,8],[4,54,2]],38]
].map(([place,length,points,targets,fov,tilt])=>({tilt,place,length,points:new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),targets:new T.CatmullRomCurve3(targets.map(p=>new T.Vector3(...p))),fov}))
const duration=shots.reduce((s,q)=>s+q.length,0)
export function navigation(ctx,notify){
 const {camera,renderer,obstacles,floors}=ctx,canvas=renderer.domElement,p=camera.position
 ctx.flightDuration=flightDuration
 let moveSeconds=0,paused=false,steering=false,lean=0
 let heading='Fly',at=0,light=1,shot=0,cursor=0,feet=40,wave=0
 const down=new Set(),v=new T.Vector3(),goal=new T.Vector3(),delta=new T.Vector3()
 let exitTo=null,look=null,joystick=null,stick={x:0,y:0},zoom=0
 function deck(x,z){return Math.hypot(x-47,z+30)<9.28}
 function terrain(x,z,Y){
  if(ctx.room)return ctx.room.walkHeight?.(x,z)??0
  if(Y>84&&deck(x,z))return 92
  for(const f of floors){const y=f(x,z,Y);if(y!=null)return y}
  if(x>=17&&x<=27&&z>=71.5&&z<=194.5)return 40
  return height(x,z)
 }
 const instruments=[[47,-30,.98],[41.3,-25.87,.87],[53.75,-28,.87],[44,-36.33,.87]]
 function open(x,z,Y){
  if(ctx.room){
   const r=ctx.room
   if(Math.abs(x)>r.width/2-.48||Math.abs(z)>r.depth/2-.5||r.barriers.some(f=>f(x,z,Y)))return false
   return !r.obstacles.some(b=>b.r!=null?(x-b.x)**2+(z-b.z)**2<(b.r+.21)**2:Math.abs(x-b.x)<b.w+.21&&Math.abs(z-b.z)<b.d+.21)
  }
  if(Y>84&&deck(x,z))return !instruments.some(([a,b,r])=>(x-a)**2+(z-b)**2<r*r)
  if(ctx.barriers.some(test=>test(x,z,Y)))return false
  if(ctx.assembly){
   const side=Math.abs(x-22),row=z-17
   if(side>1.01&&side<8.99&&((row> -16.1&&row< -3.83)||(row>.59&&row<16.52)))return false
   if(Math.abs(x-23)<.53&&Math.abs(row+16.9)<.57)return false
  }
  for(const b of obstacles){
   if(ctx.assembly&&b.banquet)continue
   if(b.r!=null?(x-b.x)**2+(z-b.z)**2<(b.r+.235)**2:Math.abs(x-b.x)<b.w+.235&&Math.abs(z-b.z)<b.d+.235)return false
  }
  return true
 }
 function land(){
  const y=terrain(p.x,p.z,p.y-1.74)
  if(y>.16&&open(p.x,p.z,y)&&Math.abs(p.x)<460&&Math.abs(p.z)<470){
   feet=y;p.y=feet+1.74;return
  }
  let near=1,dist=Infinity
  stops.forEach(([,a],i)=>{const d=(a[0]-p.x)**2+(a[1]-p.y)**2+(a[2]-p.z)**2;if(i&&(i<21||i>=37)&&d<dist){near=i;dist=d}})
  go(near)
 }
 function door(){
  if(heading!=='Walk')return null
  if(halls[at-21]){
   const d=Math.round((12-p.z)/8)
   if(d>=0&&d<=3&&Math.abs(p.z-12+8*d)<2.75&&Math.abs(p.x)>1.12)return halls[at-21][d+(p.x>0?4:0)]
   return null
  }
  if(ctx.room&&at===39){
   if(Math.hypot(p.x,p.z)<2.77&&p.z>1.19&&Math.abs(p.x)<1.46)return !ctx.room.turning||ctx.room.open>=1?27:null
   return p.z>5.66&&Math.abs(p.x)<1.54?21:null
  }
  if(ctx.room&&at===25&&p.z<0)return 6
  if(ctx.room&&at===24&&p.z<0)return 11
  if(ctx.room&&p.z<ctx.room.depth*.5-3.75)return null
  if(ctx.room&&exitTo!=null)return exitTo
  return routes[at]??null
 }
 function use(){
   const dest=door()
   if(dest==null)return
   const origin=at
   if(origin===39&&dest===27&&ctx.room.open<1){ctx.room.turnTap();return}
   go(dest)
   if(origin===27&&dest===39){p.set(0,1.74,2.54);camera.lookAt(0,1.74,8);ctx.room.open=1;ctx.room.turning=true}
   if(halls[origin-21]&&ctx.room&&!halls[dest-21])exitTo=origin
   const idx=halls[dest-21]?.indexOf(origin)??-1
   if(idx>=0){
     p.set(idx<4?-1:1,1.74,12-8*(idx%4))
     camera.lookAt(0,2,p.z+(p.z<0?6:-6))
   }
 }
 const film=()=>heading==='Tour'||heading==='Vigil'
 const cuts=()=>heading==='Vigil'?vigilShots:shots
 const runTime=()=>heading==='Vigil'?vigilDuration:duration
 function mode(m){
  if(m==='Broom'||m==='Tour'||m==='Vigil')ctx.assembly=false
  else if(heading==='Vigil'&&at===3)ctx.assembly=true
  if(ctx.room&&m==='Walk'){if(heading!=='Walk')go(at);return}
  if(ctx.room&&m==='Fly')go(2)
  ctx.enter?.(0)
  if(film()&&(at===39||at>=21&&at<=36))at=0
  paused=false;heading=m;v.setScalar(0);zoom=0;camera.rotation.z=0
  steering=false
  if(m==='Broom'){
   moveSeconds=0;shot=0;cursor=0;at=0
   flyPath(0,camera);ctx.onTour?.()
  }
  if(m==='Vigil'&&light!==1)ctx.setLighting(light=1)
  if(film()){moveSeconds=0;shot=0;cursor=0;at=0;ctx.onTour?.()}
  if(m==='Walk')land()
  notify()
 }
 function go(i,assembly=false){
  ctx.assembly=i===3&&assembly
  exitTo=null;ctx.enter?.(i)
  if(i===20)ctx.trainArrival?.(moveSeconds)
  const [,from,to,m='Walk']=stops[at=i]
  paused=false
  if(i===13)moveSeconds=2.6
  p.set(...from);camera.lookAt(...to);feet=p.y-1.74
  heading=m;camera.rotation.z=0;v.setScalar(0);zoom=0;notify()
 }
 function cycle(){ctx.setLighting(light=(light+1)%3);notify()}
 function board(){
  if(!ctx.motion?.tick)return
  if(at!==13)go(13)
  ctx.motion.tick(moveSeconds,p,feet,false)
  const a=ctx.motion.angle,t=2.68
  feet=63.8+t/ctx.motion.span*5.4
  p.set(-9-t*Math.sin(a),feet+1.74,18.65-t*Math.cos(a))
  camera.rotation.set(.39,a,0,'YXZ');v.setScalar(0)
 }
 function interrupt(){
  if(film()&&ctx.room)go(at)
  else if(film())mode('Fly')
  else if(heading==='Broom'&&!steering){
    steering=true;paused=false;notify()
    lean=camera.rotation.z
    camera.getWorldDirection(v).multiplyScalar(15)
    ctx.onTour?.(moveSeconds,false)
  }
 }
 function nearby(){
  if(ctx.room)return
  let i=0
  if(Math.hypot(p.x+14.42,p.z-44.83)<10&&p.y<54)i=37
  else if(Math.hypot(p.x-47,p.z-7)<9&&p.y<54)i=38
  else if(p.z>197&&p.z<454&&Math.abs(p.x-22)<95)i=p.z>419&&p.x<18?20:p.z>=391?17:p.z>305?18:19
  else if(p.z>=-10.7&&p.z<=33.4&&Math.abs(p.x+27.5)<3.5&&p.y<51)i=16
  else if(heading==='Broom'){
   if(p.x>162&&p.z<53)i=7
   else if(p.z< -104||p.x< -150)i=Math.hypot(p.x+145,p.z+139)<45?9:8
   else if(p.z>100&&p.y<34&&p.x<70&&p.x>38)i=10
   else if(p.z>80&&p.y<36&&Math.abs(p.x-22)<24)i=1
   else if(p.z<70&&p.y>76&&Math.abs(p.x)<110)i=p.x>24?6:p.x< -37?4:p.z>0?12:11
  }else if(p.y<104){
   if(p.x>159&&p.z<51)i=7
   else if(p.z< -100||p.x< -160)i=Math.hypot(p.x+145,p.z+139)<34?9:8
   else if(deck(p.x,p.z)&&p.y>86)i=6
   else if(Math.hypot(p.x+9,p.z-15)<12.6&&p.y<86)i=p.y>70.7?14:p.y>64.9?13:12
   else if(p.y>42&&p.y<57&&p.x>-2&&p.x<10&&p.z>28&&p.z<43)i=15
   else if(p.x>8&&p.x<36&&p.z>=-9&&p.z<42&&p.y<68)i=3
   else if(p.x< -33&&p.x> -67&&p.z<35&&p.z> -10&&p.y<68)i=p.y>=47?5:4
   else if(p.x>43&&p.x<80&&p.z>=72&&p.z<148&&p.y<45)i=10
   else if(Math.abs(p.x-22)<10&&p.z>=72&&p.z<=199)i=1
   else if(Math.abs(p.x)<88&&p.z<73&&p.z> -80)i=p.z<5?11:2
  }
  if(at!==i){at=i;notify()}
 }
 function turn(dx,dy){
  camera.rotation.y-=dx
  camera.rotation.x=T.MathUtils.clamp(camera.rotation.x-dy,-1.53,1.53)
 }
 function travel(dx,dz){
  const x=p.x+dx,z=p.z+dz,y=terrain(x,z,feet)
  if((ctx.room||y>.15)&&Math.abs(y-feet)<.58&&open(x,z,y)&&Math.abs(x)<470&&Math.abs(z)<480){
   p.x=x;p.z=z;feet=y
  }
 }
 function update(dt){
  if(paused||ctx.room?.boardView)dt=0
  ctx.riding=heading==='Broom'
  camera.near=ctx.riding?.09:.18
  moveSeconds+=dt;ctx.rideTime=moveSeconds
  ctx.vigilTime=heading==='Vigil'?moveSeconds%vigilDuration:null
  ctx.trainTime=null;ctx.shotPlace=null
  ctx.manual=steering
  ctx.shutter=1;ctx.aperture=undefined
  if(ctx.room){ctx.room.classInSession=false;ctx.room.filmTime=null}
  if(ctx.motion?.tick&&!ctx.room){
    const turn=ctx.motion.tick(moveSeconds,p,feet,heading==='Walk')
    if(turn)camera.rotation.y+=turn
  }
  if(ctx.riding&&!steering){
    flyPath(moveSeconds,camera);ctx.focus=0;ctx.shot=-1
    if(camera.aspect<1){camera.fov+=19*(1-camera.aspect);camera.updateProjectionMatrix()}
    nearby()
    return
  }
  let fov=heading==='Walk'?71:ctx.riding?70:44
  if(film()){
   const shots=cuts()
   cursor+=dt
   while(cursor+1e-7>=shots[shot].length){cursor=Math.max(0,cursor-shots[shot].length);shot=(shot+1)%shots.length;at=shots[shot].place;notify()}
   const q=shots[shot],t=cursor/q.length
   if(q.place===20)ctx.trainTime=cursor
   ctx.enter?.(q.place)
   if(ctx.room){ctx.room.classInSession=heading==='Tour';ctx.room.filmTime=cursor}
   // Limit acceleration at each end without bringing tracking shots to a stop.
   const u=t-.29*Math.sin(t*2*Math.PI)/(2*Math.PI)
   q.points.getPointAt(u,p);q.targets.getPointAt(u,goal);camera.lookAt(goal)
   const bank=[.016,-.025,.004,.026,-.01,.006,-.025,-.015,-.022,.006,.006,.009,.028,.038,-.054,-.028,.02,.045,-.006,.014,-.029,.021]
   const k=shot-(shot>=10?1:0)-(shot>=7?5:0)-(shot>=17?1:0)-(shot>=24?7:0)-(shot>=45?11:0)
   camera.rotation.z=(q.tilt??bank[k]??0)*Math.sin(Math.PI*t)
   fov=q.fov+Math.cos(Math.PI*t)*([0,3,4,5,12,18,19].includes(shot)?2.25:1)
   ctx.focus=goal.distanceTo(p)
   if(heading==='Vigil'){
     fov=q.fov
     const s=ctx.vigilTime
     ctx.aperture=q.aperture
     ctx.shutter=T.MathUtils.smoothstep(s,0,1.32)*(1-T.MathUtils.smoothstep(s,46.2,47.98))
     if(shot===2)ctx.focus=5.96+2.95*T.MathUtils.smoothstep(t,.26,.82)
     if(shot===3)ctx.focus=9+17*T.MathUtils.smoothstep(t,.0,.64)
   }
   ctx.shot=shot;ctx.shotTime=cursor;ctx.shotPlace=q.place
  }else{
   ctx.focus=0;ctx.shot=-1
   const k=c=>+down.has(c)
   turn((k('ArrowRight')-k('ArrowLeft'))*1.34*dt,(k('ArrowDown')-k('ArrowUp'))*1.2*dt)
   const flying=heading==='Fly'||ctx.riding,fast=k('ShiftLeft')||k('ShiftRight')
   const speed=flying?(fast?76:21):(fast?7.6:3.45)
   delta.set(k('KeyD')-k('KeyA')+stick.x,0,k('KeyS')-k('KeyW')+stick.y).clampLength(0,1)
   if(ctx.riding){
    lean=T.MathUtils.lerp(lean,-.24*delta.x-.19*(k('ArrowRight')-k('ArrowLeft')),1-Math.exp(-dt*5))
    camera.rotation.z=lean
   }
   if(flying){delta.applyQuaternion(camera.quaternion);delta.y+=k('KeyE')-k('KeyQ')}
   else delta.applyAxisAngle(T.Object3D.DEFAULT_UP,camera.rotation.y)
   v.lerp(delta.multiplyScalar(speed),1-Math.exp(-dt*(flying?5:16)))
   if(flying){
    p.addScaledVector(v,dt);p.x=T.MathUtils.clamp(p.x,-790,790);p.z=T.MathUtils.clamp(p.z,-790,790)
    p.y=T.MathUtils.clamp(p.y,Math.max(1.1,terrain(p.x,p.z,p.y-1.74)+.7),440)
   }else{
    const steps=Math.ceil(v.length()*dt/.095)||1
    for(let i=0;i<steps;i++){travel(v.x*dt/steps,0);travel(0,v.z*dt/steps)}
    wave+=dt*2.7*v.length()
    p.y=T.MathUtils.lerp(p.y,feet+1.74+.027*Math.sin(wave)*Math.min(v.length()/3,1),1-Math.exp(-19*dt))
   }
   nearby()
  }
  const desired=T.MathUtils.clamp(fov+zoom+(camera.aspect<1?(1-camera.aspect)*31:0),24,94)
  camera.fov=film()?desired:T.MathUtils.lerp(camera.fov,desired,1-Math.exp(-dt*8))
  camera.updateProjectionMatrix()
 }
 window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||ctx.exporting)return
  if(e.key.startsWith('Arrow'))e.preventDefault()
  if(e.repeat)return
  if(/^(Key[WASDQE]|Arrow)/.test(e.code))interrupt()
  if(film()&&(e.code==='BracketLeft'||e.code==='BracketRight')){
    const shots=cuts()
    shot=(shot+(e.code==='BracketLeft'?-1:1)+shots.length)%shots.length
    cursor=0;at=shots[shot].place;moveSeconds=shots.slice(0,shot).reduce((n,q)=>n+q.length,0)
    notify();ctx.onTour?.(moveSeconds,paused)
  }
  if(e.code==='KeyR'&&!e.shiftKey)mode('Broom')
  if(heading==='Broom'&&!steering&&e.code==='KeyO'&&e.shiftKey){
    ctx.leadRider=ctx.leadRider===false
    notify()
  }
  if(heading==='Broom'&&(e.code==='BracketRight'||e.code==='BracketLeft')){
   steering=false;moveSeconds=(moveSeconds+(e.code==='BracketRight'?10:-10)+flightDuration)%flightDuration
   ctx.onTour?.(moveSeconds,paused);notify()
  }
  if((film()||heading==='Broom'&&!steering)&&e.code==='Space'){
    e.preventDefault()
    paused=!paused;notify();ctx.onTour?.(moveSeconds,paused)
  }
  if(!e.shiftKey&&e.code in shortcut)go(shortcut[e.code])
  if(e.code==='Enter'){e.preventDefault();use()}
  if(e.code==='Space'&&ctx.room?.action){e.preventDefault();ctx.room.action()}
  if(e.code==='KeyV')e.shiftKey?mode('Vigil'):go(15)
  if(/^Digit\d$/.test(e.code))go((Number(e.code.slice(-1))+9)%10,!!e.shiftKey)
  if(e.code==='KeyG')go(13)
  if(e.code==='KeyH')go(14)
  if(e.code==='Space'&&heading==='Walk'&&at===13){
   e.preventDefault()
   board()
  }
  if(e.code==='KeyF')mode(heading==='Fly'?'Walk':'Fly')
  if(e.code==='KeyT')mode(heading==='Tour'?'Fly':'Tour')
  if(e.code==='KeyL')cycle()
  if(e.code==='Escape')heading==='Broom'?mode('Fly'):interrupt()
  down.add(e.code)
 })
 window.addEventListener('keyup',e=>down.delete(e.code))
 window.addEventListener('blur',()=>{down.clear();stick={x:0,y:0}})
 canvas.addEventListener('pointerdown',e=>{
  if(ctx.exporting||ctx.room?.boardView)return
  interrupt();canvas.setPointerCapture(e.pointerId)
  const press={x:e.clientX,y:e.clientY,id:e.pointerId}
  if(e.pointerType==='touch'&&e.clientX<innerWidth*.34)joystick=press
  else look=press
 })
 canvas.addEventListener('pointermove',e=>{
  if(e.pointerId===look?.id){
   turn((e.clientX-look.x)*.0034,(e.clientY-look.y)*.0034)
   look.x=e.clientX;look.y=e.clientY
  }
  if(e.pointerId===joystick?.id){stick.x=(e.clientX-joystick.x)/55;stick.y=(e.clientY-joystick.y)/55}
 })
 canvas.addEventListener('lostpointercapture',e=>{
  if(e.pointerId===look?.id)look=null
  if(e.pointerId===joystick?.id){joystick=null;stick={x:0,y:0}}
 })
 canvas.addEventListener('wheel',e=>{
  if(ctx.exporting||ctx.room?.boardView)return
  interrupt();zoom=T.MathUtils.clamp(zoom+e.deltaY*.04,-24,25)
 },{passive:true})
 function save(){return {look:2,assembly:ctx.assembly,leadRider:ctx.leadRider,exitTo,paused,steering,moveSeconds,heading,at,light,shot,cursor,feet,zoom,pos:p.toArray(),rot:camera.rotation.toArray(),fov:camera.fov}}
 function resume(s){
  ctx.assembly=!!s.assembly
  ctx.leadRider=s.leadRider!==false
  steering=!!s.steering;paused=!!s.paused;moveSeconds=s.moveSeconds??0;heading=s.heading;at=s.at;light=s.look===2?s.light:1;shot=s.shot;cursor=s.cursor;feet=s.feet;zoom=s.zoom
  if(film()){
   const shots=cuts()
   let elapsed=moveSeconds%runTime();shot=0
   while(elapsed>=shots[shot].length){elapsed-=shots[shot].length;shot++}
   cursor=elapsed;at=shots[shot].place
  }
  exitTo=s.exitTo??null;ctx.enter?.(at)
  p.fromArray(s.pos);camera.rotation.fromArray(s.rot);camera.fov=s.fov;ctx.setLighting(light);notify()
 }
 return {mode,go,door,use,cycle,update,board,save,resume,get manual(){return steering},get paused(){return paused},get label(){return stops[at][0]},get index(){return at},get light(){return light},get modeName(){return heading},get seconds(){return moveSeconds},get progress(){return heading==='Broom'?moveSeconds%flightDuration/flightDuration:moveSeconds%runTime()/runTime()}}
}
