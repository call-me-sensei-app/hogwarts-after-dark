// The old coach road from Hogsmeade. Work in metres in the same coordinates as
// the viaduct. The walking surface is sampled from the actual terrace courses.
import {ageOak,metalwork} from './artisan.js'
const {sin,cos,PI,min,max,abs,floor,hypot}=Math, tau=2*PI
const clamp=v=>min(1,max(0,v))
const hillside=z=>40-9*clamp((z-225)/75)
const centre=z=>{
 const t=clamp((z-194)/113)
 return 22+2.18*sin(2*tau*t)*sin(PI*t)
}
const verge=z=>2.64+1.26*clamp((207-z)/13)+.57*clamp((z-296)/11)+.08*sin(z*.53)
export function build({THREE:T,scene,updates,circle,floors,materials}){
 let seed=581906
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const pairs=[-1,1],pick=a=>a[floor(rand()*a.length)]
 const make=(w,h,draw,repeat=false)=>{
   const c=document.createElement('canvas');c.width=w;c.height=h
   draw(c.getContext('2d'),w,h)
   const a=new T.CanvasTexture(c);a.colorSpace=T.SRGBColorSpace;a.anisotropy=8
   if(repeat)a.wrapS=a.wrapT=T.RepeatWrapping
   return a
 }
 // Crushed granite, cleft planes, iron veins, and intermittent colonies of
 // yellow lichen. Octaves wrap, keeping the stone seamless at grazing angles.
 const fissures=make(512,512,(g,w,h)=>{
   const pixels=g.createImageData(w,h),a=pixels.data,N=new Float32Array(w*h)
   for(let m=4;m<=w;m*=2){
     const grid=Float32Array.from({length:m*m},()=>rand()-.5),mask=m-1
     for(let j=0;j<h;j++)for(let i=0;i<w;i++){
       const u=i*m/w,v=j*m/h,x=floor(u),y=floor(v),a=u-x,b=v-y
       const A=y*m,B=((y+1)&mask)*m,X=(x+1)&mask
       N[j*w+i]+=((1-b)*((1-a)*grid[A+x]+a*grid[A+X])+b*((1-a)*grid[B+x]+a*grid[B+X]))*(m===w?63:27)
     }
   }
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const k=j*w+i,v=N[k],line=sin((i+3*j)*tau/w+v*.012)
     const r=174+v+.34*abs(v)+34*Math.exp(-abs(line)*58)-17*sin(line*7+v*.04)
     a[k*4]=r+max(0,v*.13);a[k*4+1]=r+2;a[k*4+2]=r-1-max(0,v*.46);a[k*4+3]=255
   }
   g.putImageData(pixels,0,0)
   for(let i=0;i<930;i++){
     const x=rand()*w,y=rand()*h
     g.fillStyle=i%3?'#aaa2625b':'#53584b3f'
     for(let j=0;j<10;j++)g.fillRect(x+rand()*9,y+rand()*8,1+rand()*2,1+rand()*2)
   }
 },true)
 const standard=props=>new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,...props})
 const stone=standard({map:fissures,bumpMap:fissures,bumpScale:.036,roughness:.72,roughnessMap:fissures})
 const wood=standard({}),bronze=standard({metalness:.41})
 ageOak(wood);metalwork(bronze)
 const reeds=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const flame=new T.MeshBasicMaterial({color:new T.Color(4.8,1.76,.31),side:T.DoubleSide})
 const batches=new Map(),c=new T.Color(),white=0xffffff
 function vertex(batch,p,uv,col,k){
   c.setHex(col)
   batch.p.push(...p);batch.uv.push(...uv);batch.color.push(c.r*k,c.g*k,c.b*k)
 }
 function face(m,a,b,d,e,col,uv,shade){
   let batch=batches.get(m)
   if(!batch){batch={p:[],uv:[],color:[],idx:[]};batches.set(m,batch)}
   const off=batch.p.length/3
   const vs=e?[a,b,d,e]:[a,b,d]
   for(let j=0;j<vs.length;j++){
     const [x,y,z]=vs[j]
     vertex(batch,vs[j],uv?.[j]||[(x+z*.28+y*.23)*.39,(z-y+x*.1)*.39],col,shade?.[j]??1)
   }
   batch.idx.push(off,off+1,off+2)
   if(e)batch.idx.push(off,off+2,off+3)
 }
 function band(m,A,B,col,r=1,s=1){
   for(let i=0,j=A.length-1;i<A.length;j=i++)face(m,A[j],A[i],B[i],B[j],col,null,[r,r,s,s])
 }
 function shaft(m,x,y,z,r,R,h,col,n=8){
   const circle=(y,r)=>Array.from({length:n},(_,i)=>[x+r*sin(i*tau/n),y,z+r*cos(i*tau/n)])
   const a=circle(y,r),b=circle(y+h,R)
   band(m,a,b,col,.82,1)
   for(let j=2;j<n;j++)face(m,b[0],b[j-1],b[j],null,col)
 }
 function plank(m,x,y,z,w,h,d,col){
   const loop=v=>[[-1,1],[1,1],[1,-1],[-1,-1]].map(([a,b])=>[x+a*w*.5,v,z+b*d*.5])
   const A=loop(y-h*.5),B=loop(y+h*.5)
   band(m,A,B,col,.77,1);face(m,...B,col)
 }
 const amber=0xc79145,iron=0x4b4540,oak=0x625140
 const paving=[0xc5bdae,0xd2c9b8,0xaaa8a0,0xaea896,0xb4b0a4,0xd8d2c5]
 // The small fan around the centre of a slab lets the middle dip under wear.
 // Rims have an asymmetric upper bevel and a dark mortar line beneath.
 function slab(z,Z,y,u,v,dy,col,curb=false){
   const wear=rand()*.015,tilt=rand()*.019-.0095
   const cut=Array.from({length:8},()=>rand()*.054+.011)
   function row(o,h){
     const l=u+o,r=v-o,n=z+o,s=Z-o
     return [[l+cut[0],s],[r-cut[1],s],[r,s-cut[2]],[r,n+cut[3]],
             [r-cut[4],n],[l+cut[5],n],[l,n+cut[6]],[l,s-cut[7]]]
       .map(([a,b])=>[centre(b)+a,h+(a-u)*tilt,b])
   }
   const low=row(.003,y-dy),rim=row(.006,y-.029),top=row(.028,y)
   band(stone,low,rim,col,.22,.72)
   band(stone,rim,top,col,.76,1)
   const mid=[centre((z+Z)*.5)+(u+v)*.5,y-wear,(z+Z)*.5]
   for(let i=0;i<8;i++)face(stone,top[i],top[(i+1)%8],mid,null,col,null,[.88,.93,curb?.83:1.07])
 }
 const courses=[]
 function lay(z,Z,y,step){
   courses.push([z,Z,y])
   const a=verge(z),b=verge(Z),w=(a+b)*.5
   const masonry=step?3+floor(rand()*2):5+floor(rand()*3)
   const front=centre(z),back=centre(Z)
   face(stone,[back-b,y-.051,Z],[back+b,y-.051,Z],[front+a,y-.051,z],[front-a,y-.051,z],0x544f43)
   let left=-w
   for(let j=1;j<=masonry;j++){
     const right=j===masonry?w:w*(j*2/masonry-1)+(rand()-.5)*.41
     slab(z,Z,y+(rand()-.5)*.014,left,right,.233,pick(paving))
     left=right
   }
   for(const s of pairs){
     const x=s*(w+.176),r=.175+rand()*.03
     const height=.043+.066*rand()+.037*sin(z*1.05+s)
     slab(z,Z,y+height,x-r,x+r,.6,pick([0x9a9d88,0x939687,0xb4aa94]),true)
   }
 }
 for(let j=0;j<38;j++){
   const z=194+j*31/38
   lay(z,z+31/38,40.043+.141*clamp((z-215)/10),false)
 }
 for(let j=0;j<15;j++){
   const z=225+j*5,Y=40.184-.6*j
   lay(z,z+.87,Y,false)
   lay(z+.87,z+1.93,Y,false)
   for(let i=0;i<4;i++)lay(z+1.93+i*.7675,z+1.93+(i+1)*.7675,Y-.15*(i+1),true)
 }
 for(let j=0;j<9;j++)lay(300+j*7/9,300+(j+1)*7/9,31.184-.017*j,false)
 floors.push((x,z)=>{
   if(z<194||z>307||abs(x-centre(z))>verge(z)+.33)return
   return courses.find(r=>z<=r[1]+.000001)?.[2]
 })
 // A tapered, faceted granite erratic. Vertical heave at the top fractures the
 // silhouette. Darkening at the foot keeps the buried end in the wet turf.
 function rocky(x,z,y,r,h,sweep=0,n=7){
   const A=[],B=[],C=[],D=[],depth=.54+.47*rand(),yaw=rand()*tau
   const col=pick([0x9fa098,0x899083,0xb8b3a5,0x9c9b94,0x949285])
   for(let j=0;j<n;j++){
     const a=yaw+tau*(j+.27*rand())/n,R=r*(.7+.34*rand()),u=cos(a)*R,v=sin(a)*R*depth
     A.push([x+u*1.14,y-h*.36,z+v*1.19])
     B.push([x+u,y+h*(.29+rand()*.16),z+v])
     C.push([x+u*.82+sweep*.69,y+h*(.71+rand()*.14),z+v*.8])
     D.push([x+u*.58+sweep,y+h*(.87+.16*sin(a)+.081*rand()),z+v*.54])
   }
   band(stone,B,A,col,.67,.19);band(stone,C,B,col,.91,.66);band(stone,D,C,col,.94,.76)
   const cap=rand()<.48?0x90895b:col
   for(let i=2;i<n;i++)face(stone,D[0],D[i],D[i-1],null,cap)
   // Find the two most exposed faces of the tallest standing stones and
   // follow their planes with a weathered bronze solar dial and notches.
   if(h>2.7){
     const s=Math.sign(x-22)
     for(const k of pairs){
       let j=0,d=-Infinity
       for(let i=0;i<n;i++){
         const a=B[i],b=B[(i+1)%n],score=k*(a[2]+b[2]-2*z)-.62*s*(a[0]+b[0]-2*x)
         if(score>d){j=i;d=score}
       }
       const next=(j+1)%n
       const at=(u,v)=>{
         const p=[]
         for(let i=0;i<3;i++){
           const a=B[j][i]+u*(B[next][i]-B[j][i]),b=C[j][i]+u*(C[next][i]-C[j][i])
           p[i]=a+(b-a)*v
         }
         p[0]-=.014*s;p[2]+=.018*k
         return p
       }
       const spot=(a,d)=>at(.5+d*sin(a),.615+.376*d*cos(a))
       for(let i=0;i<24;i++){
         const u=tau*i/24,v=tau*(i+1)/24
         face(bronze,spot(u,.43),spot(v,.43),spot(v,.392),spot(u,.392),0xb99056)
         face(bronze,spot(u,.323),spot(v,.323),spot(v,.31),spot(u,.31),0x52473a)
         if(i%3===0)face(bronze,spot(u,.382),spot(u+.25,.092),spot(u,.026),spot(u-.25,.092),0xb99a63)
       }
       for(let i=0;i<4;i++){
         const v=.13+i*.072
         face(bronze,at(.39,v),at(.61,v+.053),at(.61,v+.069),at(.39,v+.016),0x916c42)
       }
     }
   }
 }
 for(const [side,z,H] of [[-1,203,4.7],[1,206,3.3],[1,216,6.32],[-1,219,4.2],[-1,239,3.8],[1,252,2.8],
   [1,259,4.83],[-1,270,3.43],[-1,282,5.47],[1,286,2.9],[1,296,4.1]]){
   const x=centre(z)+side*(5.6+rand()*1.65),r=H*.18
   rocky(x,z,hillside(z),r,H,side*(rand()-.35)*1.12)
   circle(x,z,r*.94)
   for(let j=0;j<7;j++){
     const u=x+side*(rand()-.22)*2.2,v=z+(rand()-.5)*4.81
     const h=(H*.45)*rand()**2+.16
     rocky(u,v,hillside(v)-.05,h*(.54+.32*rand()),h)
   }
 }
 for(let i=0;i<136;i++){
   const z=198+rand()*104,s=pick(pairs),r=.073+rand()**3*.79
   const x=centre(z)+s*(verge(z)+.4+r+rand()**2*3)
   rocky(x,z,hillside(z)-.025,r,r*(.57+.61*rand()),.048,5)
 }
 // Set a lower cairn in the long grass to relay the path around the bend.
 for(const [s,z] of [[-1,231],[1,244],[-1,259],[1,277],[-1,292]]){
   const x=centre(z)+s*(verge(z)+1.1)
   let y=hillside(z)-.073
   for(let i=0;i<6;i++){
     const r=.5-i*.069,h=.59*r
     rocky(x+.05*sin(i),z,y,r,h,.03);y+=.87*h
   }
 }
 const lights=[]
 function beacon(x,z,scale){
   const y=hillside(z)-.098
   circle(x,z,.34)
   const turn=(m,a,b,r,R,col,n)=>shaft(m,x,y+a*scale,z,r*scale,R*scale,(b-a)*scale,col,n)
   turn(stone,-.07,.31,.5,.443,0xa7a59c)
   turn(stone,.3,.38,.46,.45,0xc6b9a0)
   turn(stone,.37,1.24,.376,.293,0x98937a)
   turn(stone,1.18,1.28,.377,.444,0xc7bfae)
   turn(stone,1.28,1.39,.445,.423,0xaba599)
   turn(bronze,1.39,1.53,.244,.124,iron)
   turn(bronze,1.51,1.59,.142,.147,amber)
   turn(bronze,1.56,1.82,.109,.065,iron)
   turn(bronze,1.79,1.94,.127,.308,iron)
   turn(bronze,1.94,1.998,.336,.331,amber)
   turn(flame,1.997,2.59,.196,.263,white)
   turn(bronze,2.59,2.647,.387,.393,iron)
   turn(bronze,2.632,2.669,.372,.369,amber)
   turn(bronze,2.66,2.876,.37,.154,0x487064)
   turn(bronze,2.877,2.947,.162,.072,iron)
   turn(bronze,2.93,3.11,.073,.116,amber)
   turn(bronze,3.11,3.365,.116,.001,amber)
   lights.push([x,y+scale*2.302,z])
   for(let j=0;j<8;j++){
     const a=tau*j/8
     const at=(off,h,r)=>[x+scale*(sin(a)*r+cos(a)*off),y+h*scale,z+scale*(cos(a)*r-sin(a)*off)]
     face(bronze,at(-.023,1.99,.225),at(.023,1.99,.225),at(.028,2.6,.296),at(-.028,2.6,.296),iron)
     for(let side of pairs){
       face(bronze,at(0,2.29,.27),at(0,2.33,.27),at(side*.094,2.555,.25),at(side*.094,2.515,.25),iron)
     }
   }
 }
 for(const [i,z] of [199,214,228,242,256,271,286,301].entries()){
   for(const side of pairs){
     if(i%3!==0&&side!==(i%2?1:-1))continue
     beacon(centre(z)+side*(verge(z)+.79),z,.76+rand()*.29)
   }
 }
 // A hand-lettered sign in the vernacular of the lodge. Geometric compass
 // stars replace stock decorative marks. Reverse faces are independently set.
 function board(x,z,y,dir,text){
   const map=make(768,142,(g,w,h)=>{
     g.fillStyle='#251f1d';g.fillRect(0,0,w,h)
     for(let j=0;j<5600;j++){
       g.fillStyle=j%2?'#cba36516':'#130e0b35';g.fillRect(rand()*w,rand()*h,1+rand()**3*95,rand()*2)
     }
     g.strokeStyle='#a97b41';g.lineWidth=4;g.strokeRect(6,6,w-12,h-12)
     g.strokeStyle='#e1cd94';g.lineWidth=1.7;g.strokeRect(14,14,w-28,h-28)
     g.fillStyle='#f7dfac';g.textAlign='center';g.textBaseline='middle';g.font='bold 77px Georgia, serif'
     g.fillText(text,w*.5,78,591)
     for(const s of pairs)for(const k of [1,.63]){
       g.beginPath()
       for(let i=0;i<8;i++){
         const a=i*tau/8+(k===1?0:PI/4),r=i%2?8:k*29
         g.lineTo(w*.5+s*327+r*sin(a),71+r*cos(a))
       }
       g.fill()
     }
   })
   const sign=standard({map,emissive:0x564137,emissiveMap:map,roughness:.76})
   const m=x+dir*.28,d=1.08
   plank(wood,m,y,z,2*d,.4,.154,oak)
   for(let s of pairs){
     const q=z+s*.079
     face(sign,[m-s*d,y-.2,q],[m+s*d,y-.2,q],[m+s*d,y+.2,q],[m-s*d,y+.2,q],white,[[0,0],[1,0],[1,1],[0,1]])
     face(wood,[m+dir*d,y-.2,q],[m+dir*d,y+.2,q],[m+dir*(d+.261),y,q],null,oak)
   }
 }
 for(let [side,z] of [[1,295.6],[-1,209.7]]){
   const x=centre(z)+side*(verge(z)+1.11),y=hillside(z)
   circle(x,z,.18)
   plank(wood,x,y+1.36,z,.233,3.09,.228,oak)
   for(let h of [.32,1.72,2.77])plank(bronze,x,y+h,z,.267,.078,.262,iron)
   shaft(bronze,x,y+2.9,z,.205,.001,.39,amber)
   board(x,z-.21,y+2.454,-1,'HOGWARTS')
   board(x,z-.21,y+1.974,1,'HOGSMEADE')
 }
 // Long fescue with bent tips, heather heads, and short wind-blown grass
 // pushing between the coping stones. No camera-facing vegetation.
 const turf=[0x727340,0x757f47,0x555e32,0x6b7033,0x9a854a,0x5a6831]
 for(let j=0;j<5220;j++){
   const z=197+108*rand(),s=pick(pairs),w=verge(z),d=rand()**1.9*7.06,x=centre(z)+s*(w+.42+d)
   if(x>36.8||x<7.2)continue
   const k=hillside(z)-.033,life=clamp((307-z)/9)
   const size=(.21+.42*rand()**2)*(.86+.21*sin(x*2+sin(z*.4)*4))*max(.3,life)
   const col=pick(turf),tip=rand()*tau
   const drift=sin(2*x+z*.39)*.29
   for(let i=0;i<8;i++){
     const a=tip+i*2.39,ca=cos(a),sa=sin(a),p=x+.191*ca,q=z+.17*sa
     const spread=(.081+.31*rand())*size,dx=ca*spread+drift*size,dz=sa*spread
     const r=.012+.017*rand(),h=size*(.5+rand()*.72)
     const B=[p-r*sa,k,q+r*ca],C=[p+r*sa,k,q-r*ca]
     const top=[p+dx,k+h,q+dz]
     const light=.53+rand()*.91
     if(i<2){
       const A=[p+.25*dx-r*.65*sa,k+.57*h,q+.25*dz+r*.65*ca]
       const D=[p+.25*dx+r*.65*sa,k+.57*h,q+.25*dz-r*.65*ca]
       face(reeds,B,C,D,A,col,null,[.164,.17,.87,.84])
       face(reeds,A,D,top,null,col,null,[.84,.87,light])
     }else face(reeds,B,C,top,null,col,null,[.2,.22,light])
   }
   if(j%9===0&&d<4.5&&life>.85){
     const h=size*1.53,p=x+.2*h
     face(reeds,[x-.012,k,z],[x+.012,k,z],[p+.004,k+h,z],[p-.004,k+h,z],0x6a7639)
     const flower=pick([0xc686ad,0xc996ab,0xe1b45d,0xd9c99d])
     for(let i=0;i<7;i++){
       const a=i*2.39+tip,t=h*(1-i*.048),u=x+.2*t,v=k+t
       const b=[u+.034*cos(a),v+.029,z+.036*sin(a)]
       face(reeds,[u-.018,v,z],[u+.018,v,z],b,null,flower,null,[.68,.91,1.25])
       face(reeds,[u,v,z+.017],[u,v,z-.018],b,null,flower,null,[.73,1,1.51])
     }
   }
 }
 // Vertex-baked falloff avoids a scene-wide shader variant or a shadow pass
 // for every lamp. The clustered blades share the same luminance field.
 const time={value:0}
 function torch(shader){
   shader.uniforms.pathTime=time
   const vs='attribute float warmth; varying float lampFalloff; uniform float pathTime;\n'
   shader.vertexShader=vs+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      lampFalloff=warmth;
   `)
   shader.fragmentShader='varying float lampFalloff;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=diffuseColor.rgb*vec3(1.82,.723,.209)*lampFalloff;
      #include <opaque_fragment>
   `)
 }
 function wind(shader){
   torch(shader)
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     float tipHeight=smoothstep(.025,.20,color.g);
     transformed.x+=.057*tipHeight*sin(position.x*.97+position.z*1.47+pathTime*1.73);
     transformed.z+=.024*tipHeight*cos(position.x*1.89-position.z*.69+pathTime*1.1);
   `)
 }
 stone.onBeforeCompile=torch;reeds.onBeforeCompile=wind
 const root=new T.Group();root.name='The old Hogsmeade road';scene.add(root)
 let meadow
 for(const [m,b] of batches){
   const g=new T.BufferGeometry()
   for(let [n,a,size] of [['position',b.p,3],['uv',b.uv,2],['color',b.color,3]])g.setAttribute(n,new T.Float32BufferAttribute(a,size))
   if(m===stone||m===reeds){
     const warmth=new Float32Array(b.p.length/3)
     for(let i=0;i<warmth.length;i++){
       const x=b.p[3*i],y=b.p[3*i+1],z=b.p[3*i+2]
       for(let j=0;j<lights.length;j++){
         const q=lights[j],Z=q[2]-z
         if(abs(Z)>7)continue
         const R=(q[0]-x)**2+(q[1]-y)**2+Z*Z
         if(R<49)warmth[i]+=5.21/(1.8+R)*(1-R/49)**2
       }
     }
     g.setAttribute('warmth',new T.BufferAttribute(warmth,1))
   }
   g.setIndex(b.idx);g.computeVertexNormals();g.computeBoundingSphere()
   const mesh=new T.Mesh(g,m)
   mesh.receiveShadow=m!==flame;mesh.castShadow=false
   if(m===reeds)meadow=mesh
   root.add(mesh)
 }
 const flare=make(96,96,(g,w,h)=>{
   const glow=g.createRadialGradient(48,48,0,48,48,48)
   for(let [r,a] of [[0,1],[.092,.8],[.21,.24],[.59,.045],[1,0]])glow.addColorStop(r,'rgba(255,208,101,'+a+')')
   g.fillStyle=glow;g.fillRect(0,0,w,h)
 })
 const points=new T.BufferGeometry().setFromPoints(lights.map(p=>new T.Vector3(...p)))
 const aura=new T.Points(points,new T.PointsMaterial({size:3.37,map:flare,opacity:.57,color:0xff9b52,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 root.add(aura)
 updates.push((t,dt,camera)=>{
   time.value=t
   const p=camera.position
   const distance=hypot(p.x-22,p.y-36,p.z-250)
   root.visible=distance<480
   meadow.visible=distance<179
   aura.material.opacity=.64+.047*sin(t*8.1)
 })
}
