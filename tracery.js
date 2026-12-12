import {liveGlass} from './windows.js'

// Deeply moulded stone reveals and four heraldic grisaille lights at each
// end of the vaulted passage. All dimensions are local to the wall face.
const {sin,cos,PI,sqrt,abs}=Math,tau=2*PI
const width=2.34,sill=.89,apex=7.57,rose=5.32
const enamelCache=new WeakMap()

// Optical density of the lead, cement and grime alone. Keep the two
// diagonals straight across the pointed head as well as the lower panels.
export function clearLeads(g,w,h,pitch,run,seed){
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 g.fillStyle='#fcfdfb';g.fillRect(0,0,w,h)
 for(let i=0;i<155;i++){
   const x=rng()*w,y=rng()*h,d=6+rng()**2*125
   const salt=g.createRadialGradient(x,y,0,x,y,d)
   salt.addColorStop(0,'#7568521a');salt.addColorStop(1,'#75685200')
   g.fillStyle=salt;g.fillRect(x-d,y-d,d*2,d*2)
 }
 for(let j=0;j<3800;j++){
   const x=rng()*w,y=rng()*h
   g.fillStyle=j%9?'#473e3017':'#54432c2a'
   g.fillRect(x,y,.35+2*rng(),.55+rng()**10*21)
 }
 for(const s of [-1,1])for(let x=w/2-pitch*Math.ceil((w/2+run)/pitch);x<w+run;x+=pitch){
   const width=3.58+rng()*.93
   for(const [offset,breadth,col] of [[0,width+7,'#49392a11'],[0,width+2,'#463c34a1'],[0,width,'#10161a'],[-1.2,.6,'#716e65']]){
     g.strokeStyle=col;g.lineWidth=breadth
     g.beginPath();g.moveTo(x+offset,0);g.lineTo(x+offset+s*run,h);g.stroke()
   }
 }
}

function grisaille(ctx){
 const T=ctx.THREE,night=ctx.variant===2
 const cache=enamelCache.get(ctx)
 if(cache)return cache
 let seed=660523
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const cv=document.createElement('canvas'),w=cv.width=1536,h=cv.height=2184
 const g=cv.getContext('2d')
 g.translate(w*.5,h);g.scale(w/(2*width),-h/(apex-sill));g.translate(0,-sill)
 g.lineJoin='round';g.lineCap='round'
 const lead='#14202e',edge='#28334a',pale='#e0e6e1',cream='#d6c8a3',azure='#7886b2',cobalt='#394975'
 const panes=['#a6b3ca','#b9c8da','#c3cbdd','#c5cde0','#8c9cba','#d2d7df','#9fb6c6','#8096b6']
 const blue=['#324477','#3b5288','#536b9e','#556794','#7388ab','#7786a8']
 const pick=a=>a[~~(rand()*a.length)]
 const fill=(col,d=.014,l=lead)=>{
  if(col){g.fillStyle=col;g.fill()}
  if(d){g.strokeStyle=l;g.lineWidth=d;g.stroke()}
 }
 const ring=(x,y,r,col,d,l)=>{g.beginPath();g.arc(x,y,r,0,tau);fill(col,d,l)}
 const line=(a,b,c,d,s=.011,l=lead)=>{g.beginPath();g.moveTo(a,b);g.lineTo(c,d);fill(null,s,l)}
 function rosette(x,y,r,n){
  ring(x,y,r,edge,.015)
  ring(x,y,r*.91,cream,.01)
  ring(x,y,r*.78,azure,.009)
  for(let j=0;j<n;j++){
   const t=j*tau/n
   ring(x+r*.48*sin(t),y+r*.48*cos(t),r*.235,j%2?cream:pale,.009)
  }
  ring(x,y,r*.25,cobalt,.012)
  ring(x,y,r*.118,pale,.004)
 }
 // Square cuts on the diagonal, interleaving small fragments of recycled
 // coloured glass. The individual panes are slightly uneven and streaked.
 for(let j=0;j<48;j++)for(let i=-14;i<=14;i++){
   const x=(i+.5*(j%2))*.192,y=j*.155+.74
   g.beginPath();g.moveTo(x-.096,y);g.lineTo(x,y+.155)
   g.lineTo(x+.096,y);g.lineTo(x,y-.155);g.closePath()
   fill(pick(y>4?blue:panes),.009)
   line(x-.085,y,x,y+.138,.0035,'#ffffff79')
   if((j+i)%7===0)ring(x,y,.016,cream,.006)
 }
 // Nested lancets, painted grisaille stems, curled leaves and cusped heads.
 function panel(x,y,W,H){
   g.save();g.translate(x,y)
   for(const s of [-1,1]){
    g.save();g.scale(s,1)
    const outline=(r,d,col)=>{
     g.beginPath();g.moveTo(r,.01);g.lineTo(r,H-W*1.38)
     g.quadraticCurveTo(r*1.02,H-W*.64,0,H-(W-r)*1.23)
     fill(null,d,col)
    }
    for(const [r,d,c] of [[1,.048,lead],[.903,.071,cream],[.89,.052,pick(blue)],[.812,.012,lead],[.79,.008,cream]])outline(W*r,d,c)
    for(let yy=.08;yy<H-W*1.29;yy+=.113)ring(W*.893,yy,.023,rand()<.36?cream:pale,.008)
    for(let j=0;j<3;j++){
     const a=.44+j*.83
     for(let i=0;i<9;i++){
      const t=a+(i-4)*.081,u=W*(.49+.088*cos(i*.983))
      g.beginPath();g.moveTo(u,t-.052)
      g.quadraticCurveTo(u-.15,t+.042,u-.091,t+.116)
      g.quadraticCurveTo(u-.031,t+.107,u,t-.052)
      fill(pick(blue),.008)
      line(u,t-.052,u-.082,t+.086,.005)
     }
     g.beginPath();g.moveTo(W*.515,a-.407)
     g.quadraticCurveTo(W*.337,a-.246,W*.612,a)
     g.quadraticCurveTo(W*.369,a+.244,W*.54,a+.421);fill(null,.016)
    }
    g.restore()
   }
   for(let i=0;i<3;i++){
    const ay=.433+i*.83
    g.beginPath()
    g.moveTo(0,ay+.359);g.bezierCurveTo(.073,ay+.153,.21,ay+.158,.226,ay)
    g.bezierCurveTo(.21,ay-.158,.073,ay-.153,0,ay-.359)
    g.bezierCurveTo(-.073,ay-.153,-.21,ay-.158,-.226,ay)
    g.bezierCurveTo(-.21,ay+.158,-.073,ay+.153,0,ay+.359)
    fill(pick(blue),.017)
    for(let s of [-1,1]){
      ring(0,ay+s*.184,.047,pale,.011)
      ring(0,ay+s*.239,.019,cream,.009)
    }
    rosette(0,ay,.154,8)
   }
   rosette(0,H-.407,.168,6)
   g.restore()
 }
 for(let j=0;j<4;j++)panel((j-1.5)*1.17,sill,.572,3.25)
 for(const s of [-1,1]){
  rosette(1.701*s,4.585,.333,6)
  rosette(1.677*s,5.23,.237,8)
  rosette(1.55*s,5.74,.149,4)
  rosette(.54*s,6.75,.171,6)
 }
 // Radial cut glass. The stone spokes and silvered outer fillets are
 // three-dimensional so the glints separate from the enamel at an angle.
 ring(0,rose,1.313,lead,.036)
 ring(0,rose,1.242,azure,.022)
 ring(0,rose,1.191,cream,.013)
 ring(0,rose,1.147,edge,.016)
 g.save();g.translate(0,rose)
 for(let k=0;k<12;k++){
   g.rotate(PI/6)
   g.beginPath();g.moveTo(0,.18)
   g.bezierCurveTo(-.043,.343,-.205,.494,-.21,.791)
   g.bezierCurveTo(-.218,.976,-.152,1.106,0,1.144)
   g.bezierCurveTo(.152,1.106,.218,.976,.21,.791)
   g.bezierCurveTo(.205,.494,.043,.343,0,.18)
   fill(pick(blue),.013)
   for(let s of [-1,1]){
     g.beginPath();g.moveTo(0,.292)
     g.quadraticCurveTo(.024*s,.406,.148*s,.633)
     g.quadraticCurveTo(0,.614,0,.292)
     fill(pick(panes),.011)
   }
   rosette(0,.841,.17,6)
   ring(0,1.055,.031,pale,.006)
   g.rotate(PI/12);rosette(0,1.014,.101,4);g.rotate(-PI/12)
 }
 g.restore()
 rosette(0,rose,.306,10)
 rosette(0,6.982,.234,8)
 g.resetTransform()
 // Handblown glass has minute inclusions and broad ripples. Its edge takes
 // less of the pale sky than the centre does.
 const data=g.getImageData(0,0,w,h)
 for(let y=0;y<h;y++){
  const v=y/h
  for(let x=0;x<w;x++){
   const k=(y*w+x)*4,u=2*x/w-1
   const flecks=(rand()-.5)*36
   const ripple=.048*sin(x*.153+2*sin(y*.039))+.034*cos(y*.087+sin(x*.047))
   const q=1.05-.24*u*u-.32*(1-v)**3+.083*cos(x*.013+y*.009)+ripple
   for(let i=0;i<3;i++)data.data[k+i]=q*data.data[k+i]+flecks
  }
 }
 g.putImageData(data,0,0)
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 const m=new T.MeshBasicMaterial({map:t,color:night?new T.Color(.74,.839,1.08):new T.Color(.97,1.09,1.29),side:T.DoubleSide})
 liveGlass(m,'suite',{stained:true})
 enamelCache.set(ctx,m)
 return m
}

export function makeWindow(ctx,F){
 const {THREE:T,materials,variant=0,scene}=ctx
 const dungeon=variant===1
 const W=dungeon?1.737:width,Y=dungeon?.66:sill,H=dungeon?5.87:apex
 const shoulder=dungeon?3.42:4.268
 const high=x=>shoulder+(H-shoulder)*sqrt(Math.max(0,1-(abs(x)/W)**1.48))
 const stone=materials.trim.clone(),dark=materials.dark.clone()
 stone.color.setHex(dungeon?0x897f76:0xb8b3a2)
 stone.emissive.setHex(dungeon?0x090c0a:0x141825)
 const iron=new T.MeshStandardMaterial({color:0x28323c,roughness:.54,metalness:.37,emissive:0x050608})
 const gold=new T.MeshStandardMaterial({color:0xbc9760,roughness:.39,metalness:.49,emissive:0x291e0e})
 const pane=dungeon?new T.MeshBasicMaterial({color:0x0b201e}):grisaille(ctx)
 const bins=new Map()
 function face(m,a,b,c,d,u=0,v=0,w=.5,h=.5){
   if(!bins.has(m))bins.set(m,{p:[],uv:[]})
   const bch=bins.get(m)
   for(const p of [a,b,c,a,c,d]){
    bch.p.push(...F(...p))
    if(m===pane)bch.uv.push(.5+p[0]/(2*W),(p[1]-Y)/(H-Y))
   }
   if(m!==pane)bch.uv.push(u,v,u+w,v,u+w,v+h,u,v,u+w,v+h,u,v+h)
 }
 // Sweep a chamfered section continuously around arches and stone shafts.
 // A shared track prevents cracks between the archivolt and the jambs.
 function sweep(m,track,z,r,closed=false){
   const n=track.length
   const edge=track.map(([x,y],i)=>{
    const a=track[i?i-1:closed?n-1:0]
    const b=track[i+1<n?i+1:closed?0:n-1]
    const u=b[1]-a[1],v=a[0]-b[0],s=r/Math.max(1e-6,Math.hypot(u,v))
    return [[-1,-.86],[-1,.18],[-.54,.72],[.54,.72],[1,.18],[1,-.86]].map(([w,d])=>[x+u*s*w,y+v*s*w,z+d*r])
   })
   let len=0
   for(let j=0;j<(closed?n:n-1);j++){
    const a=edge[j],b=edge[(j+1)%n]
    const step=Math.hypot(b[0][0]-a[0][0],b[0][1]-a[0][1])
    for(let i=0;i<5;i++)face(m,a[i],a[i+1],b[i+1],b[i],i*r,len,r,step)
    len+=step
   }
 }
 const line=(m,x,y,X,B,z,r)=>sweep(m,[[x,y],[X,B]],z,r)
 function hoop(m,x,y,R,z,r,n=28){
  sweep(m,Array.from({length:n},(_,j)=>[x+R*sin(j*tau/n),y+R*cos(j*tau/n)]),z,r,true)
 }
 function arch(pathWidth,offset){
   const a=[[ -pathWidth,Y ]]
   for(let j=0;j<=64;j++){
     const x=-cos(j*PI/64)
     a.push([x*pathWidth,high(x*W)+offset*sin(j*PI/64)])
   }
   a.push([pathWidth,Y]);return a
 }
 const track=arch(W,0)
 for(let j=1;j<65;j++){
   const a=track[j],b=track[j+1]
   face(pane,[a[0],Y,.045],[b[0],Y,.045],[...b,.045],[...a,.045])
 }
 for(const [off,z,r,m] of [[.011,.111,.07,iron],[.119,.216,.127,stone],[.258,.134,.067,dark],[.367,.229,.105,stone],[.466,.219,.04,dungeon?dark:gold],[.553,.186,.069,stone]]){
  sweep(m,arch(W+off,off*1.21),z,r)
 }
 for(const [y,z,r,m] of [[Y-.479,.127,.081,dark],[Y-.299,.193,.144,stone],[Y-.177,.33,.062,dungeon?dark:gold],[Y-.091,.325,.108,stone]]){
   line(m,-W-.774,y,W+.774,y,z,r)
 }
 for(const s of [-1,1]){
   const x=s*(W+.304)
   for(const y of [Y+.124,Y+.315,shoulder-.28,shoulder-.061]){
    line(y===Y+.315?dark:stone,x-.354,y,x+.354,y,.31,.081)
   }
 }
 if(!dungeon){
   // Bar tracery around the four individual trefoils.
   for(let k=0;k<4;k++){
    const x=(k-1.5)*1.17
    for(const s of [-1,1]){
     const a=[]
     for(let j=0;j<=12;j++){
       const t=j/12
       a.push([x+s*.56*(1-t*t),3.33+.812*t])
     }
     sweep(stone,a,.161,.051)
     sweep(iron,a,.079,.079)
     const pts=[]
     for(let j=0;j<=14;j++){
       const t=j*PI/14
       pts.push([x+s*(.178+.37*cos(t*.691)),3.329+.274*sin(t)])
     }
     sweep(dark,pts,.116,.026)
    }
    for(const h of [1.74,2.571,3.404])line(iron,x-.548,h,x+.544,h,.088,.014)
   }
   for(const x of [-1.17,0,1.17]){
    line(iron,x,Y,x,4.08,.113,.111)
    line(stone,x,Y,x,4.079,.208,.064)
    line(dark,x,Y,x,3.98,.253,.022)
    for(const y of [Y+.066,3.233,3.352])line(stone,x-.086,y,x+.086,y,.172,.051)
   }
   for(const [r,z,d,m] of [[1.313,.128,.117,iron],[1.278,.224,.069,stone],[1.192,.139,.026,stone],[.309,.141,.042,dark],[.303,.187,.019,gold]])hoop(m,0,rose,r,z,d,64)
   for(let k=0;k<12;k++){
    const a=k*PI/6+PI/12
    const pt=(r,u=0)=>[r*sin(a)+u*cos(a),rose+r*cos(a)-u*sin(a)]
    sweep(dark,[pt(.307),pt(.808)],.121,.037)
    for(const s of [-1,1]){
      const points=[]
      for(let j=0;j<=12;j++){
       const t=j/12
       points.push(pt(.751+t*.427,s*(.26*t*t+.038*t)))
      }
      sweep(iron,points,.137,.026)
    }
    hoop(stone,...pt(1.01),.126,.156,.018,16)
   }
   for(const s of [-1,1]){
     for(const [x,y,r] of [[1.701,4.585,.366],[1.677,5.23,.266],[1.55,5.74,.18],[.54,6.75,.197]]){
      hoop(dark,s*x,y,r,.116,.042)
      hoop(stone,s*x,y,r,.163,.022)
     }
     sweep(stone,[[s*2.29,3.367],[s*2.148,4.13],[s*2.123,4.684],[s*1.997,5.29],[s*1.771,5.91],[s*1.416,6.36],[s*.947,6.77],[0,7.394]],.133,.041)
   }
   hoop(stone,0,6.982,.279,.171,.04)
 }else{
   // Heavy grating, raised straps and riveted bronze bosses.
   for(let j=-7;j<=7;j++){
    const x=j*.223
    line(iron,x,Y,x,high(x),.103,.041)
    line(dark,x-.021,Y,x-.021,high(x),.148,.008)
   }
   for(const y of [1.08,2.11,3.14,4.17,5.2]){
     const a=y<=shoulder?W:W*(1-((y-shoulder)/(H-shoulder))**2)**(1/1.48)
     line(iron,-a,y,a,y,.192,.062)
     for(let x=0;x<a-.117;x+=.446)for(let s of x?[-1,1]:[1]){
       hoop(gold,s*x,y,.026,.244,.021,8)
     }
   }
   for(const s of [-1,1]){
    const x=s*2.651
    line(iron,x,1.767,x,2.738,.227,.124)
    const teal=new T.MeshBasicMaterial({color:new T.Color(.48,1.84,1.36)})
    for(const m of [-1,1])line(teal,x+.09*m,2.004,x+.09*m,2.449,.287,.043)
    for(const y of [1.971,2.497])line(gold,x-.216,y,x+.217,y,.29,.089)
   }
 }
 for(const [m,bin] of bins){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(bin.p,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(bin.uv,2))
  geo.computeVertexNormals()
  m.side=T.DoubleSide
  const mesh=new T.Mesh(geo,m)
  mesh.name=dungeon?'Dungeon • portcullis':'Grisaille • west light'
  scene.add(mesh)
 }
}
