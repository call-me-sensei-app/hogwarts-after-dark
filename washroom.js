import {ageOak,metalwork} from './artisan.js'
import {liveGlass} from './windows.js'
import {clearLeads} from './tracery.js'

// Octagonal lavabo. Each bay uses local coordinates along, up and into
// the room. Glass lies outside the stone reveal, on an apothem of 8.21 m.
export function enclosure(ctx){
 const {THREE:T,scene,materials}=ctx
 const {sin,cos,sqrt,abs,PI}=Math
 const V=(...a)=>new T.Vector3(...a)
 function stone(color,base=materials.stone){
   const m=base.clone()
   m.color.setHex(color);m.side=T.DoubleSide
   return m
 }
 const wall=stone(0xaaa596),vault=stone(0x938c7c),trim=stone(0xc5b9a4,materials.trim)
 const shadow=stone(0x6a6359,materials.trim),lead=stone(0x302d2b,materials.trim)
 const oak=new T.MeshStandardMaterial({color:0x675544}),inset=oak.clone()
 inset.color.set(0x473d35)
 const brass=new T.MeshStandardMaterial({color:0xc8ae77,metalness:.53})
 ageOak(oak,inset);metalwork(brass)
 const canvas=document.createElement('canvas'),w=canvas.width=768,h=canvas.height=2048
 const g=canvas.getContext('2d')
 clearLeads(g,w,h,74,1372,728101)
 g.translate(w*.5,h);g.scale(w/2.84,-h/7.81);g.translate(0,-.88)
 function gem(x,y,r,n){
   g.save();g.translate(x,y)
   function disk(x,y,r,c){
     g.beginPath();g.arc(x,y,r,0,2*PI);g.fillStyle=c;g.fill()
     g.strokeStyle='#131919';g.lineWidth=.014;g.stroke()
   }
   disk(0,0,r,'#7a8794');disk(0,0,r*.91,'#e7d3a1');disk(0,0,r*.82,'#54667b')
   for(let i=0;i<n;i++){
     g.rotate(2*PI/n)
     disk(0,.51*r,r*.255,'#f4efe0')
     disk(0,.51*r,r*.128,i%2?'#8a9e9d':'#c7ad75')
   }
   disk(0,0,.295*r,'#e1c484');disk(0,0,.152*r,'#35475d')
   g.restore()
 }
 for(let k=-1;k<=1;k++){
   const X=k*.947
   for(const s of [-1,1]){
     g.fillStyle='#645942';g.fillRect(X+s*.39-.018,.88,.036,6.29)
     g.fillStyle='#d4b277';g.fillRect(X+s*.39-.007,.88,.014,6.29)
   }
   for(const y of [1.14,2.81,3.21,5,5.42,6.93])gem(X,y,.108,4)
   gem(X,k?7.52:7.8,.215,6)
 }
 gem(0,8.196,.239,8)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const glass=liveGlass(new T.MeshBasicMaterial({map,side:T.DoubleSide,color:new T.Color(1.37,1.27,1.17)}),'suite',{stained:true})
 const reveal=stone(0x736d63)
 wall.vertexColors=true
 const bins=new Map(),instances=new Map(),cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,10)
 let S,C
 const P=(x,y,d)=>V(C*x+S*(8-d),y,S*x-C*(8-d))
 function face(m,path,uv){
   if(!bins.has(m))bins.set(m,{p:[],uv:[],color:[]})
   const b=bins.get(m)
   for(const i of [0,1,2,0,2,3]){
     b.p.push(...P(...path[i]).toArray());b.uv.push(...(uv?uv[i]:path[i].slice(0,2)))
     if(m===wall){
       const [x,y]=path[i]
       const damp=Math.exp(-1.83*y)*(.59+.13*sin(12*x+S*37))
       const corner=Math.max(0,abs(x)-2.5)
       const shade=(1-.59*corner)*(.93+.07*sin(x*2.4+C*7+y))
       b.color.push(shade*(1-damp),shade*(1-.89*damp),shade*(1-.84*damp))
     }
   }
 }
 function add(m,geo,center,q,scale){
   if(!instances.has(m))instances.set(m,new Map())
   const batch=instances.get(m)
   if(!batch.has(geo))batch.set(geo,[])
   batch.get(geo).push(new T.Matrix4().compose(center,q,scale))
 }
 function box(m,x,y,d,b,h,t){
   add(m,cube,P(x,y,d),new T.Quaternion().setFromAxisAngle(V(0,1,0),Math.atan2(-S,C)),V(b,h,t))
 }
 function rod(m,a,b,r){
   const u=P(...a),v=P(...b),D=v.clone().sub(u),len=D.length()
   if(len<.0001)return
   add(m,round,u.lerp(v,.5),new T.Quaternion().setFromUnitVectors(V(0,1,0),D.normalize()),V(r,len+r*.23,r))
 }
 function line(m,f,r,n){
   for(let k=0;k<n;k++)rod(m,f(k/n),f((k+1)/n),r)
 }
 const point=u=>sqrt(Math.max(0,1-abs(u)**1.37)),half=8*Math.tan(PI/8)
 function ashlar(a,b,lo,hi){
   const cols=Math.ceil((b-a)*2),rows=Math.ceil(hi-lo)
   for(let j=0;j<cols;j++)for(let k=0;k<rows;k++){
     const A=a+(b-a)*j/cols,B=A+(b-a)/cols,L=lo+(hi-lo)*k/rows,H=L+(hi-lo)/rows
     face(wall,[[A,L,0],[B,L,0],[B,H,0],[A,H,0]])
   }
 }
 function arch(m,x,w,y,dy,d,r,n=16){
   line(m,t=>[x-w*cos(PI*t),y+dy*point(cos(PI*t)),d],r,n)
 }
 function lights(){
   ashlar(-half,half,0,.88)
   ashlar(-half,-1.42,.88,7.1);ashlar(1.42,half,.88,7.1)
   for(const s of [-1,1]){
     const arris=s*1.42
     face(reveal,[[arris,.88,0],[arris,.88,-.21],[arris,7.1,-.21],[arris,7.1,0]],[[0,.88],[.21,.88],[.21,7.1],[0,7.1]])
     for(const [dx,d,r,m] of [[0,-.136,.072,lead],[.077,.008,.115,trim],[.218,.008,.061,shadow],[.311,.024,.083,trim]]){
       const x=s*(1.42+dx)
       rod(m,[x,.85,d],[x,7.1,d],r)
       if(s>0)arch(m,0,x,7.1,1.59+dx,d,r,32)
     }
     for(const [x,d,r] of [[.474,-.132,.063],[.474,-.061,.024],[1.96,.071,.104]]){
       rod(trim,[s*x,.82,d],[s*x,7.1,d],r)
     }
   }
   for(const [y,t,b] of [[.45,.16,.14],[.685,.096,.244],[.798,.177,.417],[3,.107,.155],[5.2,.125,.15]]){
     box(trim,0,y,y<1?.087:-.114,y<1?4.29:2.84,t,b)
     box(shadow,0,y-t*.58,y<1?.092:-.109,y<1?4.28:2.84,.034,b+.013)
   }
   for(let i=-1;i<=1;i++){
     const x=i*.947,spring=i?6.91:7.19
     arch(trim,x,.474,spring,.61,-.122,.059)
     for(const s of [-1,1]){
       arch(trim,x+s*.25,spring>7?.198:.186,spring-.04,.218,-.125,.039,10)
       rod(lead,[x+s*.417,.88,-.186],[x+s*.417,spring,-.186],.017)
     }
     for(let y=1.51;y<7;y+=.713)rod(lead,[x-.47,y,-.176],[x+.47,y,-.176],.014)
   }
   for(const s of [-1,1])for(const [x,y,r] of [[.47,7.917,.271],[.916,7.54,.207],[0,8.18,.268]]){
     if(x===0&&s<0)continue
     line(trim,t=>[s*x+r*cos(2*PI*t),y+r*sin(2*PI*t),-.121],.043,20)
   }
 }
 function panels(x,d,b,H,base){
   box(inset,x,base+H/2,d,b,H,.087)
   for(const s of [-1,1]){
     box(oak,x+s*(b/2-.07),base+H/2,d+.051,.14,H,.056)
     for(const y of [.24,H-.21])box(brass,x+s*(b/2-.111),base+y,d+.084,.042,.044,.029)
   }
   for(const y of [.075,H*.335,H-.075])box(oak,x,base+y,d+.051,b-.26,.15,.051)
   for(const [y,h] of [[.184,H*.335-.29],[H*.335+.113,H*.665-.298]]){
     for(const s of [-1,1])rod(oak,[x+s*(b*.5-.165),base+y,d+.053],[x+s*(b*.5-.165),base+y+h,d+.053],.024)
     for(const yy of [y,y+h])box(oak,x,base+yy,d+.05,b-.326,.04,.042)
   }
   box(brass,x+b*.31,1.1,d+.097,.045,.14,.04)
   rod(brass,[x+b*.31,1.1,d+.105],[x+b*.31,1.1,d+.172],.039)
 }
 function stalls(){
   for(let k=-2;k<=2;k++){
     const x=k*1.156
     box(inset,x,1.183,.888,.094,2.08,1.73)
     box(oak,x,1.22,1.74,.126,2.44,.175)
     for(const y of [.111,.21,2.13,2.318,2.376])
       box(y===2.318?brass:oak,x,y,1.74,.172,.061,.234)
     rod(oak,[x,2.39,1.74],[x,2.47,1.74],.084)
     const post=P(x,0,1.74)
     ctx.circle(post.x,post.z,.11)
     if(abs(k)===2)for(let i=1;i<7;i++){
       const side=P(x,0,1.74-i*.25)
       ctx.circle(side.x,side.z,.11)
     }
     if(k===2)continue
     panels(x+.578,1.714,1.011,1.967,.168)
     for(let i=1;i<5;i++){
       const p=P(x+i*.23,0,1.73)
       ctx.circle(p.x,p.z,.114)
     }
   }
   box(oak,0,2.24,1.73,4.68,.145,.178)
   box(oak,0,2.319,1.73,4.7,.039,.21)
 }
 for(let bay=-2;bay<=5;bay++){
   S=sin(PI*bay/4);C=cos(PI*bay/4)
   const open=bay<=2
   if(open)lights()
   else{
     ashlar(-half,half,0,7.1)
     if(bay===4){
       for(const s of [-1,1]){
         panels(s*.5,.041,.99,2.874,.018)
         rod(trim,[s*1.103,0,.06],[s*1.103,2.83,.06],.125)
       }
       arch(trim,0,1.103,2.83,1.13,.06,.125)
       box(trim,0,2.955,.047,2.222,.157,.211)
     }else stalls()
   }
   const shell=(u,t)=>[half*u*(1-t),7.1+(4.75*sin(t*PI/2))+3.15*point(u)*(1-t)**2,8*t]
   for(let j=0;j<32;j++){
     const u=k=>-cos(PI*(j+k)/32),top=k=>7.1+1.59*point(u(k)),x=k=>1.42*u(k)
     if(open){
       const pane=[[x(0),.88,-.21],[x(1),.88,-.21],[x(1),top(1),-.21],[x(0),top(0),-.21]]
       face(glass,pane,pane.map(([X,Y])=>[.5+X/2.84,(Y-.88)/7.81]))
       face(reveal,[[x(0),top(0),0],[x(1),top(1),0],pane[2],pane[3]],[[x(0),0],[x(1),0],[x(1),.21],[x(0),.21]])
     }
     const a=k=>[open?x(k):half*u(k),open?top(k):7.1,0]
     face(wall,[a(0),a(1),shell(u(1),0),shell(u(0),0)])
     for(let n=0;n<12;n++){
       const pts=[[0,n],[1,n],[1,n+1],[0,n+1]]
       face(vault,pts.map(([k,y])=>shell(u(k),y/12)),pts.map(([k,y])=>[half*u(k),9*y/12]))
     }
   }
   for(const [w,d,r,m] of [[half,.062,.146,shadow],[half-.087,.123,.099,trim],[half-.236,.127,.046,trim]])
      arch(m,0,w,7.1,3.15+w-half,d,r,34)
   for(const u of [-1,0]){
     line(trim,t=>{const p=shell(u,t);p[1]-=.072;return p},u?.154:.072,21)
   }
   for(const x of [-half,-half+.231,half-.231]){
     const r=x===-half?.222:.108,d=x===-half?.28:.102
     rod(trim,[x,.078,d],[x,7.14,d],r)
     for(const [y,h,b] of [[.127,.232,1.52],[.32,.122,1.31],[.418,.055,1.38],[6.803,.074,1.22],[6.972,.178,1.37],[7.126,.116,1.61]]){
       rod(y===.32?shadow:trim,[x,y-h/2,d],[x,y+h/2,d],r*b)
     }
   }
   box(trim,0,.124,.056,half*2,.23,.132)
   box(shadow,0,.269,.045,half*2,.057,.152)
 }
 for(const [y,r,m] of [[11.69,.52,trim],[11.554,.336,shadow],[11.473,.232,trim],[11.398,.116,brass]])
   rod(m,[0,y-.071,8],[0,y+.07,8],r)
 for(const [m,b] of bins){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3))
   geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2))
   if(b.color.length)geo.setAttribute('color',new T.Float32BufferAttribute(b.color,3))
   geo.computeVertexNormals()
   const mesh=new T.Mesh(geo,m)
   mesh.castShadow=mesh.receiveShadow=m!==glass;scene.add(mesh)
 }
 for(const [m,group] of instances)for(const [geo,b] of group){
   const mesh=new T.InstancedMesh(geo,m,b.length)
   b.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix))
   mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
 }
}
