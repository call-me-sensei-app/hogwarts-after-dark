import {liveGlass} from './windows.js'
import {clearLeads} from './tracery.js'
import {ageOak,metalwork} from './artisan.js'
import {abrade,agePaper} from './library.js'

// The observing chamber. Everything is local to the room, including the
// engraved brasswork, atlas of stars and the drives under the planetarium.
export function build({THREE:T,scene,materials,updates,rect,circle}){
 const {PI,sin,cos}=Math, tau=2*PI
 let seed=159267
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const fixed=new T.Group(),actions=[]
 fixed.name='Observatory • celestial mechanics'
 scene.add(fixed)
 const group=(x=0,y=0,z=0,base=fixed)=>{
  const g=new T.Group();base.add(g);g.position.set(x,y,z);return g
 }
 const lit=(color,emissive=0,metalness=0)=>new T.MeshStandardMaterial({color,emissive,metalness,roughness:.48})
 const self=(r,g,b)=>new T.MeshBasicMaterial({color:new T.Color(r,g,b)})
 const brass=lit(0xe4bd7a,0x1e150b,.56),oak=lit(0x736454,0x080605),dark=lit(0x3d372f,0x050403)
 metalwork(brass);ageOak(oak,dark)
 const gold=lit(0xf6cd7b,0x3b280d,.57),steel=lit(0x486079,0x050b11,.51),sable=lit(0x1c2737,0x04060a,.36)
 const wax=lit(0xf2dfb3,0x472906),flame=self(5.5,2.38,.42),light=self(1.53,2.61,3.83)
 const plain=lit(0xffffff,0x0b0a09)
 const stone=materials.stone.clone(),trim=materials.trim.clone()
 stone.color.setHex(0x89887e);trim.color.setHex(0xb8aa8f)
 // Shapes sharing a finish and a rigid transform use a single draw.
 const batches=new Map()
 const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,10),disc=new T.CylinderGeometry(1,1,1,48)
 const cone=new T.CylinderGeometry(.08,1,1,10),sphere=new T.SphereGeometry(1,20,12),gem=new T.OctahedronGeometry(1),plane=new T.PlaneGeometry(1,1)
 const mat4=new T.Matrix4(),mat3=new T.Matrix3(),rot=new T.Quaternion(),vec=new T.Vector3(),color=new T.Color()
 const axis=new T.Vector3(0,1,0),up=new T.Vector3(),dim=new T.Vector3()
 let base=fixed
 function add(m,g,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0,tint=0xffffff){
  if(!batches.has(base))batches.set(base,new Map())
  const list=batches.get(base)
  if(!list.has(m))list.set(m,{p:[],n:[],uv:[],c:[],i:[]})
  const out=list.get(m),offset=out.p.length/3
  const a=g.attributes
  color.set(tint)
  if(rx?.isQuaternion)rot.copy(rx)
  else rot.setFromEuler(new T.Euler(rx,ry,rz,'YXZ'))
  mat4.compose(up.set(x,y,z),rot,dim.set(w,h,d));mat3.getNormalMatrix(mat4)
  const metric=(m===stone||m===trim||m===oak||m===dark||m===brass)
  for(let i=0;i<a.position.count;i++){
   vec.fromBufferAttribute(a.position,i).applyMatrix4(mat4)
   out.p.push(vec.x,vec.y,vec.z)
   vec.fromBufferAttribute(a.normal,i).applyMatrix3(mat3).normalize()
   out.n.push(vec.x,vec.y,vec.z)
   out.c.push(color.r,color.g,color.b)
   if(metric){
    const n=a.normal
    const wide=Math.abs(n.getX(i))>.65?d:w
    const tall=Math.abs(n.getY(i))>.65?d:h
    out.uv.push(a.uv.getX(i)*wide+x+z,a.uv.getY(i)*tall+y)
   }else out.uv.push(a.uv.getX(i),a.uv.getY(i))
  }
  if(g.index)for(const n of g.index.array)out.i.push(n+offset)
  else for(let j=0;j<a.position.count;j++)out.i.push(offset+j)
 }
 function flush(){
  for(const [target,list] of batches)for(const [mat,data] of list){
   const geo=new T.BufferGeometry()
   for(const [k,d,size] of [['position',data.p,3],['normal',data.n,3],['uv',data.uv,2],['color',data.c,3]])geo.setAttribute(k,new T.Float32BufferAttribute(d,size))
   geo.setIndex(data.i)
   mat.vertexColors=true
   const o=new T.Mesh(geo,mat)
   o.receiveShadow=true
   o.castShadow=(mat===plain||mat===oak||mat===brass||mat===steel)&&target.parent===fixed&&target!==engine
   target.add(o)
  }
 }
 const box=(m,...a)=>add(m,cube,...a)
 const cyl=(m,x,y,z,r,h)=>add(m,r>.58?disc:tube,x,y,z,r,h,r)
 const orb=(m,x,y,z,r,t=0xffffff)=>add(m,sphere,x,y,z,r,r,r,0,0,0,t)
 function rod(m,a,b,r,g=tube){
  const dir=new T.Vector3(...b).sub(new T.Vector3(...a)),len=dir.length()
  if(len<.00001)return
  const q=new T.Quaternion().setFromUnitVectors(axis,dir.normalize())
  add(m,g,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,r,len,r,q)
 }
 function ring(m,x,y,z,r,s,rx=PI/2,ry=0,rz=0){
  add(m,new T.TorusGeometry(r,s,6,r>1?96:42),x,y,z,1,1,1,rx,ry,rz)
 }
 function tile(w,h,draw){
   const cv=document.createElement('canvas');cv.width=w;cv.height=h
   draw(cv.getContext('2d'),w,h)
   const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
   return t
 }
 function texture(map,color,emissive,bump=.006){
   return new T.MeshStandardMaterial({map,color,emissive,emissiveMap:map,bumpMap:map,bumpScale:bump,roughness:.56})
 }
 // Stippled charts used as portable planispheres, and as a walkable
 // polar dial inlaid in the floor of the rotunda.
 function atlas(sheet){
  return tile(sheet?768:1536,sheet?768:1536,(g,w,h)=>{
   const ink=sheet?'#513a29':'#e4b76c',paper=sheet?'#e0cb9e':'#172735'
   g.fillStyle=paper;g.fillRect(0,0,w,h)
   for(let i=0;i<82000;i++){
    g.fillStyle=i%2?'#241b1333':'#fffbed16'
    g.fillRect(rand()*w,rand()*h,1+rand()*6,1+rand()*2)
   }
   g.scale(w/1200,h/1200);g.translate(600,600)
   const loop=(r,d=1,color=ink)=>{
    g.lineWidth=d;g.strokeStyle=color;g.beginPath();g.arc(0,0,r,0,tau);g.stroke()
   }
   g.fillStyle=ink;g.strokeStyle=ink;g.textAlign='center'
   if(sheet){
    for(let j=0;j<32;j++){
     g.rotate(PI/16);g.fillRect(-1,70,2,386)
     g.save();g.translate(0,275);loop(186,.85);g.restore()
    }
   }
   for(const r of [90,110,135,162,195,226,285,350,414,451,504,549,566,583])loop(r,r>448?4:1.1)
   for(let i=0;i<360;i++){
     g.save();g.rotate(i*tau/360)
     g.fillRect(-1.1,548,2.2,i%15===0?32:i%5===0?19:8)
     if(i%15===0){
      g.font='23px Georgia';g.fillText(String(i)+'°',0,-516)
     }
     if(i%30===0){
      g.font='bold 26px Georgia';g.fillText(['ARIES','TAURUS','GEMINI','CANCER','LEO','VIRGO','LIBRA','SCORPIO','SAGITTARIUS','CAPRICORN','AQUARIUS','PISCES'][i/30],0,-466)
      g.rotate(PI/12);g.fillRect(-1,451,2,55)
     }
     g.restore()
   }
   for(let i=0;i<16;i++){
    g.rotate(PI/8)
    const l=i%4===0?441:i%2===0?343:207
    g.beginPath();g.moveTo(-31,64);g.lineTo(0,l);g.lineTo(31,64);g.closePath();g.stroke()
    g.beginPath();g.moveTo(-31,64);g.lineTo(0,l);g.lineTo(0,64);g.fill()
   }
   for(let k=0;k<(sheet?680:150);k++){
    const r=rand()*316+117,a=rand()*tau,x=r*cos(a),y=r*sin(a),s=rand()**4*6+1
    g.fillRect(x-s,y-.7,s*2,1.4);g.fillRect(x-.7,y-s,1.4,s*2)
   }
   loop(56,6);loop(44,2)
  })
 }
 const plan=texture(atlas(true),0xffefca,0x483026)
 const dial=texture(atlas(false),0xede4d0,0x353025,.013)
 const surface=materials.dark.clone();surface.color.setHex(0x686864);surface.roughness=.46
 box(surface,0,-.13,0,18.4,.24,18.4)
 const Z=-1.64
 add(dial,new T.CircleGeometry(5.64,128),0,.006,Z,1,1,1,-PI/2)
 for(const r of [1.92,3.7,4.236,5.632,5.79,6.31])ring(brass,0,.01,Z,r,.019)
 // The dome is a painted celestial chart above the rotating planetarium.
 const domeMap=tile(2048,768,(g,w,h)=>{
   const a=g.createLinearGradient(0,0,0,h)
   a.addColorStop(0,'#09122e');a.addColorStop(.46,'#1a3460');a.addColorStop(1,'#517d9b')
   g.fillStyle=a;g.fillRect(0,0,w,h)
   for(let j=0;j<710;j++){
    const x=rand()*w,y=235+107*sin(x/w*tau)+rand()*176,r=6+rand()*91
    const b=g.createRadialGradient(x,y,0,x,y,r)
    b.addColorStop(0,j%2?'#a7d6ec0c':'#8067a30e');b.addColorStop(1,'#8c83ae00')
    g.fillStyle=b;g.fillRect(x-r,y-r,r*2,r*2)
   }
   for(let i=0;i<16200;i++){
    const x=rand()*w,y=rand()*h,r=.3+rand()**15*1.6
    g.fillStyle=i%3?'#e2f3ff':'#f5ddad'
    g.globalAlpha=.3+rand()*.7;g.fillRect(x,y,r,r)
   }
   g.globalAlpha=1;g.lineWidth=1.2;g.strokeStyle='#cce7fc90'
   for(let j=0;j<40;j++){
    let x=rand()*w,y=rand()*h
    g.beginPath();g.moveTo(x,y)
    for(let n=0;n<6;n++){
     x+=rand()*43-9;y+=rand()*76-38;g.lineTo(x,y)
     g.fillStyle='#fff5de';g.fillRect(x-2,y-2,4,4)
    }
    g.stroke()
   }
 })
 const sky=new T.MeshBasicMaterial({map:domeMap,side:T.BackSide,color:new T.Color(.69,.91,1.32)})
 add(sky,new T.SphereGeometry(1,80,28,0,tau,0,PI/2),0,6.34,0,9,5.68,9)
 for(let r of [8.89,8.84,8.78,7.74,6.17,4.4,2.6,1.55]){
   ring(r>8.8?steel:brass,0,6.31+5.55*Math.sqrt(1-(r/8.9)**2),0,r,r>8.8?.076:.033)
 }
 for(let i=0;i<16;i++){
   const a=tau*i/16
   const p=b=>[8.91*cos(b)*sin(a),6.34+5.59*sin(b),8.91*cos(b)*cos(a)]
   for(let k=0;k<16;k++)rod(i%2?brass:sable,p(k*PI/32),p((k+1)*PI/32),i%2?.027:.091)
 }
 // The flat spandrels stop at the circular springing of the vault.
 const top=new T.Shape()
 top.moveTo(-9,-9);top.lineTo(9,-9);top.lineTo(9,9);top.lineTo(-9,9);top.closePath()
 const opening=new T.Path();opening.absarc(0,0,8.917,0,tau,true);top.holes.push(opening)
 add(dark,new T.ShapeGeometry(top,64),0,6.39,0,1,1,1,PI/2)
 ring(brass,0,6.379,0,8.933,.126)
 const leading=tile(1024,1024,(g,w,h)=>clearLeads(g,w,h,136,800,1358))
 const view=liveGlass(new T.MeshBasicMaterial({map:leading}),'suite')
 // Raised sewing supports cross convex leather backs. All sixteen bindings
 // share one atlas. Apply the losses after tooling so the foil breaks too.
 let bindingSeed=712381
 const pick=()=>((bindingSeed=Math.imul(1664525,bindingSeed)+1013904223>>>0)/4294967296)
 const dyes=['#6a392c','#345161','#53412c','#364e46','#735239','#50304a','#243549','#543e35']
 const folios=['LUNA','ORBITÆ','ASTRA','SOL','STELLÆ','POLARIS','NOVA','VENUS','CAELUM','MERIDIES','ZODIAC','NOCTIS','OPUS','SIDERA','MARS','COMETA']
 const cords=[.08,.225,.48,.759,.918]
 const spines=texture(tile(1024,1024,g=>{
   for(let i=0;i<16;i++){
     g.save();g.translate(i%8*128,i<8?0:512)
     g.fillStyle=dyes[i%8];g.fillRect(0,0,128,512)
     const patina=g.createLinearGradient(0,0,128,0)
     for(const [u,c] of [[0,'#0e0911c8'],[.22,'#ffe3ac21'],[.67,'#29150a03'],[1,'#110a0baf']])patina.addColorStop(u,c)
     g.fillStyle=patina;g.fillRect(0,0,128,512)
     g.fillStyle='#100f1b8a';g.fillRect(11,126,106,107)
     g.strokeStyle='#c99d60';g.lineWidth=2
     g.strokeRect(11,126,106,107);g.strokeRect(15,130,98,99)
     g.textAlign='center'
     for(const [offset,tone] of [[2,'#100e0b'],[0,'#ffe4a5']]){
       g.fillStyle=tone;g.font='bold 23px Georgia,serif'
       g.fillText(folios[i],64,171+offset,90)
       g.font='17px Georgia,serif';g.fillText('VOL. '+['I','II','III','IV'][i%4],64,207+offset,86)
     }
     for(const t of cords){
       const y=512*t
       g.fillStyle='#1d100c';g.fillRect(0,y-6,128,14)
       g.fillStyle='#d6a768';g.fillRect(0,y-5,128,3);g.fillRect(0,y+1,128,2)
     }
     g.save();g.translate(64,316)
     for(let j=0;j<8;j++){
       g.rotate(PI/8)
       g.beginPath();g.ellipse(0,0,33,11,0,0,tau);g.stroke()
     }
     g.restore()
     for(let j=0;j<2500;j++){
       g.fillStyle=j%3?'#120d1436':'#f7d99c32'
       g.fillRect(pick()*128,pick()*512,1+4*pick(),1+pick())
     }
     abrade(g,128,512,pick,true)
     g.restore()
   }
 }),0xffffff,0x524c45,.0027)
 const paper=texture(tile(256,256,(g,w,h)=>{
   for(let i=0;i<256;i++){
     g.fillStyle=['#bb9b70','#e3c591','#e4ceab','#9a7450'][pick()*4|0]
     g.fillRect(i,0,1,256)
   }
   agePaper(g,w,h,pick)
 }),0xffe6c1,0x27221b,.0015)
 const cover=texture(tile(256,384,(g,w,h)=>{
   g.fillStyle='#beb5a7';g.fillRect(0,0,w,h)
   for(let j=0;j<4;j++){
     g.strokeStyle=j%2?'#594e39':'#ffefb1';g.lineWidth=2
     const d=8+j*5;g.strokeRect(d,d,w-2*d,h-2*d)
     g.beginPath();g.ellipse(128,192,64,75,j*PI/4,0,tau);g.stroke()
   }
   abrade(g,w,h,pick)
 }),0xffffff,0x161515,.002)
 const patterns=folios.map((_,n)=>{
   const rows=[0,...cords.flatMap(t=>[t-.017,t,t+.017]),1]
   const g=new T.PlaneGeometry(1,1,4,rows.length-1)
   const {position,uv}=g.attributes
   for(let i=0;i<position.count;i++){
     const u=(i%5)/4,t=rows[i/5|0]
     position.setXYZ(i,u-.5,.5-t,Math.sin(u*PI)*.011+(cords.includes(t)?.004:0))
     uv.setXY(i,(n%8+.017+.966*u)/8,1-((n>>3)+.005+.99*t)/2)
   }
   g.computeVertexNormals()
   return g
 })
 function volume(x,y,z,w,h,d,lean,yaw=0){
   const n=pick()*16|0,rotation=new T.Quaternion().setFromEuler(new T.Euler(0,yaw,lean,'YXZ'))
   const pt=(a,b,c)=>new T.Vector3(a,b,c).applyQuaternion(rotation).add(new T.Vector3(x,y,z)).toArray()
   box(paper,...pt(0,0,-.001),w-.015,h-.016,d-.017,rotation)
   for(const s of [-1,1])box(cover,...pt((w-.007)*s*.5,0,0),.007,h,d,rotation,0,0,dyes[n%8])
   box(cover,...pt(0,0,d*.5-.006),w-.013,h-.002,.01,rotation,0,0,dyes[n%8])
   add(spines,patterns[n],...pt(0,0,d*.5+.0006),w,h,1,rotation)
 }
 const twinkle=[],sides=[-1,1]
 function candle(x,y,z,h){
   cyl(brass,x,y+.029,z,.117,.058);cyl(brass,x,y+.094,z,.042,.13)
   cyl(gold,x,y+.168,z,.089,.036)
   cyl(wax,x,y+.19+h*.5,z,.046,h)
   add(flame,cone,x,y+.277+h,z,.043,.17,.043,0,0,.103)
   twinkle.push({base,x,y:y+.225+h,z})
 }
 for(let k=0;k<4;k++){
   const A=k*PI/2
   base=group(-9*sin(A),0,-9*cos(A));base.rotation.y=A
   box(stone,0,3.23,-.196,18.3,6.69,.39)
   for(const y of [.22,1.43,5.91,6.3])box(trim,0,y,.062,18,.27,.249)
   for(const y of [.393,5.702,6.101])box(brass,0,y,.195,18,.061,.047)
   for(let j=-2;j<=2;j++){
    const x=3.23*j
    if(k===2&&j===0){
      box(dark,0,1.91,.26,3.11,3.82,.411)
      for(let i=-7;i<=7;i++)box(oak,.199*i,1.879,.466,.192,3.743,.08)
      for(const s of sides){
       rect(1.65*s,8.51,.58,.51)
       cyl(trim,1.65*s,1.996,.371,.244,4.05)
       for(const y of [.421,1.042,2.92,3.46]){
        box(sable,.847*s,y,.54,1.241,.138,.08)
        for(let n=0;n<5;n++)orb(gold,s*(.36+n*.24),y,.595,.035)
       }
       ring(gold,s*.235,1.254,.649,.13,.024,0)
       box(brass,s*.125,1.98,.536,.046,3.6,.051)
      }
      box(trim,0,3.948,.24,3.564,.334,.536)
      ring(gold,0,3,.541,.536,.041,0)
      for(let i=0;i<8;i++)rod(brass,[0,3,.56],[.451*sin(i*PI/4),3+.451*cos(i*PI/4),.55],.027)
      continue
    }
    const arc=new T.Shape()
    arc.moveTo(-1.27,1.61);arc.lineTo(1.27,1.61);arc.lineTo(1.27,4.31)
    arc.quadraticCurveTo(1.21,5.13,0,5.788);arc.quadraticCurveTo(-1.21,5.13,-1.27,4.31);arc.closePath()
    const windowGeo=new T.ShapeGeometry(arc,12),uv=windowGeo.attributes.uv
    for(let n=0;n<uv.count;n++)uv.setXY(n,.5+uv.getX(n)*.28,(uv.getY(n)-1.6)/4.2)
    add(view,windowGeo,x,0,.026)
    for(let s of sides){
      for(let i=0;i<8;i++){
       const p=t=>[x+s*1.3*(1-t*t),4.302+t*1.473,.159]
       rod(trim,p(i/8),p((i+1)/8),.107)
      }
      box(sable,x+s*.418,3.31,.117,.097,3.401,.171)
      ring(brass,x+s*.498,4.76,.135,.379,.043,0)
      box(steel,x,3.54,.158,2.569,.056,.086)
    }
    ring(gold,x,5.216,.148,.304,.04,0)
    for(let i=0;i<6;i++)ring(brass,x+.162*sin(i*PI/3),5.216+.162*cos(i*PI/3),.155,.115,.024,0)
    box(oak,x,.85,.16,3.12,1.19,.22)
    for(let l=0;l<4;l++){
     box(dark,x-1.08+.72*l,.86,.29,.591,.884,.059)
     box(brass,x-1.08+.72*l,1.14,.338,.261,.044,.069)
    }
   }
   for(let l=-2;l<=3;l++){
    const x=(l-.5)*3.23
    cyl(trim,x,3.1,.181,.202,6.25)
    for(const y of [.44,.601,1.45,5.28,5.46,5.74,6.16])cyl(y===5.46?brass:stone,x,y,.181,y===5.74?.364:.274,.145)
    if(Math.abs(x)<7){
     box(brass,x,2.44,.367,.156,.127,.741)
     candle(x,2.48,.677,.386)
    }
   }
   for(const s of sides){
    box(oak,s*6.356,1.77,.43,2.685,3.54,.283)
    for(const edge of sides)box(oak,s*6.356+edge*1.311,1.77,.853,.083,3.54,.728)
    box(dark,s*6.356,.211,.881,2.61,.414,.624)
    box(dark,s*6.356,3.634,.54,2.816,.198,1.106)
    for(let j=0;j<5;j++){
     const y=.42+j*.625
     box(dark,s*6.356,y,.891,2.738,.065,.664)
     box(brass,s*6.356,y,1.218,2.673,.021,.029)
     let cursor=-1.247
     while(cursor<1.184){
      const w=.074+.085*pick(),h=.313+.219*pick(),d=.218+.112*pick()
      const lean=pick()<.13?(pick()-.5)*.48:0
      const span=w*cos(lean)+h*Math.abs(sin(lean)),high=h*cos(lean)+w*Math.abs(sin(lean))
      if(cursor+span>1.25)break
      const x=s*6.356+cursor+span*.5
      volume(x,y+.0325+high*.5,1.187-.064*pick()-d/2,w,h,d,lean)
      cursor+=span+.004+pick()*.009+(pick()<.06?.107:0)
     }
    }
    k%2?rect(-(9-.61)*sin(A),-s*6.36*sin(A),1.23,2.76):rect(s*6.36*cos(A),-(9-.61)*cos(A),2.76,1.23)
   }
   // Study benches with individual star atlases, rolls of vellum and wax lights.
   if(k===2)continue
   for(const s of sides){
    const u=2.91*s
    for(let j=0;j<2;j++){
     const y=1.059+j*.188
     box(oak,u,y,1.45-j*.517,3.107,.132,1.26-j*.769)
     box(brass,u,y,.811,3.118,.037,.038)
    }
    for(let a of sides)for(let d of sides)cyl(dark,u+1.316*a,.509,1.45+d*.427,.088,1.081)
    add(plan,plane,u,1.131,1.611,1.011,.829,1,-PI/2,.18*s)
    for(let i=0;i<4;i++)rod(wax,[u-.39,1.367,1.02-i*.063],[u+.36,1.367,1.02-i*.063],.061)
    for(let j=0;j<3;j++)volume(u+.922,1.178+.106*j,1.59,.106,.51-.029*j,.429-.026*j,-PI/2,.085*j)
    for(let j=0;j<3;j++)candle(u-.871-.184*j,1.311,.966,.164+rand()*.382)
    for(const q of sides){
     cyl(dark,u+q*.661,.538,2.62,.375,.124)
     cyl(brass,u+q*.661,.28,2.62,.063,.479)
     cyl(dark,u+q*.661,.065,2.62,.267,.105)
    }
    if(k%2)rect(-7.286*sin(A),-u*sin(A),2.62,3.149)
    else rect(u,-7.286,3.149,2.62)
   }
 }
 base=fixed
 // The equatorial drive has a stack of nested counter-rotating gears.
 circle(0,Z,2.653)
 const engine=group(0,0,Z)
 base=engine
 for(const [r,y,h,m] of [[2.534,.119,.219,dark],[2.45,.25,.106,brass],[2.299,.326,.136,sable],[1.974,.43,.089,gold],[1.546,.721,.582,dark],[1.727,1.063,.113,brass],[1.893,1.148,.118,sable],[.394,1.687,1.19,steel],[.263,2.228,.686,brass]]){
  cyl(m,0,y,0,r,h)
 }
 for(let j=0;j<32;j++){
  const a=tau*j/32
  cyl(j%2?gold:brass,1.544*sin(a),.736,1.544*cos(a),.079,.544)
  if(j%4===0){
   const x=1.76*sin(a),z=1.76*cos(a)
   cyl(brass,x,.79,z,.092,.593)
   orb(gold,x,.803,z,.137)
  }
 }
 function gear(y,r,n,speed){
   const drive=group(0,y,0,engine)
   base=drive
   const scale=r/2
   ring(brass,0,0,0,r,.062*scale)
   ring(gold,0,.059,0,r-.098*scale,.016*scale)
   for(let i=0;i<n;i++){
    const a=i*tau/n
    box(brass,(r+.067*scale)*sin(a),0,(r+.067*scale)*cos(a),r*PI/n,.109*scale,.179*scale,0,a)
    if(i%8===0){
     box(gold,r*.49*sin(a),0,r*.49*cos(a),.081*scale,.046*scale,r*.99,0,a)
     orb(steel,r*.89*sin(a),.05*scale,r*.89*cos(a),.071*scale)
    }
   }
   actions.push(t=>drive.rotation.y=speed*t)
 }
 gear(.46,2.173,88,.07);gear(1.23,1.734,72,-.125);gear(1.385,1.116,56,.165);gear(1.53,.614,32,-.201)
 base=engine
 const centre=2.958
 // A luminous model star surrounded by eight orbiting globes, supported by
 // individual brass cranks. The outer arch is a divided meridian circle.
 const solar=new T.Mesh(new T.SphereGeometry(.531,48,26),new T.ShaderMaterial({
  uniforms:{t:{value:0}},
  vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float t;varying vec3 p;
    void main(){
      vec3 k=p*16.;
      float val=.52;
      for(int j=0;j<5;j++){
        val+=.107*cos(k.x+sin(k.y*2.)+t)*sin(k.z*1.7+cos(k.x)-t*.36);
        k=k.yzx*1.92+cos(k*1.33);
      }
      gl_FragColor=vec4(vec3(3.6,1.28,.257)*val*val*2.75+vec3(1.23,.392,.052),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
 }))
 engine.add(solar);solar.position.y=centre
 actions.push(t=>{solar.material.uniforms.t.value=t;solar.rotation.y=t*.095})
 for(let i=0;i<18;i++){
  const a=i*tau/18
  rod(gold,[.533*sin(a),centre+.533*cos(a),0],[.726*sin(a),centre+.726*cos(a),0],.037,cone)
 }
 for(const r of [.614,2.58,2.688,2.766])ring(r===2.58?brass:gold,0,centre,0,r,r===2.58?.064:.018,0)
 for(let i=0;i<144;i++){
  const a=tau*i/144
  box(gold,2.672*sin(a),centre+2.672*cos(a),0,.019,i%6?.116:.271,.033,0,0,-a)
  if(!(i%12)){
   const x=2.689*sin(a),y=centre+2.689*cos(a)
   add(steel,gem,x,y,0,.134,.216,.135,0,0,-a)
   add(light,gem,x,y,.124,.047,.081,.027,0,0,-a)
  }
 }
 for(let s of sides){
  cyl(brass,s*2.58,1.478,0,.089,2.96)
  cyl(sable,s*2.58,.11,0,.28,.22)
  for(let i of [.38,1.62,1.83,2.631,2.925])cyl(gold,2.58*s,i,0,.13,.093)
  orb(brass,2.58*s,centre,0,.211)
 }
 const glazes=[0x827777,0xd0ac78,0x3a8dc8,0xc35a3b,0xc49768,0xe5b880,0x6cbabc,0x425b99]
 for(let j=0;j<8;j++){
   const radius=.804+j*.238,r=[.079,.113,.144,.105,.273,.205,.128,.122][j]
   const orbit=group(0,centre,0,engine)
   orbit.rotation.x=-.105-.048*j
   orbit.rotation.z=.2*cos(j*1.9)
   base=orbit;ring(j%2?gold:brass,0,0,0,radius,.009)
   const arm=group(0,0,0,orbit)
   base=arm
   const y=-.699-j*.076
   rod(gold,[0,y,0],[radius,y,0],.021)
   rod(brass,[radius,y,0],[radius,0,0],.02)
   cyl(steel,radius,y,0,.067,.104)
   cyl(gold,radius,-r,0,r*.54,.062)
   const planetMap=tile(256,128,(g,w,h)=>{
    g.fillStyle='#ebe6df';g.fillRect(0,0,w,h)
    for(let k=0;k<1200;k++){
     g.fillStyle=k%2?'#221f2527':'#fff8eb61'
     g.fillRect(rand()*w,rand()*h,rand()*61,rand()*1.5)
    }
    if(j===2)for(let k=0;k<24;k++){
      const a=rand()*w,b=rand()*h
      g.fillStyle='#95b68e'
      for(let n=0;n<48;n++)g.fillRect(a+rand()*19,b+rand()*9,rand()*8,rand()*7)
    }
   })
   const m=texture(planetMap,glazes[j],new T.Color(glazes[j]).multiplyScalar(.15))
   orb(m,radius,0,0,r)
   if(j===5)for(let i=0;i<5;i++)ring(i===1?steel:gold,radius,0,0,.275+i*.031,.013,1.25,.53)
   if(j===2||j===4){
    const satellite=group(radius,0,0,arm)
    base=satellite
    ring(gold,0,0,0,r+.092,.006);orb(plain,r+.092,0,0,.036,0xdcdad2)
    actions.push(t=>satellite.rotation.y=t*.98)
   }
   actions.push(t=>arm.rotation.y=2.87*j+.9+t*(.49/(j+1)))
 }
 // A second pendulous astrolabe marks sidereal time beneath the lantern.
 const zenith=group(0,7.125,-1.64)
 base=zenith
 cyl(brass,0,2.34,0,.041,4.75)
 for(let i=0;i<5;i++){
  ring(i%2?gold:brass,0,0,0,1.127+i*.082,.034,.32*i,.56*i)
 }
 orb(light,0,0,0,.136)
 actions.push(t=>zenith.rotation.y=t*.083)
 // Lacquered brass refractor, viewfinder, racks and terrestrial scale.
 const optics=weatheredInstruments(T)
 function telescope(x,z,a,k){
   const {brass,gold,sable,steel,lens}=optics
   const stand=group(x,0,z)
   stand.rotation.y=a;stand.scale.setScalar(k)
   circle(x,z,1.26*k)
   base=stand
   for(let j=0;j<3;j++){
    const t=j*tau/3
    const p=r=>[sin(t)*r,(1.281-r)*1.89,cos(t)*r]
    rod(dark,p(.1),p(1.275),.091)
    rod(brass,p(.757),p(.81),.126)
    rod(brass,p(1.201),p(1.28),.117)
    for(const u of [.235,.73,1.17]){
     rod(steel,p(u),p(u+.017),.107)
     rod(brass,p(u-.029),p(u),.105)
    }
    const at=p(.78)
    orb(gold,at[0]+.104*sin(t),at[1],at[2]+.104*cos(t),.035)
    rod(steel,p(.89),[0,1.266,0],.044)
   }
   cyl(steel,0,2.32,0,.206,.53)
   cyl(gold,0,2.147,0,.35,.098)
   cyl(brass,0,2.601,0,.31,.217)
   for(const s of sides){
     rod(brass,[.24*s,2.59,0],[.421*s,3.036,0],.083)
     rod(gold,[.246*s,3,0],[.534*s,3,0],.118)
     ring(gold,.451*s,3,0,.411,.036,0,PI/2)
     ring(brass,.451*s,3,0,.369,.024,0,PI/2)
     rod(steel,[.479*s,3,0],[.511*s,3,0],.167,disc)
     rod(brass,[.508*s,3,0],[.574*s,3,0],.096)
     box(sable,.576*s,3,0,.006,.122,.009,.68)
     for(let i=0;i<90;i++){
       const u=i*tau/90,r=i%5===0?.39:.404
       box(i%5===0?sable:steel,.487*s,3+r*cos(u),r*sin(u),.008,i%5===0?.072:.029,.008,u)
     }
     for(let i=0;i<6;i++){
       const a=tau*i/6
       rod(gold,[.504*s,3+.13*cos(a),.13*sin(a)],[.523*s,3+.13*cos(a),.13*sin(a)],.014)
     }
     for(let j=0;j<8;j++)rod(brass,[.452*s,3,0],[.452*s,3+.41*cos(j*PI/4),.41*sin(j*PI/4)],.014)
   }
   const tubeMount=group(0,3,0,stand);tubeMount.rotation.x=-.51
   base=tubeMount
   const barrel=(m,a,b,r)=>rod(m,[0,0,a],[0,0,b],r,disc)
   barrel(sable,-1.41,1.91,.329)
   barrel(brass,-1.598,-.53,.282)
   barrel(steel,-1.94,-1.47,.143)
   barrel(gold,-2.056,-1.86,.084)
   barrel(sable,-2.134,-2.03,.122)
   barrel(brass,.74,1.905,.348)
   barrel(steel,1.853,2.23,.396)
   barrel(gold,2.154,2.263,.417)
   barrel(sable,2.251,2.274,.357)
   add(lens,sphere,0,0,2.266,.319,.319,.048)
   add(lens,sphere,0,0,-2.132,.075,.075,.012)
   ring(brass,0,0,-2.132,.1,.018,0)
   for(let i=0;i<24;i++){
    const a=i*tau/24
    rod(i%3?brass:steel,[.38*cos(a),.38*sin(a),2.25],[.38*cos(a),.38*sin(a),2.268],.016)
    box(i%4?brass:sable,.144*cos(a),.144*sin(a),-1.749,.013,.01,.22,0,0,a)
   }
   for(const z of [-1.32,-.39,.34,.842,1.41,1.864]){
     ring(sable,0,0,z,.366,.011,0)
     ring(brass,0,0,z+.05,.367,.009,0)
     for(let i=0;i<10;i++){
       const b=i*tau/10+z
       rod(steel,[.36*cos(b),.36*sin(b),z+.025],[.38*cos(b),.38*sin(b),z+.025],.016)
     }
   }
   for(let i=0;i<46;i++){
    box(gold,0,-.331,-.97+i*.014,.065,.026,.006)
   }
   rod(brass,[-.39,-.316,-.766],[.39,-.316,-.766],.041)
   for(const s of sides){
     rod(gold,[s*.346,-.316,-.766],[s*.409,-.316,-.766],.098,disc)
     ring(steel,s*.39,-.316,-.766,.097,.009,0,PI/2)
   }
   for(const d of [-1.41,-1.32,-.473,-.39,.34,.731,.842,1.41,1.864])barrel(gold,d,d+.055,.369)
   for(const d of [-.706,.316])rod(brass,[0,.281,d],[0,.53,d],.049)
   rod(sable,[0,.536,-1.21],[0,.536,.612],.103)
   rod(gold,[0,.536,.5],[0,.536,.731],.118)
   for(let s of sides)rod(brass,[s*.306,.128,-1.13],[s*.306,.128,1.71],.027)
 }
 telescope(4.658,-1.81,-.61,1)
 telescope(-4.68,-1.73,.84,.699)
 base=fixed
 const point=(x,y,z,hue,power,limit)=>{
  const key=new T.PointLight(hue,power,limit,1.8)
  key.position.set(x,y,z);fixed.add(key);return key
 }
 const star=point(0,centre,Z,0xffbf79,31,11)
 point(0,5.38,-7.2,0x8bbcff,54,14)
 point(4.96,3.16,1.36,0xffc269,17,8)
 point(-5.44,4.19,2.4,0x96caff,28,11)
 const haze=tile(128,128,g=>{
   const a=g.createRadialGradient(64,64,0,64,64,64)
   for(const [u,k] of [[0,1],[.16,.54],[.43,.16],[1,0]])a.addColorStop(u,'rgba(255,226,183,'+k+')')
   g.fillStyle=a;g.fillRect(0,0,128,128)
 })
 const umbra=new T.MeshBasicMaterial({map:haze,color:0x030511,transparent:true,opacity:.93,depthWrite:false})
 function pool(x,z,w,d){
   const mark=new T.Mesh(plane,umbra);mark.position.set(x,.015,z)
   mark.rotation.x=-PI/2;mark.scale.set(w,d,1);fixed.add(mark)
 }
 pool(0,Z,8.7,8.7)
 for(const s of sides){
  pool(s*4.67,-1.81,3.81,3.81)
  pool(s*2.91,-7.29,6.6,5.7)
  for(const u of sides)pool(s*7.29,u*2.91,5.7,6.6)
 }
 const halo=new T.SpriteMaterial({map:haze,color:0xffb755,transparent:true,opacity:.34,blending:T.AdditiveBlending,depthWrite:false})
 const glow=new T.Sprite(halo)
 glow.position.set(0,centre,Z);glow.scale.set(3.831,3.831,1);fixed.add(glow)
 const pin=new T.BufferGeometry(),stars=[]
 for(const {base,x,y,z} of twinkle)stars.push(...base.localToWorld(new T.Vector3(x,y,z)).toArray())
 pin.setAttribute('position',new T.Float32BufferAttribute(stars,3))
 fixed.add(new T.Points(pin,new T.PointsMaterial({map:haze,size:.74,color:0xffae4c,blending:T.AdditiveBlending,opacity:.36,transparent:true,depthWrite:false})))
 const cloud=new T.BufferGeometry(),pts=[]
 for(let j=0;j<1194;j++){
   const t=rand()*tau,d=1.22+rand()**2*6.23
   pts.push(d*sin(t),rand()*7.1+.58,d*cos(t))
 }
 cloud.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 const dust=new T.Points(cloud,new T.PointsMaterial({map:haze,color:new T.Color(2.3,2.83,3.75),size:.065,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
 fixed.add(dust)
 flush()
 updates.push(t=>{
  for(const f of actions)f(t)
  dust.rotation.y=t*.026;dust.position.y=.212*sin(t*.4)
  star.intensity=31+1.6*sin(t*2.13)
 })
}

// Surface survey in object space, shared by the static instruments outside
// and the room's smaller assemblies. R is exposed metal, G is corrosion
// and B is relief. Periodic noise keeps the scars continuous at seams.
let survey
export function weatheredInstruments(T){
 if(!survey){
  const n=512, data=new Uint8ClampedArray(n*n*4)
  let seed=6734568
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const noise=Float32Array.from({length:n*n},()=>rand()-.5)
  function layer(x,y,a){
   x*=a/n;y*=a/n
   const u=x|0,v=y|0
   let f=x-u,g=y-v
   f=f*f*(3-2*f);g=g*g*(3-2*g)
   const row=j=>noise[j*n+u]*(1-f)+noise[j*n+(u+1)%a]*f
   return row(v)*(1-g)+row((v+1)%a)*g
  }
  for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i+=4){
   const dirt=layer(x,y,5)+.76*layer(x,y,12)+.61*layer(x,y,25)+.45*layer(x,y,60)
   const chips=.58*layer(x,y,138)+.47*layer(x,y,248)+.32*(rand()-.5)
   const spots=dirt+chips,pit=rand()<.008||chips<-.49
   data[i]=pit?13:176-spots*111+chips*102-(spots>.28?51:0)
   data[i+1]=Math.max(0,spots-.39)*465
   data[i+2]=pit?22:144+chips*105-(spots>.42?52:0)
   data[i+3]=255
  }
  for(let j=0;j<440;j++){
   const a=rand()*6.28,x=rand()*n,y=rand()*n,r=rand()**3*53+4
   for(let s=0;s<r;s++){
    if(rand()<.2)continue
    const i=4*((((y+s*Math.cos(a))&511)*n)+((x+s*Math.sin(a))&511))
    data[i]=j%3?245:27;data[i+1]=0;data[i+2]=61
   }
  }
  survey=new T.DataTexture(new Uint8Array(data.buffer),n,n)
  survey.wrapS=survey.wrapT=T.RepeatWrapping
  survey.magFilter=T.LinearFilter;survey.minFilter=T.LinearMipmapLinearFilter
  survey.generateMipmaps=true;survey.anisotropy=4;survey.needsUpdate=true
 }
 function finish(color,glass=false){
  const mat=new T.MeshStandardMaterial({color,map:survey,bumpMap:survey,bumpScale:glass?.0004:.003,roughness:glass?.19:.48,metalness:glass?.26:.43})
  mat.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
    vMapUv = vBumpMapUv = vec2(position.x+.68*position.z,position.y-.61*position.z)*1.37;`)
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    vec3 mottle = texture2D(map,vMapUv).rgb;
    float worn = mottle.r;
    diffuseColor.rgb *= ${glass?'(.79+.24*worn)':'(.056+1.27*worn*worn)'};
    ${glass?'':'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.048,.19,.136),mottle.g*.91);'}
   `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor += (1.-worn)*.24;`)
    .replace('#include <opaque_fragment>',`
     float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
     outgoingLight+=diffuseColor.rgb*(.072+.26*edge);
     ${glass?'outgoingLight+=vec3(.078,.28,.4)*(.28+edge)*(.78+.19*normal.x)+step(.945,worn)*.19;':''}
     #include <opaque_fragment>`)
  }
  mat.customProgramCacheKey=()=>glass?'diamant-lens':'oxidised-instrument'
  return mat
 }
 return {brass:finish(0xc99a54),gold:finish(0xffce82),steel:finish(0x78929c),sable:finish(0x423b32),lens:finish(0x20536b,true)}
}
