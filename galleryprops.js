import {weatherSurface,bindery,patinate} from './dorms.js'
// Narrow furnishings for the eight bays on each side of the upper galleries.
// All models are drawn facing local +Z, then baked into the gallery frame.
import {ageOak,metalwork} from './artisan.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
export function build({THREE:T,scene,variant=0,rect,lit=m=>m}){
 const {cos,sin,PI}=Math,tau=PI*2,sides=[-1,1],dungeon=variant===1,stars=variant===2
 let seed=84217364+variant
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function canvas(w,h,draw){
   const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   return map
 }
 const key=['#744332','#27473e','#21376b'][variant],thread=dungeon?'#80ab92':'#ecc685'
 const silk=canvas(512,1024,(g,w,h)=>{
   g.fillStyle=key;g.fillRect(0,0,w,h)
   function rose(x,y,r,n){
     g.beginPath()
     for(let i=0;i<n*2;i++){
       const a=i*PI/n,d=r*(i%2?.48:1)
       g.lineTo(x+sin(a)*d,y+cos(a)*d)
     }
     g.closePath();g.stroke()
   }
   g.strokeStyle='#f7d29545';g.lineWidth=2
   for(let j=0;j<=h;j+=42)for(let i=0;i<=w;i+=42)rose(i,j,19,4)
   for(let a of [11,21,44,68,77]){
     g.strokeStyle=a===44?'#131424':thread;g.lineWidth=a===44?32:5;g.strokeRect(a,a,w-2*a,h-2*a)
   }
   g.lineWidth=3
   for(let j=0;j<22;j++)for(let x of [44,w-44])rose(x,72+j*42,13,5)
   for(let j=0;j<3;j++){
     const y=220+j*292
     for(let r of [71,121,127]){
       g.beginPath();g.arc(256,y,r,0,tau);g.stroke()
     }
     g.lineWidth=5;rose(256,y,138,6+j+variant);rose(256,y,97,8);g.lineWidth=3
     for(let i=0;i<18;i++)rose(256+108*cos(i*tau/18),y+108*sin(i*tau/18),8,4)
   }
   for(let i=0;i<45000;i++){g.fillStyle=i%2?'#fff2cb38':'#07040b5a';g.fillRect(rnd()*w,rnd()*h,rnd()*5,2)}
   weatherSurface(g,w,h,rnd,'linen')
 })
 const wicker=canvas(512,768,(g,w,h)=>{
   g.fillStyle='#1c1713';g.fillRect(0,0,w,h)
   for(let j=0;j<=48;j++)for(let i=0;i<=32;i++){
     const x=i*16,y=j*16
     const tone=rnd()>.6?'#ae8656':'#936c42'
     const horizontal=(i+j)%2===0
     g.fillStyle=tone;g.fillRect(x-(horizontal?7:0),y-(horizontal?0:7),horizontal?28:14,horizontal?14:28)
     g.fillStyle='#efd59e88';g.fillRect(x,y,horizontal?15:2,horizontal?2:14)
     g.fillStyle='#39231388';g.fillRect(x+(horizontal?0:11),y+(horizontal?11:0),horizontal?15:3,horizontal?3:14)
   }
   for(let i=0;i<12000;i++){g.fillStyle='#1a110637';g.fillRect(rnd()*w,rnd()*h,2,rnd()*9)}
   weatherSurface(g,w,h,rnd,'linen')
 })
 const falloff=canvas(128,128,(g,w,h)=>{
   for(let i=0;i<31;i++){g.fillStyle='rgba(0,0,0,.066)';g.fillRect(i,i,w-2*i,h-2*i)}
 })
 const surface=(color,opt={})=>lit(new T.MeshStandardMaterial({color,roughness:.69,side:T.DoubleSide,...opt}))
 const oak=surface(dungeon?0x71644e:0x936d4e),dark=surface(0x463b35)
 const brass=surface(dungeon?0x978062:0xd4a259,{metalness:.49}),iron=surface(0x424447,{metalness:.57})
 ageOak(oak,dark);metalwork(brass,iron);patinate(canvas,rnd,brass,iron)
 const rug=surface(0xffffff,{map:silk,bumpMap:silk,bumpScale:.005})
 const woven=surface(0xc0ad87,{map:wicker,bumpMap:wicker,bumpScale:.022})
 const parchment=surface(0xe3c488,{bumpMap:silk,bumpScale:.001})
 const binding=surface(new T.Color(key),{bumpMap:wicker,bumpScale:.0024}),jar=surface(dungeon?0x44705f:0x526d7e,{roughness:.24,metalness:.26})
 const leaves=surface(dungeon?0x787347:0x4e6738)
 const shadow=new T.MeshBasicMaterial({map:falloff,depthWrite:false,transparent:true,side:T.DoubleSide})
 const heart=new T.MeshBasicMaterial({color:new T.Color(...[ [2.35,.99,.18],[.35,2.7,1.82],[1.08,1.72,4.3] ][variant])})
 const sets=new Map(),P=new T.Vector3(),N=new T.Vector3(),A=new T.Object3D()
 const cube=new T.BoxGeometry(),pill=new RoundedBoxGeometry(1,1,1,2,.128),ball=new T.SphereGeometry(1,12,8),cyl=new T.CylinderGeometry(1,1,1,10)
 let xSide,Z
 function item(m,g,x,y,z,w,h,d,rx=0,ry=0,rz=0,q){
   let b=sets.get(m)
   if(!b){b={pos:[],n:[],uv:[],idx:[]};sets.set(m,b)}
   const a=g.attributes,start=b.pos.length/3
   A.position.set(x,y,z);A.scale.set(w,h,d);A.rotation.set(rx,ry,rz)
   if(q)A.quaternion.copy(q)
   A.updateMatrix()
   for(let i=0;i<a.position.count;i++){
     P.fromBufferAttribute(a.position,i).applyMatrix4(A.matrix)
     b.pos.push(xSide*(3.51-P.z),P.y,Z+xSide*P.x)
     N.fromBufferAttribute(a.normal,i)
     const u=a.uv.getX(i),v=a.uv.getY(i),L=N.x?d:w,H=N.y?d:h
     if(m===oak||m===dark)b.uv.push(...(L>H?[z+L*u*2.1,y+v*H*2.2]:[x+H*v*2.1,u*L*2.2]))
     else b.uv.push(u,v)
     N.divide(A.scale).normalize().applyQuaternion(A.quaternion);b.n.push(-xSide*N.z,N.y,xSide*N.x)
   }
   if(g.index)for(const i of g.index.array)b.idx.push(start+i)
   else for(let i=0;i<a.position.count;i++)b.idx.push(start+i)
 }
 const box=(m,...a)=>item(m,cube,...a),orb=(m,...a)=>item(m,ball,...a)
 const drum=(m,x,y,z,r,h)=>item(m,cyl,x,y,z,r,h,r)
 const ring=(m,x,y,z,r,t,...a)=>item(m,new T.TorusGeometry(r,t,5,22),x,y,z,1,1,1,...a)
 const U=new T.Vector3(0,1,0),D=new T.Vector3(),Q=new T.Quaternion()
 function rod(m,a,b,r){
   D.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const l=D.length()
   Q.setFromUnitVectors(U,D.normalize())
   item(m,cyl,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,r,l,r,0,0,0,Q)
 }
 function sheet(m,r,c,pt){
   const g=new T.PlaneGeometry(1,1,r,c),a=g.attributes
   for(let i=0;i<a.position.count;i++)a.position.setXYZ(i,...pt(a.uv.getX(i),a.uv.getY(i)))
   g.computeVertexNormals();item(m,g,0,0,0,1,1,1)
 }
 function place(s,z,w,d){
   xSide=s;Z=z;rect(s*3.51,z,d,w)
   sheet(shadow,1,1,(u,v)=>[(u-.5)*(w+.11),.011,(v-.5)*.639])
 }
 function legs(w,r){
   for(const a of sides)for(const b of sides){
     const x=w*a,z=r*b
     drum(dark,x,.234,z,.047,.41)
     for(let h of [.046,.177,.347]){
       drum(brass,x,h,z,.06,.023)
       orb(oak,x,h+.042,z,.062,.043,.062)
     }
   }
 }
 const oldBook=bindery(canvas,surface,box,sheet,brass,rnd)
 function books(x,y){
   for(let i=0;i<3;i++)
      oldBook(x+.038*(rnd()-.5),y+i*.076,.033*(rnd()-.5),.424-.026*i,.25,.076,rnd()*.54-.27)
 }
 function bench(s,z,folded=false){
   place(s,z,1.61,.605);legs(.631,.196)
   box(oak,0,.42,0,1.566,.15,.539)
   box(dark,0,.479,0,1.588,.052,.555)
   const seat=new T.BoxGeometry(1,1,1,29,6,11)
   const P=seat.attributes.position,dx=(rnd()-.5)*.3
   for(let i=0;i<P.count;i++){
     const a=P.getX(i),b=P.getY(i),d=P.getZ(i)
     const drop=.27*Math.exp(-12*((a-dx)**2+d*d))
     const fold=.06*cos(58*a+3*d)*Math.exp(-46*(d-.41)**2)
     P.setXYZ(i,a,b+(.5+b)*(.028-drop+fold-.11*(a*a+d*d)),d+.01*cos(42*a+b))
   }
   seat.computeVertexNormals()
   item(binding,seat,0,.565,.01,1.463,.156,.506)
   for(let i=-7;i<=7;i++)orb(brass,i*.104,.417,.278,.018,.018,.012)
   for(let a of sides){
     drum(dark,a*.71,.88,-.217,.056,.99)
     orb(brass,a*.71,1.416,-.217,.071,.086,.071)
     drum(brass,a*.71,1.286,-.217,.077,.044)
     for(let t of [-1,1])rod(oak,[a*.71,.49,t*.19],[a*.71,.815,t*.19],.039)
     rod(oak,[a*.71,.811,-.253],[a*.71,.811,.209],.063)
     orb(brass,a*.71,.81,.225,.058,.058,.058)
   }
   for(let h of [.673,1.191])box(oak,0,h,-.207,1.424,.082,.117)
   box(woven,0,.94,-.208,1.391,.472,.063)
   for(let j=-2;j<=2;j++)box(dark,.207*j,.949,-.156,.034,.488,.052)
   if(folded){
     sheet(rug,24,20,(u,v)=>[-.27+.425*(u-.5),.65-.421*Math.max(0,(v-.54)/.46)+.009*sin(18*u),-.094+.361*Math.min(1,v/.54)+.015*sin(19*u)])
     for(let i=0;i<12;i++)rod(brass,[-.47+i*.035,.242,.278],[-.476+i*.035,.173+.021*sin(i*3.8),.284],.008)
     books(.318,.642)
   }else item(rug,pill,.321,.812,-.023,.457,.418,.137,-.223,.079,.175)
 }
 function cabinet(s,z){
   place(s,z,1.147,.524);legs(.453,.178)
   box(dark,0,.993,-.022,1.045,1.264,.354)
   box(oak,0,.391,0,1.146,.097,.526)
   for(let j=0;j<2;j++){
     const y=.568+j*.224
     box(oak,0,y,.173,.922,.183,.07)
     box(dark,0,y,.207,.821,.123,.035)
     for(let a of sides){
       ring(brass,.291*a,y-.018,.248,.043,.009)
       orb(brass,.291*a,y+.024,.243,.015,.015,.018)
     }
   }
   for(let a of sides){
     const x=.506*a
     box(oak,x,1.091,0,.079,1.26,.462)
     box(brass,x,1.094,.236,.017,1.224,.018)
     box(woven,.226*a,1.302,.162,.416,.714,.063)
     for(let y of [1.01,1.569]){
       box(iron,.437*a,y,.192,.166,.036,.021)
       orb(brass,.37*a,y,.21,.014,.014,.01)
     }
     orb(brass,.063*a,1.279,.224,.033,.034,.037)
   }
   for(let h of [.916,1.671])box(oak,0,h,.016,1.13,.078,.489)
   sheet(woven,22,1,(u,v)=>[(u-.5)*1.074,1.689+.51*v*Math.sqrt(1-(u*2-1)**2),.146])
   for(let i=0;i<18;i++){
     const p=(j,r)=>[r*cos(j*PI/18),1.677+r*sin(j*PI/18),.175]
     rod(oak,p(i,.535),p(i+1,.535),.05)
     rod(brass,p(i,.483),p(i+1,.483),.011)
     if(i%2===1)rod(dark,[0,1.695,.165],p(i,.461),.018)
   }
   ring(brass,0,1.763,.212,.126,.019)
   orb(brass,0,2.231,.164,.061,.08,.062)
 }
 function curios(s,z,type){
   place(s,z,1.16,.558);legs(.446,.172)
   box(dark,0,.387,0,1.084,.069,.456)
   for(let a of sides){
     box(oak,.464*a,.701,0,.083,.594,.401)
     box(brass,.461*a,.73,.209,.035,.574,.016)
   }
   books(.093,.419)
   box(dark,0,.957,0,1.09,.163,.442)
   box(brass,0,1.01,0,1.139,.031,.492)
   box(oak,0,1.071,0,1.154,.102,.53)
   if(type===0){
     drum(brass,-.105,1.245,0,.178,.242)
     drum(dark,-.105,1.301,0,.195,.071)
     orb(heart,-.105,1.606,0,.077,.077,.077)
     for(let j=0;j<5;j++){
       const a=j*.723
       ring(j%2?brass:iron,-.105,1.606,0,.287-j*.016,.012,a,.406*sin(j),j*.46)
     }
     for(let i=0;i<9;i++){
       const a=i*tau/9
       orb(brass,-.105+.282*cos(a),1.606+.282*sin(a),.017,.022,.022,.022)
     }
     for(let i=0;i<3;i++)rod(parchment,[.229,1.159+i*.062,-.13],[.477,1.159+i*.062,.086],.037)
   }else if(type===1){
     for(let j=-1;j<=1;j++){
       const x=.34*j,h=1.314+(.161-.103*j*j),r=.145-.032*j*j
       orb(j===0?jar:binding,x,1.221+r*.442,0,r,.123+r*.298,r)
       drum(j===0?jar:binding,x,h,0,r*.459,.234)
       drum(brass,x,h+.094,0,r*.633,.042)
       drum(oak,x,h+.132,0,r*.361,.044)
       orb(j===0?heart:brass,x,h+.168,0,r*.327,r*.336,r*.327)
       ring(brass,x,1.283,0,r,.011,PI/2)
     }
   }else{
     drum(jar,0,1.297,0,.178,.35)
     for(let h of [1.168,1.438])drum(brass,0,h,0,.192,.033)
     for(let j=0;j<23;j++){
       const a=tau*j/23,h=.271+rnd()*.478
       sheet(leaves,3,9,(u,v)=>{
         const k=.037+.188*v*v,w=.121*(u-.5)*sin(v*PI)
         return [1.91*k*cos(a)+w*sin(a),1.449+v*h-.232*v**4-.086*w,k*sin(a)-w*cos(a)]
       })
     }
   }
 }
 function bundles(s,z){
   place(s,z,1.25,.534)
   const x=-.277
   drum(oak,x,.295,0,.207,.57)
   for(let h of [.088,.438,.546])drum(brass,x,h,0,.218,.034)
   for(let i=0;i<4;i++){
     const u=x+(i%2-.5)*.131,w=(Math.floor(i/2)-.5)*.143
     const h=.76+i*.153
     const t=v=>[u+(i%2-.5)*.187*v,.396+h*v,w-.089*v]
     rod(i%2?rug:parchment,t(0),t(1),.073)
     for(let a of [.435,.85])rod(brass,t(a),t(a+.025),.079)
     rod(dark,t(.999),t(1.02),.026)
   }
   for(let i=0;i<2;i++){
     const u=.256+.033*i,y=.169+i*.334
     item(i?binding:dark,pill,u,y,0,.564,.326,.465)
     for(let a of sides){
       box(oak,u+.181*a,y,0,.047,.326,.472)
       box(brass,u+.181*a,y+.054,.24,.063,.071,.019)
     }
     box(brass,u,y-.012,.234,.143,.058,.028)
   }
   books(.27,.666)
 }
 // Leave every opposite niche empty or use a lower silhouette there.
 const west=stars?0:dungeon?1:2
 bench(-1,14.53,true)
 curios(1,9.427,west)
 cabinet(-1,6.829)
 bundles(1,1.489)
 bench(-1,-1.461)
 curios(-1,-6.564,(west+1)%3)
 cabinet(1,-9.177)
 if(!dungeon)bench(1,-14.52,true)
 if(dungeon)bundles(-1,-14.51)
 for(const [material,b] of sets){
   const geo=new T.BufferGeometry()
   for(const [k,a,n] of [['position',b.pos,3],['normal',b.n,3],['uv',b.uv,2]])geo.setAttribute(k,new T.Float32BufferAttribute(a,n))
   geo.setIndex(b.idx);geo.computeBoundingSphere()
   const mesh=new T.Mesh(geo,material)
   mesh.receiveShadow=mesh.castShadow=material!==heart&&material!==shadow
   mesh.name='Arcade furniture'
   scene.add(mesh)
 }
}
