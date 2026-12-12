import {liveGlass} from './windows.js'
import {clearLeads} from './tracery.js'
import {weatherSurface,bindery,patinate} from './dorms.js'
// Four interiors share the same local coordinates and circulation plan.
// The entrance is on the south wall at (0,9).
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {ageOak,metalwork} from './artisan.js'
export function build(ctx){
 const {THREE:T,scene,materials,updates,variant:v=0,rect,circle}=ctx
 const {sin,cos,abs,PI,pow,floor}=Math,tau=2*PI,sides=[-1,1]
 let n=7312+v*8756
 const rand=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 const readingSide=v%2?-1:1
 const readingX=readingSide*(1.98+.14*v),readingZ=-1.57-.15*v
 const lampPos=new T.Vector3(readingX+.26*readingSide,1.396,readingZ-.164)
 const [velour,border,dye,lining,light,lustre,wallColour,beams]=[
   [0xaf3036,'#a53324','#561b29','#d4a15f',0xb9d4ff,0xe2b16b,0xab9a82,0x685448],
   [0xd99d37,'#c68b2c','#292e26','#e4bc60',0xffeda6,0xf2bf65,0xb4a477,0x886a40],
   [0x324f9a,'#4363a0','#182135','#c5ad75',0xa6dfff,0xd49859,0x94a3b0,0x574f4b],
   [0x176454,'#327269','#122c2f','#bdc7b1',0x6cead9,0xb4c8c2,0x889b9a,0x484940]
 ][v]
 const paint=(w,h,fn,repeat=false)=>{
   const c=document.createElement('canvas');c.width=w;c.height=h
   fn(c.getContext('2d'),w,h)
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
   if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
   return t
 }
 function rosette(g,x,y,r,k){
   g.save();g.translate(x,y);g.strokeStyle=lining;g.fillStyle=border
   for(let d of [1,.92,.72,.55,.28]){
     g.beginPath()
     for(let j=0;j<2*k;j++){
       const a=PI*j/k,b=r*d*(j%2?.72:1)
       g.lineTo(b*sin(a),b*cos(a))
     }
     g.closePath();g.fill();g.stroke();g.fillStyle=d===1?dye:border
   }
   g.restore()
 }
 const silk=paint(768,1024,(g,w,h)=>{
   g.fillStyle=dye;g.fillRect(0,0,w,h);g.strokeStyle=lining;g.lineWidth=3
   for(let i=0;i<=h;i+=64)for(let j=0;j<w;j+=64)rosette(g,j+32,i,25,4)
   for(const d of [10,20,43,52,68,73]){
     g.lineWidth=d===43?35:5;g.strokeStyle=d===43?border:lining;g.strokeRect(d,d,w-2*d,h-2*d)
   }
   g.lineWidth=5;rosette(g,w/2,h/2,296,10)
   for(const s of sides)for(const j of sides)rosette(g,384+j*192,512+s*327,103,7)
   for(let i=0;i<67000;i++){g.fillStyle=i%2?'#fff5c534':'#120a1058';g.fillRect(rand()*w,rand()*h,rand()*5+1,1.6)}
   weatherSurface(g,w,h,rand,'linen')
 },true)
 const weave=paint(256,256,(g,w,h)=>{
   g.fillStyle='#ded6c2';g.fillRect(0,0,w,h)
   for(let i=0;i<256;i+=2){
     g.fillStyle='#64422f38';g.fillRect(0,i,w,1);g.fillRect(i,0,1,h)
   }
   for(let j=0;j<3900;j++){
     g.fillStyle=j%2?'#1b12213c':'#fff0d32d';g.fillRect(rand()*256,rand()*256,rand()*6,1)
   }
   weatherSurface(g,w,h,rand,'linen')
 },true)
 const mat=(color,m={})=>new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.74,...m})
 const basic=(color,map=null)=>new T.MeshBasicMaterial({color,map,side:T.DoubleSide})
 const stone=materials.stone.clone(),trim=materials.trim.clone(),slate=materials.dark.clone()
 stone.color.set(wallColour);trim.color.set(0xd5c9af);slate.color.set(0x575a60)
 for(const m of [stone,trim,slate])m.side=T.DoubleSide
 const oak=mat(beams),black=mat(0x393430),gold=mat(lustre,{metalness:.4}),iron=mat(0x494746,{metalness:.24})
 ageOak(oak,black);metalwork(gold,iron);patinate(paint,rand,gold,iron)
 const splits=paint(768,384,(g,w,h)=>{
   g.drawImage(oak.map.image,0,0,w,h)
   for(let j=0;j<85;j++){
     const a=rand()*w,y=rand()*h,l=15+rand()**2*280
     let t=y
     for(let i=0;i<l;i+=2){
       t+=rand()*.94-.47
       const r=(j%4===0?5:2)*sin(i/l*PI)
       g.fillStyle='#280e06bc';g.fillRect(a+i,t,2,r)
       g.fillStyle='#ffdb8f88';g.fillRect(a+i,t+r,2,1)
     }
   }
   weatherSurface(g,w,h,rand,'linen')
 },true)
 for(const m of [oak,black])Object.assign(m,{map:splits,bumpMap:splits,bumpScale:.023,roughnessMap:splits})
 const cloth=color=>mat(color,{map:weave,bumpMap:weave,bumpScale:.005})
 const paper=cloth(0xf6d8a8),wine=cloth(velour),sage=cloth(0x455a49),ink=cloth(0x262a34),russet=cloth(0x6f3830)
 const torn=mat(0xffe3c2,{map:silk,bumpMap:silk,bumpScale:.008})
 const glaze=mat(0xe3cdae,{roughness:.26}),char=mat(0x19100f),leaf=mat(0x637648)
 const wax=mat(0xffdfaa,{emissive:0x513521}),wick=basic(new T.Color(7,2.86,.52))
 const groups=new Map(),A=new T.Object3D(),p=new T.Vector3(),norm=new T.Vector3()
 const boxGeo=new T.BoxGeometry(),ballGeo=new T.SphereGeometry(1,12,8),tubeGeo=new T.CylinderGeometry(1,1,1,9)
 const pillow=new RoundedBoxGeometry(1,1,1,2,.22),seat=new RoundedBoxGeometry(1,1,1,2,.087)
 function item(m,g,x,y,z,w,h,d,rx=0,ry=0,rz=0,q){
   let b=groups.get(m)
   if(!b){b={p:[],n:[],uv:[],id:[]};groups.set(m,b)}
   const base=b.p.length/3,a=g.attributes
   A.position.set(x,y,z);A.scale.set(w,h,d);A.rotation.set(rx,ry,rz);if(q)A.quaternion.copy(q);A.updateMatrix()
   for(let i=0;i<a.position.count;i++){
     p.fromBufferAttribute(a.position,i).applyMatrix4(A.matrix);b.p.push(p.x,p.y,p.z)
     norm.fromBufferAttribute(a.normal,i)
     const U=a.uv.getX(i),V=a.uv.getY(i),W=norm.x?d:w,H=norm.y?d:h
     if(m===oak||m===black)b.uv.push(...(W>H?[U*W+z,V*H+y]:[V*H+x,U*W+z]))
     else if(m===stone||m===trim||m===slate)b.uv.push(U*W,V*H)
     else b.uv.push(U,V)
     norm.divide(A.scale).normalize().applyQuaternion(A.quaternion);b.n.push(norm.x,norm.y,norm.z)
   }
   if(g.index)for(const i of g.index.array)b.id.push(base+i)
   else for(let i=0;i<a.position.count;i++)b.id.push(base+i)
 }
 const box=(m,...a)=>item(m,boxGeo,...a),orb=(m,...a)=>item(m,ballGeo,...a)
 const drum=(m,x,y,z,r,h)=>item(m,tubeGeo,x,y,z,r,h,r)
 const ring=(m,x,y,z,r,t,rx=0,ry=0,rz=0)=>item(m,new T.TorusGeometry(r,t,6,36),x,y,z,1,1,1,rx,ry,rz)
 const up=new T.Vector3(0,1,0),Q=new T.Quaternion(),D=new T.Vector3()
 function rod(m,a,b,r){
   D.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
   const l=D.length();Q.setFromUnitVectors(up,D.normalize())
   item(m,tubeGeo,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,l,r,0,0,0,Q)
 }
 function sheet(m,u,v,fn,uvMap){
   const g=new T.PlaneGeometry(1,1,u,v),a=g.attributes
   for(let i=0;i<a.position.count;i++){
     const x=a.uv.getX(i),y=a.uv.getY(i)
     a.position.setXYZ(i,...fn(x,y))
     if(uvMap)a.uv.setXY(i,...uvMap(x,y))
   }
   g.computeVertexNormals();item(m,g,0,0,0,1,1,1)
 }
 function candle(x,y,z,r=1){
   drum(gold,x,y+.04*r,z,.103*r,.072*r)
   drum(wax,x,y+.221*r,z,.054*r,.307*r)
   orb(wick,x,y+.46*r,z,.027*r,.078*r,.026*r,0,0,.11)
 }
 // The nave has a continuous barrel shell with crossing stone ribs.
 box(slate,0,-.129,0,18.25,.23,18.25)
 if(v===3){
   for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++)
     box((i+j)%2===0?slate:stone,i*1.06,-.039,j*1.06,1.056,.078,1.056)
   for(const r of [3.32,3.46,3.83,3.94,5.12])ring(gold,0,-.009,0,r,.014,PI/2)
   for(let i=0;i<36;i++) {
     const a=tau*i/36
     box(gold,3.645*sin(a),.002,3.645*cos(a),.146,.009,.146,0,a+PI/4)
   }
 }else{
   for(let i=0;i<53;i++)box(i%9===0?black:oak,-8.84+i*.34,-.039,0,.336,.078,18.2)
   if(v===1)for(const [z,r] of [[1.58,3.45],[-4.09,2.026]])item(torn,new T.CircleGeometry(r,70),-.19,.013,z,1,1,1,-PI/2,0,.19)
   else sheet(torn,24,34,(u,t)=>[(u-.5)*(v===0?7.6:4.02)+.08*t,.013+.011*sin(t*23)*abs(u-.5)**6,5.44-11.27*t+.068*u])
 }
 for(const s of sides){
   box(stone,9.14*s,3.92,0,.31,8,18)
   box(stone,0,3.92,9.14*s,18,8,.31)
   for(let j=0;j<18;j++){
     const z=j-8.5
     box(black,s*8.85,.61,z,.28,1.24,.975)
     box(oak,s*8.67,.61,z,.13,.95,.793)
     box(black,z,.61,s*8.85,.975,1.24,.28)
     box(oak,z,.61,s*8.67,.793,.95,.13)
   }
   for(const y of [.126,1.19]){
     box(oak,8.69*s,y,0,.48,.166,18)
     box(oak,0,y,8.69*s,18,.166,.48)
     box(gold,8.485*s,y+.077,0,.097,.035,18)
   }
 }
 const vault=(a,z)=>[9.16*sin(a),4.1+3.84*cos(a),z]
 sheet([black,oak,ink,stone][v],42,1,(u,t)=>vault((u-.5)*PI,18*t-9),(u,t)=>[20*u,18*t])
 for(let z of [-8.64,-3,3,8.64]){
   for(let j=0;j<24;j++){
     const a=(j-12)*PI/24,b=(j-11)*PI/24
     rod([oak,black,trim,slate][v],vault(a,z),vault(b,z),v===1?.31:.225)
     const lower=t=>vault(t,z).map((n,i)=>i===1?n-.213:n)
     rod(oak,lower(a),lower(b),.089)
   }
   for(let s of sides){
     const x=s*8.57
     drum(stone,x,2.23,z,.425,4.46)
     for(let h of [.27,.55,3.71,4.12]){
       drum(trim,x,h,z,.56,.228);drum(gold,x,h+.128,z,.509,.044)
     }
   }
 }
 // The windows share a clear leaded pattern across the different bays.
 const leading=paint(768,1024,(g,w,h)=>clearLeads(g,w,h,79,742,9003+v))
 const glass=liveGlass(basic(0xffffff,leading),'suite')
 function windowBay(X,Z,yaw){
   const at=(a,y,b)=>[X+cos(yaw)*a+sin(yaw)*b,y,Z+cos(yaw)*b-sin(yaw)*a]
   const head=x=>3.78+1.67*Math.sqrt(Math.max(0,1-(x/1.62)**2))
   const height=u=>head((u-.5)*3.24)-1.35
   sheet(glass,28,1,(u,t)=>at((u-.5)*3.24,1.35+t*height(u),.048),(u,t)=>[u,t*height(u)/height(.5)])
   for(let a of [-1.62,-.81,0,.81,1.62]){
     rod(trim,at(a,1.27,.117),at(a,head(a),.117),abs(a)>1?.142:.067)
   }
   for(let h of [1.35,2.69,3.76])rod(oak,at(-1.69,h,.127),at(1.69,h,.127),h<2?.165:.072)
   for(let i=0;i<20;i++){
     const a=i*PI/20,b=(i+1)*PI/20
     const atCap=t=>at(1.62*cos(t),3.78+1.67*sin(t),.127)
     rod(trim,atCap(a),atCap(b),.15)
   }
   for(let j of [-1,0,1])ring(gold,...at(.81*j,4.203,.16),.388,.045,0,yaw)
   for(let s of v===3?[]:sides){
     const loose=X*readingSide>0&&Z<.1&&(s>0||Z< -7)
     const spread=1.1+rand()*.68
     sheet(wine,38,21,(u,t)=>{
       const width=loose?1.49+.135*sin(t*4+X)+.31*t:.39+spread*abs(t-.37)
       return at(s*(1.94-u*width),.45+5.27*t+.055*cos(u*11)+.068*sin(13*u+Z)*t,
         .321+.104*sin(u*(loose?44:24.2)+t*2.5)+.18*(1.-t)**4)
     })
     if(!loose)rod(gold,at(s*1.53,2.44,.437),at(s*1.97,2.44,.437),.062)
   }
   if(v===1){
     for(const [r,d,m] of [[2.33,.17,oak],[2.18,.033,gold],[2.085,.063,black]])
       ring(m,...at(0,3.29,.471),r,d,0,yaw)
   }
 }
 for(let s of sides){
   for(let z of [-5.88,0,5.88])windowBay(8.88*s,z,-s*PI/2)
   windowBay(5.23*s,-8.89,0)
 }
 // The old chimney breast is a shallow inglenook with an open grate.
 rect(0,-7.77,5.92,2.52)
 box(slate,0,.12,-7.76,5.768,.246,2.52)
 box(char,0,1.37,-8.521,4.4,2.77,.27)
 box(stone,0,5.07,-8.238,5.24,5.766,1.437)
 for(let s of sides){
   const x=s*2.155
   box(stone,x,1.49,-7.81,1.13,2.86,1.91)
   for(let h of [.44,2.007,2.64]){
     box(trim,x,h,-7.67,1.29,.253,1.98)
     box(gold,x,h+.143,-7.64,1.17,.066,1.976)
   }
   for(let j of [-.32,0,.32])drum(trim,x+j,1.172,-6.819,.127,1.45)
   for(let i=0;i<7;i++){
     const angle=(i+.5)*PI/14
     box(i%3?trim:stone,1.81*s*sin(angle),1.97+.502*cos(angle),-7.41,.47,.52,1.32,0,0,-s*angle*.341)
   }
 }
 for(let [y,w,h,d,m] of [[2.543,5.74,.29,2.2,slate],[2.712,5.99,.073,2.349,gold],[2.889,6.16,.264,2.4,trim],[3.071,6.33,.151,2.5,oak]]){
   box(m,0,y,-7.729,w,h,d)
 }
 for(let i=-7;i<=7;i++)box(gold,.373*i,2.812,-6.515,.102,.153,.054,0,0,.785)
 for(let i=0;i<5;i++)candle(readingSide*(2.613-.34*i),3.147,-6.797+rand()*.27,.49+rand()**2*1.35)
 // Reuse the original four emblems in the castle's stained-glass atlas.
 let top=scene
 while(top.parent)top=top.parent
 const enamel=ctx.heraldry||top.getObjectByName('The Four Founders • Oriel')?.children.find(c=>c.material?.isMeshBasicMaterial&&c.material.map)?.material.map
 const badge=paint(512,512,(g,w,h)=>{
   g.fillStyle=dye;g.fillRect(0,0,w,h)
   if(enamel?.image&&typeof Path2D!=='undefined'){
     g.drawImage(enamel.image,[1,0,2,3][v]*512,326,512,512,0,0,w,h)
   }else{
     g.lineWidth=6;rosette(g,256,256,251,12)
     g.font='bold 167px Georgia, serif';g.textAlign='center';g.fillStyle=lining;g.fillText('GHRS'[v],256,313)
   }
 })
 const sigil=mat(0xffebc5,{map:badge,emissiveMap:badge,emissive:0x705f47,bumpMap:badge,bumpScale:.018})
 const medallion=new T.CircleGeometry(1.091,64)
 item(sigil,medallion,0,4.91,-7.221,1,1,1)
 for(let i of [-1,1]){
   ring(gold,0,4.91,-7.247,1.16+i*.083,.049)
   box(oak,i*1.986,5.25,-7.333,.24,4.15,.49)
   sheet(torn,28,6,(u,t)=>[i*1.81+.91*(u-.5),3.49+3.31*t+.35*abs(u-.5),-7.069+.057*sin(24*u)])
 }
 for(let j=0;j<16;j++){
   const a=tau*j/16
   orb(gold,1.17*cos(a),4.91+1.17*sin(a),-7.19,.082,.082,.081)
 }
 const ember=basic(new T.Color(2.74,.34,.042))
 for(let i=0;i<6;i++){
   const a=-1.17+.44*i
   rod(black,[a-.52,.486,-7.906],[a+.12,.39+.15*(i%2),-7.193],.128)
   orb(ember,a,.392,-7.284,.245,.068,.14)
 }
 for(let i=-7;i<=7;i++)rod(iron,[i*.192,.263,-6.988],[i*.192,.761,-6.93],.036)
 for(let y of [.36,.631])rod(iron,[-1.45,y,-6.969],[1.45,y,-6.969],.051)
 const time={value:0}
 const blaze=new T.ShaderMaterial({
   uniforms:{time},transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`varying vec2 st;
    void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 st;
   uniform float time;
   float dice(vec2 p){return fract(sin(dot(p,vec2(159.27,67.331)))*35754.391);}
   float hearthNoise(vec2 p){
      vec2 a=floor(p),r=fract(p);r=r*r*(3.-2.*r);
      return mix(mix(dice(a),dice(a+vec2(1.,0.)),r.x),mix(dice(a+vec2(0.,1.)),dice(a+vec2(1.)),r.x),r.y);
   }
   void main(){
     float y=st.y,x=st.x*2.-1.;
     vec2 a=vec2(x*6.35,y*3.6-time*2.5);
     a.x+=y*2.*sin(y*5.-time*3.+1.6*x);
     float tongues=hearthNoise(a)+.36*hearthNoise(a*2.41+time*.87)+.172*hearthNoise(a*5.49);
     float fuel=max(0.,1.-pow(abs(x),2.3));
     float q=tongues*.67+.36-.13*abs(x)-1.39*y/max(.01,fuel);
     float warmth=smoothstep(.02,.87,q);
     vec3 c=vec3(2.7,.31,.029)*warmth+vec3(2.9,1.79,.44)*pow(warmth,3.);
     gl_FragColor=vec4(c,smoothstep(.0,.13,q)*smoothstep(.0,.08,y));
   }`
 })
 sheet(blaze,1,1,(u,t)=>[2.92*(u-.5),.32+1.88*t,-7.475])
 sheet(blaze,1,1,(u,t)=>[2.47*(.5-u),.245+1.3*t,-7.18])
 // Paired tall wing chairs at the warm end, Chesterfield settles alongside
 // a matching rug, and little round writing tables set apart from the aisle.
 const falloff=paint(128,128,(g,w,h)=>{
   for(let i=0;i<44;i++){
     g.fillStyle='rgba(0,0,0,.036)';g.beginPath()
     g.ellipse(64,64,64-i,64-i,0,0,tau);g.fill()
   }
 })
 const occlusion=new T.MeshBasicMaterial({map:falloff,transparent:true,depthWrite:false,side:T.DoubleSide})
 function shadow(x,z,w,d,yaw){
   const a=cos(yaw),b=sin(yaw)
   sheet(occlusion,1,1,(u,v)=>[x+w*a*(u-.5)+d*b*(v-.5),.018,z-w*b*(u-.5)+d*a*(v-.5)])
 }
 const book=bindery(paint,mat,box,sheet,gold,rand)
 for(let i=0;i<5;i++)book(-readingSide*(1.766+.07*rand()),3.147+.091*i,-6.937,.609-.03*i,.371,.091,rand()*.68-.34)
 candle(-readingSide*2.56,3.147,-6.865,.68)
 // Relax an upholstered box around the weight of its occupant. Tension
 // gathers across the front piping, and valleys pull toward the buttons.
 function sunk(back=false){
   const g=new T.BoxGeometry(1,1,1,19,back?14:7,back?6:16)
   const P=g.attributes.position,V=new T.Vector3(),B=new T.Vector3()
   const phase=rand()*tau,bias=(rand()-.5)*.29,depth=.17+.14*rand()
   for(let i=0;i<P.count;i++){
     V.fromBufferAttribute(P,i);B.copy(V).clampScalar(-.337,.337)
     V.sub(B).setLength(.163).add(B)
     let {x:X,y:Y,z:Z}=V
     const u=back?Y:Z,v=back?Z:Y
     const hollow=Math.exp(-13*((X-bias)**2+(u+.04)**2))
     const pleats=.052*cos(42*X+phase+u*4)*Math.exp(-34*(u-.367)**2)
     const ridge=sin(36*u-9*X+phase)*.042*Math.exp(-48*(abs(X)-.338)**2)
     const p=v+(.5+v)**2*(.029-depth*hollow+pleats+ridge-.053*X)
     P.setXYZ(i,X+.011*cos(22*u+phase+Y),back?Y:p,back?p:Z)
   }
   g.computeVertexNormals()
   return g
 }
 const scars=paint(512,512,(g,w,h)=>{
   g.drawImage(weave.image,0,0,w,h)
   weatherSurface(g,w,h,rand,'linen')
   for(let i=0;i<9;i++){
     const x=rand()*w,y=rand()*h
     for(let j=0;j<510;j++){
       const a=rand()*tau,r=rand()**.5
       g.fillStyle=j%3?'#fff1c478':'#5a301778'
       g.fillRect(x+cos(a)*r*46,y+sin(a)*r*22,rand()*9+1,1.6)
     }
   }
 })
 const rubbed=mat(new T.Color(velour).lerp(new T.Color(0xb1785a),.26),{map:scars,bumpMap:scars,bumpScale:.012})
 function settee(x,z,w,sign,tall,turn){
   const yaw=turn??(-sign*(tall?.864:1.622)+(rand()-.5)*(tall?.497:.28)),S=sin(yaw),C=cos(yaw)
   const at=(a,y,b)=>[x+a*C+b*S,y,z-a*S+b*C]
   const part=(m,g,a,y,b,W,H,D,rx=0,rz=0)=>item(m,g,...at(a,y,b),W,H,D,rx,yaw,rz)
   const plush=tall?wine:([russet,sage,ink,sage][v]),H=tall?1.277:.875
   const width=abs(w*C)+1.32*abs(S),depth=abs(w*S)+1.32*abs(C)
   rect(x,z,width,depth)
   shadow(x,z,w*1.62,2.23,yaw)
   for(let i of sides)for(let j of sides)drum(oak,...at(i*(w*.5-.18),.184,j*.439),.082,.341)
   part(oak,seat,0,.282,0,w,.186,1.16)
   part(gold,boxGeo,0,.343,.584,w-.103,.029,.023)
   part(plush,seat,0,.657+H*.5,-.465,w-.11,H,.283,-.105)
   const count=tall?1:3
   for(let j=0;j<count;j++){
     const a=(w-.471)*((j+.5)/count-.5)
     part(j%2?plush:rubbed,sunk(),a,.516,.067+rand()*.054,(w-.484)/count,.357,1.013,.014,(rand()-.5)*.051)
     part(wine,sunk(true),a,.919+rand()*.066,-.291,(w-.471)/count,.661,.358,-.094,(rand()-.5)*.106)
   }
   for(let i of sides){
     const a=i*(w*.5-.152)
     part(plush,seat,a,.601,-.013,.327,.67,1.19)
     part(i===sign?rubbed:plush,sunk(),a,.908,-.013,.384,.273,1.25)
     const gap=.12*rand()-.02
     for(let j=0;j<9;j++){
       const t=gap+.026*j
       part(paper,boxGeo,a+i*.172,.957+.014*cos(j*1.76),t,.013,.043,.006,0,i*.34)
     }
     ring(gold,...at(a,.91,.607),.133,.017,0,yaw)
     if(tall)part(plush,pillow,a,1.405,-.356,.309,.842,.561)
     if(!tall||i<0)part(i===1?torn:wine,sunk(true),i*(w*.5-.608),.881+rand()*.11,.084+rand()*.111,.578,.581,.263,-.41,i*(.07+rand()*.45))
   }
   for(let i=0;i<(tall?3:7);i++)for(let j=0;j<(tall?2:1);j++){
     const a=(w-.702)*(i/(tall?2:6)-.5)
     orb(gold,...at(a,1.177+j*.326,j===0?-.163:-.314),.025,.025,.027)
   }
   if(tall&&sign===readingSide&&z<0){
     // Fold a quilt across one arm and over the front edge of the cushion.
     const quilt=(u,t)=>{
       const wave=sin(19*u-5*t)+.41*cos(32*u-4*t)
       const edge=.571+.09*sin(5*u)-.063*u
       const drop=Math.max(0,t-edge),belly=.129*Math.sin(PI*t)
       const a=sign*(.421-u*.913+.076*t-.022*wave)
       const y=.748+.388*Math.max(0,1-u*3.9)**2+.032*wave-.08*cos(3*t)*sin(PI*u)-drop*1.237
       return at(a,Math.max(.056,y),-.014+(Math.min(t/edge,1.))*.684+.133*drop+.019*wave+belly)
     }
     sheet(torn,41,32,quilt)
     for(let i=0;i<36;i++){
       const [x,y,z]=quilt(i/36,1.)
       rod(i%3?paper:wine,[x,y,z],[x+.012,Math.max(.035,y-.064-rand()*.047),z+.018],.005)
     }
     part(ink,sunk(true),-.062,.971,.082,.503,.444,.25,-.37,.42)
   }else if(!tall&&v===0 || tall&&sign===-1&&z<0){
     const drop=(u,t)=>{
       const b=.172+.47*Math.min(1.,t*2.1)-.005*cos(u*24)
       const y=1.082-.017*t-.809*Math.max(0,t-.41)*1.59+.018*cos(16*u+t*3.)
       return at(sign*(w*.5-.338+.317*u-.057*t),y,b+.019*sin(13*u+t*2.))
     }
     sheet(wine,18,22,drop)
     for(let i=1;i<23;i++){
       const [x,y,z]=drop(i/23,1.)
       rod(i%2?paper:wine,[x,y,z],[x+.004,y-.052-rand()*.046,z+.009],.006)
     }
     for(const off of [.855,.907])sheet(paper,16,1,(u,v)=>{
       const [x,y,z]=drop(u,off+.022*v)
       return [x+S*.008,y,z+C*.008]
     })
   }
 }
 function table(x,z,r,reading=false){
   circle(x,z,r)
   shadow(x,z,3.25*r,3.25*r,0)
   for(let [y,R,h,m] of [[.093,.58,.14,black],[.282,.197,.38,oak],[.359,.32,.081,gold],[.534,.23,.41,oak],[.705,1,.144,oak],[.733,1.02,.031,gold]])drum(m,x,y,z,R*r,h)
   const count=reading?5:1+floor(rand()*3),side=reading?readingSide:1
   for(let j=0;j<count;j++)book(x-.21*side+rand()*.041,.784+.07*j,z+.118,.429-.019*j,.277,.07,rand()*.68-.27)
   const mugX=x+.178*side
   drum(glaze,mugX,.877,z+.171,.091,.188)
   drum(char,mugX,.973,z+.171,.077,.008);ring(glaze,mugX+.092*side,.873,z+.171,.064,.013)
   if(!reading){
     if(z<0||x*readingSide<0)candle(x+.133,.784,z-.176,.537+rand()*.521)
     return
   }
   // A low, worn brass oil lamp throws amber light across this reading
   // table. The small dented shade has a stitched hem and a dark top aperture.
   const lx=lampPos.x,lz=lampPos.z
   for(const [y,r,h,m] of [[.818,.143,.074,black],[.872,.119,.044,gold],[.98,.037,.222,iron],[1.178,.057,.191,gold]])drum(m,lx,y,lz,r,h)
   orb(gold,lx,1.06,lz,.114,.133,.114)
   orb(wick,lx,1.376,lz,.086,.153,.086)
   const linen=mat(0xdca967,{map:weave,bumpMap:scars,bumpScale:.007,emissive:0xd3762f,emissiveMap:weave})
   sheet(linen,96,5,(u,t)=>{
     const a=tau*u,r=.334-.166*t+.016*cos(a*32)+.009*sin(3*a+t+v)
     return [lx+r*cos(a),1.347+.331*t+.014*cos(5*a)*(1-t),lz+r*sin(a)]
   })
   for(const [y,r] of [[1.347,.341],[1.38,.324],[1.678,.17]]){
     ring(gold,lx,y,lz,r,.011,PI/2)
   }
   for(let i=0;i<3;i++){
     const a=tau*i/3
     rod(iron,[lx,1.224,lz],[lx+.33*cos(a),1.356,lz+.33*sin(a)],.007)
   }
   for(let j=0;j<7;j++){
     const f=j*.079
     book(x-.2*side+.059*rand(),.022+f,z+.629,.461-rand()*.115,.242,.079,rand()*.811)
   }
   shadow(x-.18*side,z+.629,.907,.619,.19)
 }
 const S=readingSide
 settee(2.78*S,-3.812-.143*v,1.568,S,true,-S*(.437+rand()*.293))
 table(readingX,readingZ,.672,true)
 settee(S*4.618,.694+.28*v,3.491,S,false,-1.763*S)
 settee(-S*4.76,-5.143+.14*v,1.664,-S,true,S*1.254)
 table(-S*2.913,-4.624,.567)
 settee(-S*3.275,-.671+.409*v,3.085,-S,false,S*1.289)
 table(-S*2.29,2.415,.565)
 settee(-S*3.667,3.923+.314*v,1.673,-S,true,S*2.481)
 // A footstool pushed away from the sofa, books still resting on it.
 const stoolX=3.225*S,stoolZ=1.516
 circle(stoolX,stoolZ,.478);shadow(stoolX,stoolZ,1.56,1.28,.34)
 for(const a of sides)for(const b of sides)drum(black,stoolX+.28*a,.147,stoolZ+.219*b,.066,.26)
 item(oak,seat,stoolX,.264,stoolZ,.917,.138,.752,0,.361)
 item(rubbed,sunk(),stoolX,.414,stoolZ,.922,.279,.767,0,.361)
 for(let i=0;i<2;i++)book(stoolX-.119,.544+i*.086,stoolZ+.036,.399,.24,.086,rand()*.57)
 // A cabinetmaker's wall of books with a different gilded bindery stamp on
 // each run of spines. The entrance remains open to the last metre of rug.
 const leather=Array.from({length:10},(_,j)=>{
   const map=paint(96,384,(g,w,h)=>{
     g.fillStyle=[border,'#492e25','#223e3b','#342940','#3b3530','#384130','#522e1b','#37271c','#744331','#1e2132'][j];g.fillRect(0,0,w,h)
     for(let i=0;i<5000;i++){
       g.fillStyle=i%2?'#f2d09e37':'#210d093c';g.fillRect(rand()*w,rand()*h,rand()*3,rand()*3)
     }
     g.lineWidth=3;g.strokeStyle='#bb914d';g.strokeRect(7,9,82,366)
     for(let h of [17,71,166,316,359]){
       g.fillStyle='#210d0c';g.fillRect(0,h-3,96,13)
       g.fillStyle='#d8b87e';g.fillRect(0,h,96,5)
     }
     for(let k=0;k<4;k++)for(let a=0;a<9;a++)g.fillRect(16+a*7,92+k*16,4,3+rand()*10)
     rosette(g,48,235,37,j+4);weatherSurface(g,w,h,rand)
   })
   return mat(0xf6d9b1,{map,bumpMap:map,bumpScale:.003})
 })
 for(let s of sides){
   const x=s*5.13
   rect(x,8.31,5.83,1.25)
   box(black,x,2.339,8.56,5.814,4.68,.831)
   for(let j=0;j<4;j++){
     const x1=x-2.765+j*1.843
     box(oak,x1,2.39,7.99,.192,4.78,.47)
     box(gold,x1,2.39,7.738,.033,4.72,.023)
   }
   for(let k=0;k<=7;k++){
     const y=.504+k*.579
     box(oak,x,y,7.972,5.807,.099,.601)
     box(gold,x,y+.014,7.659,5.801,.026,.024)
     if(k===7)break
     for(let j=0;j<3;j++){
       let u=x-2.654+j*1.843
       for(let i=0;i<20;i++){
         const w=.089+rand()*.102,h=.294+rand()*.16
         const angle=rand()<.18?(rand()-.5)*.78:(rand()-.5)*.065
         const span=w*cos(angle)+h*abs(sin(angle))
         if(u+span>x-1.03+j*1.843)break
         box(leather[floor(rand()*10)],u+span/2,y+.049+(h*cos(angle)+w*abs(sin(angle)))*.5,8.028-rand()*.142,w-.006,h,.31,0,0,angle)
         u+=span
       }
     }
   }
   for(let z of [-5.817,0,5.817]){
     const x=s*8.26
     box(oak,x,.814,z,.55,.186,3.82)
     rect(x,z,.65,3.82)
     for(let j of [-1.22,1.22]){
       if((s===S&&z<0&&j>0)||(s!==S&&z>0&&j<0))candle(x,.907,z+j,1.143)
       for(let a=0;a<4;a++)book(x-(a%2)*.027,.907+a*.078,z+j*.631,.397,.283,.078,-s*1.57+rand()*.58-.31)
     }
   }
 }
 for(let i=-7;i<=7;i++){
   const x=i*.153,h=2.493+Math.sqrt(1.442-x*x)
   box(i%2?black:oak,x,h/2,8.457,.15,h,.18)
 }
 for(let s of sides){
   box(trim,s*1.351,1.32,8.401,.396,2.64,.47)
   for(let y of [.41,1.78,2.384]){
     box(iron,.58*s,y,8.339,1.01,.111,.063)
     orb(gold,s*.94,y,8.274,.037,.037,.037)
   }
   ring(gold,.252*s,1.246,8.273,.098,.022)
   for(let j=0;j<11;j++){
     const a=s*(j+.5)*PI/22
     box(j===0?slate:trim,sin(a)*1.337,2.507+1.337*cos(a),8.401,.19,.471,.496,0,0,-a)
   }
 }
 // Floating lantern crowns and a different botanical or astronomical
 // treatment at each window. Plinths have identical footprints in all rooms.
 for(let s of sides){
   const x=s*6.461,z=-6.84
   circle(x,z,.611)
   drum(trim,x,.722,z,.301,1.444)
   for(let h of [.124,1.28,1.495])drum(gold,x,h,z,.499,.115)
   if(v===2){
     orb(gold,x,2.174,z,.164,.164,.164)
     for(let i=0;i<6;i++)ring(i%2?gold:iron,x,2.174,z,.683-i*.041,.021,i*.41,i*.273)
   }else if(v===0){
     drum(iron,x,1.655,z,.553,.221)
     if(s!==S)for(let i=0;i<5;i++)candle(x+.343*cos(i*tau/5),1.769,z+.343*sin(i*tau/5),.68+1.28*rand())
     else for(let i=0;i<4;i++)book(x,1.769+.092*i,z,.524,.318,.092,.86*rand())
   }else{
     drum(oak,x,1.765,z,.484,.393)
     drum(gold,x,1.984,z,.509,.071)
     for(let j=0;j<18;j++){
       const a=tau*j/18,h=.439+rand()*1.54
       sheet(leaf,3,12,(u,t)=>{
         const r=.238+.677*t*t,side=(u-.5)*.21*sin(t*PI)
         return [x+r*cos(a)+side*sin(a),1.93+h*t-.677*t**5+.19*side,z+r*sin(a)-side*cos(a)]
       })
     }
   }
 }
 for(let z of v===0?[-3.91,2.087]:[]){
   for(let i=0;i<14;i++){
     const a=tau*i/14,x=1.38*cos(a),Z=z+1.38*sin(a)
     if(i%2===0)rod(iron,[x,5.038,Z],[0,7.657,z],.024)
     if((i+v)%4!==2)candle(x,5.076,Z,.41+.68*rand())
     orb(gold,x,4.89,Z,.064,.157,.064)
   }
   ring(gold,0,5.032,z,1.372,.079,PI/2)
   ring(iron,0,5.171,z,1.407,.041,PI/2)
   drum(gold,0,6.76,z,.041,2.17)
   orb(gold,0,5.691,z,.138,.282,.138)
 }
 // Give each house a different skyline above its hearth. All the high
 // fittings stay outside the circulation space, including the long vines.
 if(v===0){
   // Hammer-beam roof, pinned knee braces and faded, sagging wool hangings.
   for(const z of [-7.94,-3,3,7.49]){
     box(oak,0,6.95,z,13.56,.34,.361)
     box(black,0,6.74,z,13.71,.09,.39)
     for(const s of sides){
       box(oak,s*6.76,4.89,z,3.59,.339,.44)
       box(black,s*5.08,5.88,z,.326,2.56,.325)
       for(const y of [4.83,5.24,6.6])box(gold,s*5.08,y,z,.38,.063,.48)
       for(let i=0;i<9;i++){
         const brace=t=>[s*(8.52-3.46*(1-cos(t*1.53))),3.29+1.61*sin(t*1.53),z]
         rod(oak,brace(i/9),brace((i+1)/9),.178)
       }
       rod(oak,[s*5.08,4.8,z],[s*2.45,6.97,z],.197)
       rod(black,[s*4.95,6.87,z],[s*3.75,5.99,z],.079)
       if(z<0){
         const x=s*(z===-3?6.43:3.21)
         const y=z===-3?4.71:6.72
         const span=z===-3?1.37:.91
         sheet(torn,22,15,(u,t)=>[x+span*(u-.5),y-2.32*(1.-t)+.48*abs(u-.5)-.25,
           z+.11+.065*sin(22*u+3*t)+.23*(1-t)**2])
         rod(gold,[x-.83,y-.06,z+.12],[x+.83,y-.06,z+.12],.036)
       }
     }
   }
 }else if(v===1){
   // Planted baskets suspended in staggered groups. Each individual shoot
   // follows a descending helix, with a fan of ridged leaves at every node.
   const olive=mat(0x829356,{map:weave}),fern=mat(0x3b5932,{map:weave})
   for(const s of sides)for(const [X,z] of [[3.68,-5.59],[5.93,-3],[4.44,.22],[6.11,3.12],[4.37,5.53]]){
     const x=s*(X+rand()*.64),y=4.26+rand()*.81
     rod(iron,[x,y+1.1,z],[x,7.73,z],.026)
     for(let j=0;j<3;j++){
       const a=j*tau/3
       rod(gold,[x,y+1.12,z],[x+.47*cos(a),y,z+.47*sin(a)],.016)
     }
     item(oak,new T.CylinderGeometry(.47,.279,.476,13),x,y-.237,z,1,1,1)
     for(const [r,d] of [[.48,0],[.421,.162],[.32,.422]])ring(gold,x,y-d,z,r,.028,PI/2)
     for(let j=0;j<9;j++){
       const a=j*tau/9,x0=cos(a),z0=sin(a),drop=.84+rand()*1.09
       const vine=t=>[x+x0*(.31+.32*sin(t*2.83)+t*.32),y+.16*sin(t*7.)-drop*t**1.41,z+z0*(.34+.39*sin(t*2.38)+t*.22)]
       for(let i=0;i<10;i++){
         const node=vine(i*.1),facing=a+(i%2?1:-1)*(.66+rand()*.89)
         const length=.26+rand()*.22
         rod(fern,node,vine((i+1)*.1),.012)
         sheet([olive,fern,leaf][i%3],2,4,(u,t)=>{
           const r=t*length,l=.21*(u-.5)*sin(t*PI)
           return [node[0]+r*cos(facing)+l*sin(facing),node[1]+.07*sin(5*t)-t*.175-abs(l)*.58,node[2]+r*sin(facing)-l*cos(facing)]
         })
       }
     }
   }
   for(const z of [-3,3]){
     box(black,0,5.978,z,15.6,.362,.441)
     for(const x of [-2.49,0,2.49]){
       const y=4.57+rand()*.81
       drum(iron,x,(6+y)*.5,z,.026,6-y)
       item(gold,new T.CylinderGeometry(.098,.427,.22,20),x,y,z,1,1,1)
       orb(wick,x,y-.211,z,.165,.17,.165)
       ring(gold,x,y-.115,z,.414,.036,PI/2)
     }
   }
 }else if(v===2){
   // A brass orrery hangs inside a painted celestial vault.
   const stars=basic(new T.Color(.91,.9,1.27))
   for(let i=0;i<253;i++){
     const a=(rand()-.5)*2.39,z=rand()*17.6-8.8,r=.005+.023*rand()**4
     const p=vault(a,z)
     orb(stars,p[0]*.995,p[1]-.037,z,r,r,r)
   }
   for(let i=0;i<9;i++){
     const a=(i-4)*.25
     rod(gold,vault(a,-8.78),vault(a,8.78),.041)
   }
   for(const z of [-1.42,5.12]){
     const y=z<0?5.872:6.183
     drum(gold,0,(7.95+y)*.5,z,.051,7.95-y)
     orb(wick,0,y,z,.241,.241,.241)
     for(let j=0;j<7;j++){
       const r=.51+j*.244,angle=1.23+j*.19,turn=.33*j
       ring(j%3?gold:iron,0,y,z,r,j%2?.023:.035,angle,turn)
       const node=new T.Vector3(r*cos(j*9.2),r*sin(j*9.2),0).applyEuler(new T.Euler(angle,turn,0))
       const R=.076+rand()*.131
       orb([gold,glaze,slate,wine][j%4],node.x,y+node.y,z+node.z,R,R,R)
     }
     for(let j=0;j<48;j++){
       const a=tau*j/48
       rod(gold,[1.94*cos(a),y,z+1.94*sin(a)],[2.06*cos(a),y,z+2.06*sin(a)],.015)
       if(j%4===0)orb(stars,2.06*cos(a),y,z+2.06*sin(a),.039,.039,.039)
     }
     ring(gold,0,y,z,2.084,.031,PI/2)
     ring(gold,0,y,z,1.95,.028,PI/2)
   }
 }else{
   // Clustered stone ribs spring diagonally from the tall piers.
   for(const z of [-5.84,0,5.84]){
     for(const s of sides)for(const j of sides){
       const rib=(t,offset)=>[s*(8.49*(1.-cos(t*PI*.49))+offset*t),7.38-3.85*t+.057*sin(t*PI),z+j*2.82*t]
       for(let i=0;i<18;i++)for(const d of [-.175,0,.175])
         rod(d?stone:slate,rib(i/18,d),rib((i+1)/18,d),d?.079:.164)
     }
     drum(iron,0,6.725,z,.051,1.57)
     drum(trim,0,7.302,z,.393,.247)
     orb(basic(new T.Color(.71,1.62,1.41)),0,5.58,z,.189,.451,.189)
     for(let i=0;i<4;i++){
       const rot=i*PI/4
       for(const s of sides){
         const tip=[s*.358*cos(rot),5.558,z+s*.358*sin(rot)]
         rod(iron,[0,6.24,z],tip,.029)
         rod(iron,[0,4.8,z],tip,.03)
       }
     }
   }
 }
 // Project the window colour and the hearth falloff in local space, so
 // every surface keeps its palette when the room changes location.
 const key=new T.Color(light)
 function shade(shader){
   shader.uniforms.hue={value:key}
   shader.uniforms.clockHouse=time
   shader.uniforms.houseIndex={value:v}
   shader.uniforms.readingLamp={value:lampPos}
   shader.vertexShader='varying vec3 housePos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n housePos=position;')
   shader.fragmentShader=`
     varying vec3 housePos;
     uniform vec3 hue,readingLamp;
     uniform float clockHouse,houseIndex;
     float bounceHouse(vec3 L,vec3 N){
       float r=dot(L,L);
       return (.16+.84*max(0.,dot(L,N)*inversesqrt(r+.0001)))/(1.+r);
     }
   `+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 Q=housePos,N=normalize(normal*mat3(viewMatrix));
     float shimmer=.96+.063*sin(clockHouse*6.)+.051*cos(clockHouse*9.9);
     float y=Q.y;
     float hand=sign(readingLamp.x);
     float heat=bounceHouse(vec3(.18*hand+.056*cos(clockHouse*2.1),1.05,-6.77)-Q,N)*17.3*shimmer;
     float mouth=1.-smoothstep(1.5,2.3+.35*max(0.,6.+Q.z),abs(Q.x-.26*hand));
     heat*=mix(.292,1.,mouth)*(1.-smoothstep(2.21,3.67,y));
     float candle=bounceHouse(vec3(0.,4.88,-3.91)-Q,N)+.34*bounceHouse(vec3(0.,4.88,2.087)-Q,N);
     float frost=bounceHouse(vec3(sign(Q.x)*8.54,3.35,5.88*floor(Q.z/5.88+.5))-Q,N)
                 +bounceHouse(vec3(sign(Q.x)*5.23,3.25,-8.36)-Q,N);
     float wear=1.-.3*exp(-abs(y-.122)*2.3)*smoothstep(6.,9.,max(abs(Q.x),abs(Q.z)));
     float soot=.52*exp(-.61*Q.x*Q.x)*smoothstep(6.,8.,-Q.z)*smoothstep(1.8,2.4,y)*(1.-smoothstep(2.46,3.75,y));
     // Project one row of mullions onto the uneven floor, mantel and seats.
     // At grazing angles the source is broad, so the edges soften gradually.
     float reach=8.83+Q.x;
     vec2 pupil=Q.zy+reach*vec2(.387,.361);
     pupil.x=mod(pupil.x+2.94,5.88)-2.94;
     float penumbra=clamp(reach*.042,.026,.65);
     float rim=1.-smoothstep(1.49-penumbra,1.54+penumbra,length(vec2(pupil.x,max(0.,pupil.y-3.71))));
     float bar=abs(mod(pupil.x+.405,.81)-.405);
     float shaft=rim*smoothstep(1.35-penumbra,1.35+penumbra,pupil.y)
       *(.3+.7*smoothstep(.044-penumbra,.088+penumbra,bar))
       *max(0.,dot(N,normalize(vec3(-1.,.361,.387))))*exp(-reach*.1);
     float draught=.38+.61*smoothstep(-5.,4.,-Q.x);
     float shutter=1.-.83*smoothstep(.12,5.,hand*Q.x)*(1.-smoothstep(-1.,3.8,Q.z));
     float recess=smoothstep(4.8,8.6,abs(Q.x))*smoothstep(1.,8.1,abs(Q.z));
     draught*=shutter*(1.-.58*recess);
     vec3 warm=vec3(1.18,.54,.184),ambient=hue*(.047+3.54*frost*draught);
     if(houseIndex>2.5){
       // Rippling light transmitted down from the lake, fading toward the grate.
       vec2 p=vec2(Q.x*.87+Q.y*.31,Q.z+Q.y*.63);
       float t=clockHouse*.63;
       p+=.24*sin(p.yx*2.47+t)+.056*cos(p.yx*5.16-.73*t);
       float a=sin(4.19*p.x-t)+sin(4.7*p.y+.52*t)+.57*cos(dot(p,vec2(3.67,4.)));
       float caustic=.34+.43*sin(2.14*p.x-.81*t)*cos(2.77*p.y+t)+1.36*exp(-13.5*a*a);
       ambient+=vec3(.015,.077,.061)*caustic*smoothstep(-7.,-2.,Q.z)*(.3+.7*abs(N.y));
       warm=vec3(.38,.83,.7);
       heat*=.76;
     }else if(houseIndex>1.5){
       warm=vec3(.4,.57,.86);
     }else if(houseIndex>.5){
       warm=vec3(1.35,.78,.34);
     }
     // The shade confines the reading lamp to its table and throws a much
     // softer, lower side light over the nearby blanket. Mask the underside
     // with the tabletop to keep the floor directly below it in shadow.
     vec3 deltaLamp=readingLamp-Q;
     float down=deltaLamp.y*inversesqrt(.001+dot(deltaLamp,deltaLamp));
     float pool=(.41+.94*smoothstep(.22,.69,down))*(1.-.78*smoothstep(0.,.49,-down));
     float occluder=(1.-smoothstep(.57,.76,length(Q.xz-(readingLamp.xz-vec2(hand*.26,-.164)))))
                     *(1.-smoothstep(.726,.779,y));
     float reading=bounceHouse(deltaLamp,N)*pool*(1.-occluder)*5.43;
     float wick=bounceHouse(vec3(2.046*hand,3.548,-6.558)-Q,N)*shimmer*4.03;
     float taper=bounceHouse(vec3(-2.16*hand,1.04,2.239)-Q,N)*1.47*shimmer;
     vec3 bounce=vec3(1.28,.48,.145)*heat+warm*candle*3.42+ambient+hue*shaft*shutter*1.38
                +vec3(1.28,.514,.162)*(reading+wick+taper);
     // Contact darkening under the large furniture and in the vault spring.
     float edge=1.-.39*smoothstep(6.78,8.97,max(abs(Q.x),abs(Q.z)))*(1.-smoothstep(0.,1.,y));
     float upper=1.-.51*smoothstep(4.15,7.83,y);
     float alcove=1.-.41*smoothstep(3.,8.68,Q.z);
     outgoingLight=wear*edge*upper*alcove*(1.-soot)*(1.-.31*recess)*(.144*outgoingLight+diffuseColor.rgb*bounce);
     #include <opaque_fragment>
   `)
 }
 for(const [m,b] of groups){
   const g=new T.BufferGeometry()
   if(m.isMeshStandardMaterial)m.onBeforeCompile=shade
   for(const [k,a,d] of [['position',b.p,3],['normal',b.n,3],['uv',b.uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,d))
   g.setIndex(b.id);g.computeBoundingSphere()
   scene.add(new T.Mesh(g,m))
 }
 const lantern=new T.PointLight(0xff9f5d,29,11)
 lantern.position.set(.33*S,1.08,-6.37);scene.add(lantern)
 const dustGeo=new T.BufferGeometry(),coords=new T.Float32BufferAttribute(new Float32Array(420),3)
 dustGeo.setAttribute('position',coords)
 const dust=new T.Points(dustGeo,new T.PointsMaterial({color:0xffb053,size:.021,opacity:.81,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 dust.frustumCulled=false;scene.add(dust)
 updates.push(t=>{
   time.value=t
   lantern.intensity=27+3.75*sin(t*8.77)+2.55*sin(t*6.12)
   for(let i=0;i<140;i++){
     const f=(.432*i+(.24+.002*i)*t)%1
     const x=sin(i*11.35)*1.21+sin(i+t*5.)*f*.12
     coords.setXYZ(i,x,.355+f*(1.23+.58*cos(i*6.43)),-7.31+.19*sin(i+t))
   }
   coords.needsUpdate=true
 })
}
