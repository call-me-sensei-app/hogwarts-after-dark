import {makeLanterns} from './lantern.js'
import {build as buildFloor,daybeam} from './cloisterfloor.js'
import {makeWindow} from './tracery.js'
import {build as furnish} from './galleryprops.js'
import {ageOak,metalwork} from './artisan.js'
export function build(ctx){
 const {THREE:T,scene,materials,updates,variant=0}=ctx
 const vault=new T.Group()
 vault.name=['The stone cloister','The lower vaults','The star gallery'][variant]
 scene.add(vault)
 const dungeon=variant===1,stars=variant===2
 const {cos,sin,PI,hypot,pow}=Math,tau=2*PI
 const sides=[-1,1]
 let seed=727268+variant
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const batches=new Map()
 // Updated by the walkers, one fraction for each door in the route table.
 // The leaves stay batched by material, including the moving iron fittings.
 const doorOpen=ctx.doorOpen=new Float32Array(8)
 const fixed=[0,0,0,0]
 let hinge=fixed
 function quad(m,a,b,c,d,u=0,v=0,w=hypot(...a.map((x,i)=>x-b[i])),h=hypot(...a.map((x,i)=>x-d[i]))){
   if(!batches.has(m))batches.set(m,{p:[],uv:[]})
   const q=batches.get(m)
   q.p.push(...a,...b,...c,...a,...c,...d)
   q.uv.push(u,v,u+w,v,u+w,v+h,u,v,u+w,v+h,u,v+h)
   if(m.userData.hinged){
     q.pivots??=[]
     for(let i=0;i<6;i++)q.pivots.push(...hinge)
   }
 }
 const frame=(x,z,angle=0)=>(u,h,v)=>[x+u*cos(angle)+v*sin(angle),h,z-u*sin(angle)+v*cos(angle)]
 const W=frame(0,0)
 function block(m,F,x,y,z,w,h,d,vertical=false){
   const a=x-w/2,b=x+w/2,i=y-h/2,j=y+h/2,k=z-d/2,l=z+d/2
   const A=F(a,i,l),B=F(b,i,l),C=F(b,i,k),D=F(a,i,k)
   const E=F(a,j,l),G=F(b,j,l),H=F(b,j,k),K=F(a,j,k)
   if(vertical)quad(m,B,G,E,A,y,a,h,w)
   else quad(m,A,B,G,E,a,i,w,h)
   quad(m,B,C,H,G,k,i,d,h);quad(m,C,D,K,H,a,i,w,h)
   quad(m,D,A,E,K,k,i,d,h);quad(m,E,G,H,K,a,k,w,d)
   quad(m,D,C,B,A,a,k,w,d)
 }
 const V=p=>new T.Vector3(...p)
 function rod(m,A,B,r,R=r,n=6){
   const a=V(A),b=V(B),axis=b.clone().sub(a).normalize()
   const u=new T.Vector3().crossVectors(axis,new T.Vector3(0,Math.abs(axis.y)<.9?1:0,Math.abs(axis.y)<.9?0:1)).normalize()
   const v=new T.Vector3().crossVectors(axis,u)
   const edge=(p,r,i)=>p.clone().addScaledVector(u,r*cos(i*tau/n)).addScaledVector(v,r*sin(i*tau/n)).toArray()
   for(let i=0;i<n;i++)quad(m,edge(a,r,i),edge(a,r,i+1),edge(b,R,i+1),edge(b,R,i),i*r*tau/n,A[1])
 }
 function curve(m,path,r,n=14,sides=6){
   let p=path(0)
   for(let j=1;j<=n;j++){
     const q=path(j/n)
     rod(m,p,q,r,r,sides)
     p=q
   }
 }
 const ring=(m,F,x,y,z,r,t,n=22)=>curve(m,k=>F(x+cos(k*tau)*r,y+sin(k*tau)*r,z),t,n,5)
 const clock={value:0}
 const lampColor=dungeon?'vec3(1.,.47,.17)':stars?'vec3(1.,.455,.149)':'vec3(1.,.51,.219)'
 // One entry per bracket, ordered in the build order of the doors. Empty
 // mortises (-1), cold fixtures (0), embers and freshly filled lamps coexist.
 const watts=[
   [1.14,.39,-1,1.52,0,.73,0,.24, 0,1.87,.22,0,1.44,-1,.67,0],
   [0,1.37,.36,0,1.82,-1,0,.94, .57,-1,0,.26,0,.38,1.62,0],
   [.57,0,1.73,0,-1,.47,1.24,0, 1.52,.33,-1,.58,1.23,0,.23,0]
 ][variant]
 const fixtures=watts.map((power,k)=>{
   const side=k<8?-1:1
   const z=12-8*((k>>1)%4)
   const reach=(k%2?1:-1)*(2.084+.21*sin(k*4.17+variant)+.104*cos(k*1.56))
   const lift=.218*cos(k*3.73+variant)-.116*sin(k*1.33)
   return {reach,lift,power,origin:[side*3.38,2.51+lift,z+side*reach]}
 })
 const litFixtures=fixtures.filter(l=>l.power>0)
 const lamps=litFixtures.map(l=>'vec4('+[...l.origin,l.power].map(x=>x.toFixed(4)).join(',')+')').join(',')
 const lampList='const vec4 flameMap['+litFixtures.length+']=vec4['+litFixtures.length+']('+lamps+');'
 // The vertices are already in hall coordinates. Evaluate only neighbouring
 // wall lights and reflect the tall window in the stone underfoot.
 function lit(m,hinged=false){
   m.side=T.DoubleSide
   m.userData.hinged=hinged
   m.customProgramCacheKey=()=> 'arcade-v5-'+variant+(hinged?'-swing':'')
   m.onBeforeCompile=shader=>{
    shader.uniforms.hallTime=clock;shader.uniforms.patina={value:ctx.atmosphere.field.value}
    if(hinged){
      shader.uniforms.doorOpen={value:doorOpen}
      shader.vertexShader='attribute vec4 pivot; uniform float doorOpen[8];\n'+shader.vertexShader
        .replace('#include <beginnormal_vertex>',`
          #include <beginnormal_vertex>
          float turn=-pivot.z*clamp(doorOpen[int(pivot.w)],0.,1.);
          mat2 swing=mat2(cos(turn),-sin(turn),sin(turn),cos(turn));
          objectNormal.xz=swing*objectNormal.xz;
        `).replace('#include <begin_vertex>',`
          #include <begin_vertex>
          transformed.xz=pivot.xy+swing*(transformed.xz-pivot.xy);
        `)
    }
    shader.vertexShader='varying vec3 nave;\n'+shader.vertexShader.replace('#include <project_vertex>','nave=transformed;\n#include <project_vertex>')
    shader.fragmentShader='varying vec3 nave;uniform float hallTime;uniform sampler2D patina;\n'+daybeam+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 wallNormal=normalize(normal*mat3(viewMatrix));
      vec3 eyes=normalize(vViewPosition*mat3(viewMatrix));
      float spill=0.,shimmer=0.,soot=0.;
      ${lampList}
      vec2 st=vec2(nave.x+nave.z+.25*nave.y,nave.y);
      float stain=texture2D(patina,st*vec2(.012,.00182)).x;
      float dust=texture2D(patina,st*.0011).y;
      float pore=texture2D(patina,st*.052).z;
      float grit=stain*.43+dust*.39+pore*.18;
      for(int i=0;i<${litFixtures.length};i++){
        vec3 l=flameMap[i].xyz-nave;
        float d=dot(l,l);
        if(d>29.) continue;
        float s=wick(flameMap[i],hallTime)*(1.-smoothstep(4.,29.,d))/(.46+d);
        float cage=.89+.11*sin(atan(l.x,l.z)*8.)*smoothstep(.1,.66,1.-abs(l.y));
        spill+=s*(.19+.81*max(0.,dot(wallNormal,normalize(l))))*cage;
        shimmer+=s*pow(max(0.,dot(wallNormal,normalize(eyes+normalize(l)))),31.);
        soot+=smoothstep(.04,.8,-l.y)*(1.-smoothstep(.75,2.,-l.y))*
          (1.-smoothstep(.03,.23-.21*l.y,abs(l.z+.38*(grit-.5))))*step(abs(l.x),.7);
      }
      vec3 TINT=${lampColor};
      vec3 pigment=diffuseColor.rgb;
      float edge=min(min(4.-abs(nave.x),18.-abs(nave.z)),nave.y);
      float contact=(.46+.54*smoothstep(-.15,.44,edge))*(.49+.51*smoothstep(.0,.35,nave.y));
      float band=abs(nave.y-4.15);
      float leak=exp(-abs(4.14-nave.y)*1.7)*smoothstep(.18,.77,stain);
      float damp=smoothstep(.44,.76,grit)*(1.-smoothstep(.1,2.1,nave.y));
      float washed=(.61+.72*grit)*(1.-.46*soot-.39*damp-.33*leak);
      float depthToGlass=18.-abs(nave.z);
      vec3 dir=normalize(vec3(-nave.x,4.5-nave.y,sign(nave.z)*depthToGlass));
      float light=dot(wallNormal,dir)*.48+.52;
      float ambientOcclusion=1.-.37*exp(-.86*abs(nave.y-.63))-.36*exp(-3.*band);
      float bounce= .09+.19*exp(-depthToGlass*.21);
      float moon=throughWindow(nave,${dungeon?'.11':'1.'},hallTime);
      vec3 cool=vec3(.54,.74,.98)*(${dungeon?'.065':'.142'}+bounce*light+moon*(.18+.76*light));
      float floorShine=.34+.66*smoothstep(.08,.67,grit);
      outgoingLight=outgoingLight*mix(.154,.026,smoothstep(5.,7.,nave.y))+pigment*(cool+TINT*spill*6.38);
      outgoingLight+=TINT*shimmer*.45*floorShine;
      outgoingLight+=vec3(.049,.075,.091)*pow(max(0.,dot(wallNormal,normalize(eyes+dir))),29.)*floorShine;
      outgoingLight*=mix(.92,contact,smoothstep(3.55,4.,abs(nave.x)))*washed*ambientOcclusion;
      outgoingLight*=1.-.44*smoothstep(6.,8.8,nave.y);
      outgoingLight*=1.-smoothstep(4.02,5.86,abs(nave.x));
      #include <opaque_fragment>
    `)
   }
   return m
 }
 const stone=(base,color,roughness=.78)=>{
   const m=base.clone();m.color.setHex(color);m.roughness=roughness;return lit(m)
 }
 const wall=stone(materials.stone,[0xb2ab9b,0x6a7269,0x9d998c][variant],dungeon?.4:.83)
 const trim=stone(materials.trim,[0xc4b396,0xb6aa94,0xaa9d85][variant])
 const slate=stone(materials.dark,stars?0x56555c:0x535152)
 const floor=stone(materials.stone,[0xaea596,0x687374,0x8c98b1][variant],dungeon?.22:.42)
 const gloss=stone(materials.dark,stars?0x2c3854:0x555556,.36)
 const solid=(color,metalness=0)=>lit(new T.MeshStandardMaterial({color,metalness}),true)
 const iron=solid(0x44454a,.64),gold=solid(dungeon?0xbaa582:0xbd9b5b,.61)
 const oak=solid(dungeon?0x605345:0x927552),oak2=solid(stars?0x675740:0x705c48)
 ageOak(oak,oak2);metalwork(gold,iron)
 const flame=new T.MeshBasicMaterial({color:new T.Color(...[[4.8,2.27,.57],[.77,2.68,1.81],[.85,1.5,2.1]][variant]),side:T.DoubleSide})
 const makeCanvas=(w,h,draw)=>{
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
  draw(canvas.getContext('2d'),w,h)
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
  return tex
 }
 const spring=dungeon?1.99:2.24
 const doorShape=x=>spring+(dungeon?1.18:1.52)*Math.sqrt(Math.max(0,1-Math.pow(Math.abs(x)/1.13,dungeon?2:1.35)))
 const sconce=makeLanterns(ctx)
 const crownHeight=doorShape(0)+.29
 const darkness=new T.MeshBasicMaterial({color:0x020407,fog:false})
 // A single draw of closely spaced, absorbent slices gradually extinguishes
 // even independently shaded visitors at the dark end of each recess.
 const shade=new T.MeshBasicMaterial({color:0x020407,transparent:true,opacity:.187,
   depthWrite:false,fog:false,side:T.DoubleSide,forceSinglePass:true})
 function vestibule(F){
   // Arched opening cut into the front face. Beyond the reveal the ceiling
   // clears the entire pointed leaf as it swings around its hinge.
   const arris=i=>1.13*cos(i*PI/32)
   for(let i=0;i<32;i++){
     const u=arris(i+1),v=arris(i),a=doorShape(u),b=doorShape(v)
     quad(wall,F(u,a,0),F(v,b,0),F(v,crownHeight,0),F(u,crownHeight,0),u,a,v-u,crownHeight-a)
     quad(slate,F(u,a,0),F(u,a,-.04),F(v,b,-.04),F(v,b,0),0,u,.04,hypot(v-u,b-a))
     quad(slate,F(v,b,-.04),F(u,a,-.04),F(u,crownHeight,-.04),F(v,crownHeight,-.04))
   }
   for(const s of sides){
     const x=s*1.13
     quad(wall,F(x,0,0),F(x,0,-3.5),F(x,crownHeight,-3.5),F(x,crownHeight,0))
     for(const d of [-1.29,-2.72]){
       block(slate,F,s*1.094,spring/2,d,.082,spring,.177)
       block(trim,F,s*1.07,spring,d,.117,.138,.196)
     }
   }
   for(const d of [-1.29,-2.72])curve(slate,t=>F(1.09*cos(t*PI),doorShape(1.13*cos(t*PI)),d),.077,24)
   quad(floor,F(-1.13,.001,0),F(1.13,.001,0),F(1.13,.001,-3.5),F(-1.13,.001,-3.5))
   quad(slate,F(-1.13,crownHeight,0),F(1.13,crownHeight,0),F(1.13,crownHeight,-3.5),F(-1.13,crownHeight,-3.5))
   const screen=(m,d)=>quad(m,F(-1.13,0,d),F(1.13,0,d),F(1.13,crownHeight,d),F(-1.13,crownHeight,d))
   screen(darkness,-3.5)
   for(let i=0;i<26;i++)screen(shade,-.95-i*.045)
 }
 function door(F,id){
   vestibule(F)
   function pivot(s){
     const [x,,z]=F(s*1.095,0,.068)
     return [x,z,s*(1.413+.045*sin(1.82*id+s)),id]
   }
   const grainOffset=id*.73+variant*1.19
   for(let i=0;i<16;i++){
     hinge=pivot(i<8?-1:1)
     const a=(i-8)*.14+.004,b=a+.132,h=doorShape(a),k=doorShape(b)
     const p=F(a,.027,.117),q=F(b,.027,.117)
     const variation=sin((id+1)*7.21+i*5.84+variant*3.3)
     quad(variation>-.5?oak:oak2,q,F(b,k,.117),F(a,h,.117),p,grainOffset+.37*variation,a,k,.132)
     quad(oak2,p,F(a,h,.117),F(a,h,.043),F(a,.027,.043))
     quad(oak2,q,F(b,.027,.043),F(b,k,.043),F(b,k,.117))
     quad(oak2,F(a,h,.117),F(b,k,.117),F(b,k,.043),F(a,h,.043))
     quad(oak2,F(a-.004,.027,.043),F(a-.004,h,.043),F(b+.004,k,.043),F(b+.004,.027,.043),grainOffset,a,k,.14)
   }
   hinge=fixed
   for(const s of sides){
    const j=F(1.26*s,0,.137)
    block(trim,F,1.27*s,spring/2,.128,.31,spring,.28)
    rod(wall,j,F(1.26*s,spring,.137),.188,.17,10)
    for(const y of [.19,spring-.07])block(trim,F,1.26*s,y,.17,.48,.23,.39)
    hinge=pivot(s)
    for(const y of [.45,1.68]){
      block(iron,F,.747*s,y,.143,.66,.114,.054)
      for(const t of sides)curve(iron,u=>F(s*(.826-.5*u),y+t*.151*sin(PI*u*.82),.174),.023,7,4)
      for(let k=0;k<3;k++)rod(gold,F(s*(.94-.215*k),y,.167),F(s*(.94-.215*k),y,.214),.033,.011)
    }
    block(iron,F,.061*s,1.12,.145,.045,2.16,.046)
    rod(gold,F(s*.19,1.24,.124),F(s*.19,1.24,.209),.117,.073,8)
    ring(gold,F,s*.19,1.135,.231,.089,.019,14)
    hinge=fixed
    const {reach,lift,power}=fixtures[id*2+(s>0?1:0)]
    if(power<0){
      // Dark bolt holes and the sawn-off stub of a missing bracket.
      block(iron,F,reach,3.11+lift,.05,.128,.42,.112)
      for(const d of [-.14,.15])rod(iron,F(reach,3.11+lift+d,.085),F(reach,3.11+lift+d,.151),.026)
      rod(iron,F(reach,3.24+lift,.086),F(reach-.031,3.17+lift,.28),.025,.018)
    }else sconce((u,h,v)=>F(u,h+lift,v),reach,power>0)
   }
   for(const [d,r,m] of [[.016,.043,gold],[.142,.128,wall],[.288,.075,trim],[.403,.093,slate]]){
      curve(m,t=>F(-(1.13+d)*cos(t*PI),doorShape(1.13*cos(t*PI))+d*sin(t*PI),.14),r,32)
   }
   block(gold,F,0,.017,.325,2.37,.028,.595)
 }
 for(const s of sides){
   block(wall,W,s*4.2,(9.09+crownHeight)/2,0,.4,9.09-crownHeight,36)
   for(const [a,b] of [[-18,-13.13],[-10.87,-5.13],[-2.87,2.87],[5.13,10.87],[13.13,18]]){
     quad(wall,[s*4,0,a],[s*4,0,b],[s*4,crownHeight,b],[s*4,crownHeight,a],a,0,b-a,crownHeight)
   }
   for(const [y,d,h] of [[.28,.32,.56],[.63,.38,.15],[4.39,.38,.28],[4.64,.29,.12]]){
     if(y>1)block(trim,W,s*4,y,0,d,h,36)
     else for(const [z,w] of [[-15.7,4.6],[-8,5.2],[0,5.2],[8,5.2],[15.7,4.6]])block(y===.28?slate:trim,W,s*4,y,z,d,h,w)
   }
   for(let j=0;j<4;j++){
     const F=frame(s*4,12-j*8,-s*PI/2)
     door(F,j+(s>0?4:0))
   }
 }
 // Quadripartite vault. The two barrel surfaces meet along the diagonals.
 // Stone ribs follow the ridges exactly, and descend into clustered piers.
 const base=4.57,rise=dungeon?2.74:4.33
 function profile(x){
   const u=Math.min(1,Math.abs(x/4))
   return base+rise*Math.sqrt(1-pow(u,dungeon?2:1.42))
 }
 const crown=profile(0)
 const roof=stars?slate:wall
 // Cross-vaults. Carry the two intersecting lunettes all the way to
 // the transverse arches so each opening continues into the next bay.
 for(const z of [-12,-4,4,12]){
   for(let i=0;i<4;i++){
     const corner=i*PI/2
     const p=(u,t)=>[sin(corner)*t+cos(corner)*u,profile(u),z+cos(corner)*t-sin(corner)*u]
     const D=22
     for(let j=-D;j<D;j++){
       const a=4*sin(j*PI/(D*2)),b=4*sin((j+1)*PI/(D*2))
       const A=p(a,Math.abs(a)),B=p(b,Math.abs(b)),C=p(b,4),E=p(a,4)
       const q=batches.get(roof)||{p:[],uv:[]}
       batches.set(roof,q)
       q.p.push(...A,...B,...C,...A,...C,...E)
       const v=j*.318,r=v+.318
       q.uv.push(v,Math.abs(a),r,Math.abs(b),r,4,v,Math.abs(a),r,4,v,4)
     }
     // Rolls, hollow mouldings, and lierne ribs spring from clustered piers.
     for(const [o,h,w,m] of [[0,.082,.144,wall],[0,.216,.086,trim],[-.081,.156,.041,trim],[.081,.156,.041,trim],[0,.296,.023,slate]]){
       curve(m,t=>{const u=4*sin(t*PI/2),a=p(u-o,u+o);a[1]-=h;return a},w,28,7)
     }
     if(!dungeon){
       for(const s of sides)curve(trim,k=>{
         const u=4*sin(k*PI*.5),q=p(s*u,1.68+.58*u);q[1]-=.063;return q
       },.073,23,6)
       const boss=p(0,1.68)
       rod(trim,boss,[boss[0],boss[1]-.173,boss[2]],.193,.096,10)
     }
   }
   rod(trim,[0,crown-.26,z],[0,crown,z],.37,.391,14)
   rod(gold,[0,crown-.38,z],[0,crown-.26,z],.11,.28,14)
   for(let j=0;j<9;j++){
     const a=j*tau/9
     rod(trim,[.25*cos(a),crown-.32,z+.25*sin(a)],[.41*cos(a),crown-.035,z+.41*sin(a)],.062,.113,6)
   }
   if(stars){
     const y=6.13+(z===-4?.74:0)
     rod(iron,[0,crown-.33,z],[0,y+.45,z],.016)
     for(let j=0;j<4;j++)ring(gold,frame(0,z,j*.74),0,y,0,.45+j*.028,.016,34)
     rod(gold,[0,y-.62,z],[0,y+.59,z],.014)
     for(const s of sides)rod(flame,[0,y,z],[0,y+s*.18,z],.078,.001,9)
   }
 }
 for(const s of sides)for(let i=-28;i<28;i++){
   const a=4*sin(i*PI/56),b=4*sin((i+1)*PI/56),q=u=>profile(u)
   quad(roof,[a,q(a),s*16],[b,q(b),s*16],[b,q(b),s*18],[a,q(a),s*18],i*.24,0,.24,2)
 }
 for(let k=-2;k<=2;k++){
   const z=k*8
   for(const s of sides){
    const x=s*3.879
    rod(trim,[x,.16,z],[x,base,z],.302,.268,10)
    for(const [y,a,b,h] of [[.045,.52,.48,.24],[.29,.478,.374,.22],[.53,.377,.344,.14],[base-.5,.315,.452,.29],[base-.21,.469,.512,.17]]){
     rod(trim,[x,y,z],[x,y+h,z],a,b,10)
     rod(dungeon?slate:gold,[x,y+h,z],[x,y+h+.035,z],b,b+.012,10)
    }
    if(!dungeon)for(let n=-2;n<=2;n++){
      const q=x-s*.307*cos(n*.78),r=z+.307*sin(n*.78)
      rod(wall,[q,.66,r],[q,base-.47,r],.099,.089,8)
    }
   }
   for(const [dz,d,r] of [[0,.09,.207],[-.21,.09,.084],[.21,.09,.084],[0,.278,.046]]){
     curve(r<.05?gold:trim,t=>[4*cos(t*PI),profile(4*cos(t*PI))-d,z+dz],r,36,8)
   }
 }
 sconce.flush()
 // The glass and brass read a continuous wick strength per instance.
 // The actual tongue geometry is still emitted only for burning candles.
 for(const mesh of scene.children){
   if(mesh.name!=='Cloister · hanging lanterns')continue
   const values=mesh.geometry.attributes.switched
   const installed=fixtures.filter(f=>f.power>=0)
   if(values.count!==installed.length)continue
   installed.forEach((l,k)=>values.setX(k,l.power))
   values.needsUpdate=true
 }
 for(const s of sides){
   const F=frame(0,s*18,s===1?PI:0)
   block(wall,F,0,4.5,-.15,8,9,.3)
   makeWindow(ctx,F)
 }
 buildFloor({...ctx,lampList,flames:litFixtures.length})
 furnish({...ctx,lit})
 // Dislodged leaves from the little desk. Crease each sheet across a
 // different place and curl a corner against the draught along the aisle.
 if(!dungeon){
   const sheetMap=makeCanvas(512,736,(g,w,h)=>{
     g.fillStyle='#cdad78';g.fillRect(0,0,w,h)
     for(let j=0;j<12000;j++){
       g.fillStyle=j%2?'#efd3a224':'#37210f1a'
       g.fillRect(w*rnd(),h*rnd(),9*rnd(),4*rnd())
     }
     g.strokeStyle='#5f331a';g.lineWidth=2.1
     for(let j=0;j<24;j++){
       const y=92+j*23
       g.beginPath()
       for(let x=57;x<456;){
         g.moveTo(x,y)
         for(let n=0;n<2+5*rnd();n++){
           g.quadraticCurveTo(x+4,y-4-rnd()*17,x+7,y+rnd()*6);x+=7
         }
         x+=9+rnd()*13
       }
       g.stroke()
     }
     g.fillStyle='#591e11'
     g.beginPath();g.arc(366,657,34,0,tau);g.fill()
   })
   const parchment=lit(new T.MeshStandardMaterial({map:sheetMap,roughness:.85}))
   const penumbra=new T.MeshBasicMaterial({color:0x040813,transparent:true,opacity:.41,depthWrite:false,side:T.DoubleSide})
   for(const [x,z,angle] of [[2.84,9.21,.46],[2.43,9.39,-.65],[1.89,8.88,-1.27],[-2.36,-5.85,.83]]){
     const F=frame(x,z,angle)
     quad(penumbra,F(-.117,.012,-.132),F(.145,.012,-.132),F(.145,.012,.188),F(-.117,.012,.188))
     const point=(u,v)=>F((u-.5)*.234,.021+.016*Math.abs(u-.59)+.047*pow(u*v,3),(.5-v)*.31)
     for(let j=0;j<8;j++)for(let i=0;i<8;i++){
       const u=i/8,v=j/8
       quad(parchment,point(u,v),point(u+.125,v),point(u+.125,v+.125),point(u,v+.125),u,v,.125,.125)
     }
   }
 }
 for(const [m,q] of batches){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(q.p,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(q.uv,2))
    if(q.pivots)g.setAttribute('pivot',new T.Float32BufferAttribute(q.pivots,4))
    g.computeVertexNormals()
    vault.add(new T.Mesh(g,m))
 }
 const embers=new T.BufferGeometry()
 const a=new Float32Array(800*3)
 for(let j=0;j<a.length;j+=3){
   a[j]=(rnd()-.5)*7.3;a[j+1]=.23+5.55*rnd();a[j+2]=(rnd()-.5)*35
 }
 embers.setAttribute('position',new T.BufferAttribute(a,3))
 const motes=new T.Points(embers,new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time:clock},
   vertexShader:`uniform float time; varying float brightness;
    void main(){
      vec3 v=position;
      v.x+=.18*sin(time*.56+v.z);
      v.y+=.17*cos(time*.67+v.x*5.);
      vec4 p=modelViewMatrix*vec4(v,1.);
      gl_Position=projectionMatrix*p;
      gl_PointSize=clamp(22./max(.1,-p.z),1.,10.);
      brightness=pow(abs(sin(position.z*58.+time*.53)),9.)*smoothstep(1.,2.,-p.z);
    }`,
   fragmentShader:`varying float brightness;
    void main(){gl_FragColor=vec4(${lampColor}*brightness*(1.-smoothstep(.04,.48,length(gl_PointCoord-.5))),.78);}`
 }))
 vault.add(motes)
 if(dungeon){
   const drops=[]
   for(const z of [12,4,-4,-12]){
     const drop=new T.Mesh(new T.SphereGeometry(.012,7,6),flame)
     drop.scale.y=3.1
     drop.position.set(Math.sign(z)*.93,0,z-1.3)
     vault.add(drop)
     drops.push([z,drop])
   }
   updates.push(time=>{
    for(const [z,drop] of drops){
     const fall=((time+z*.393+28)%2.8)-1.65
     drop.visible=fall>0
     drop.position.y=6.49-4.91*fall*fall
    }
   })
 }
 if(stars){
   const sky=new T.BufferGeometry(),points=[]
   for(let i=0;i<1648;i++){
    const x=rnd()*7.2-3.6,z=rnd()*31-15.5
    const h=profile(Math.min(Math.abs(x),Math.abs(z-(Math.floor(z/8)*8+4))))
    points.push(x,h-.11,z)
   }
   sky.setAttribute('position',new T.Float32BufferAttribute(points,3))
   const luminaries=new T.Points(sky,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time:clock},
    vertexShader:`uniform float time; varying float intensity;
     void main(){
       vec4 p=modelViewMatrix*vec4(position,1.);
       gl_Position=projectionMatrix*p;
       intensity=.14+pow(abs(sin(.83*time+position.z*176.4)),8.);
       gl_PointSize=clamp(54.*intensity/max(1.,-p.z),1.,4.);
     }`,
    fragmentShader:`varying float intensity;
     void main(){
       float d=length(gl_PointCoord-.5);
       gl_FragColor=vec4(vec3(.62,.81,1.3)*intensity*(1.-smoothstep(.0,.46,d)),1.);
     }`
   }))
   vault.add(luminaries)
 }
 updates.push(t=>clock.value=t)
}
