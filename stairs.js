import {portraits} from './portraits.js'
import {ageOak,metalwork,runner} from './artisan.js'
// The Grand Staircase. Surface tests and architectural geometry use the same
// centre lines and landing heights. Local coordinates are relative to (-9,40,15).
export function staircase({T,scene,updates,floors,barriers,materials,frame,box,rod,lathe,quad,tri,arcade,lancet,ring,clockface,group,flush,motion}){
  const F=frame(-9,15)
  const {stone,trim,roof,dark,glass}=materials
  const {sin,cos,PI,abs,hypot,min,max}=Math,tau=PI*2
  const mat=(color,emissive,metalness=0)=>new T.MeshStandardMaterial({color,emissive,metalness,roughness:.55})
  const walnut=mat(0x665e51,0x000000), mahogany=mat(0x91816a,0x000000)
  const gold=mat(0xc2aa7b,0x17130d,.55), brass=mat(0x968364,0x0e0c09,.55)
  const carpet=mat(0x354652,0x050709), ebony=mat(0x383632,0x000000)
  const candle=new T.MeshBasicMaterial({color:new T.Color(5.6,2.45,.65)})
  const cream=mat(0xc6bda4,0x0f0f0e)
  ageOak(walnut,mahogany,ebony)
  metalwork(brass,gold)
  runner(carpet)
  const bone=trim.clone()
  bone.color.set(0xbcb5a5)
  bone.roughness=.78
  const wall=stone.clone()
  wall.emissive.set(0x0b0e10)
  wall.color.set(0xb8ae99)
  // Warm pools around the twelve sconces on each storey. The falloff follows
  // the radius of the tower so it reaches the projecting picture mouldings.
  const gilded=mat(0xd4ab6a,0x362717,.45)
  metalwork(gilded)
  // Assign the radius, remaining wax and brightness of each wall lamp
  // once. The same table drives the model and its pool on the masonry.
  const wicks=Array.from({length:72},(_,k)=>{
    const j=k%12,floor=Math.floor(k/12)
    if(j===6||(!j&&!floor)||(k*19+5)%23<6)return 0
    return .14+1.61*(.5+.5*sin(k*7.6+.3))**2
  })
  for(const m of [gilded,wall,mahogany,walnut,brass,bone,cream,gold]){
    m.customProgramCacheKey=()=>'torch-illumination'
    m.onBeforeCompile=shader=>{
      const varying='varying vec3 vChamber;\n'
      shader.vertexShader=varying+shader.vertexShader.replace('#include <project_vertex>',`
        vChamber=(modelMatrix*vec4(transformed,1.)).xyz-vec3(-9.,40.,15.);
        #include <project_vertex>
      `)
      shader.fragmentShader=varying+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 q=vChamber;
        float t=atan(q.x,q.z);
        const float wickPower[72]=float[72](${wicks.map(w=>w.toFixed(3)).join(',')});
        int tier=int(clamp(floor((q.y-.50)/5.54),0.,5.));
        int bay=int(mod(floor(t/.523599),12.));
        float flame=wickPower[tier*12+bay];
        float s=mod(t,.523599)-.261799;
        vec3 L=vec3(10.88*sin(t-s),q.y-mod(q.y-.50,5.54)+2.78,10.88*cos(t-s))-q;
        float d=length(L);
        vec3 N=normal*mat3(viewMatrix);
        float illuminance=(.28+.72*max(0.,dot(N,normalize(L))))/(.72+d*d);
        float amb=1.-smoothstep(.5,5.5,d);
        outgoingLight+=vec3(1.23,.57,.195)*diffuseColor.rgb*3.82*flame*amb*illuminance;
        float plume=mod(q.y-.50,5.54)-2.78;
        float ash=1.-smoothstep(.06,.24+.22*max(0.,plume),abs(s*10.88+.041*sin(q.y*6.)));
        outgoingLight*=1.-.52*ash*smoothstep(.25,.85,plume)*(1.-smoothstep(.8,2.8,plume))*smoothstep(10.3,11.,length(q.xz));
        #include <opaque_fragment>
      `)
    }
  }
  let seed=3619
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const flat=(m,F,x,y,z,w,h)=>{
    quad(m,F.p(x-w/2,y-h/2,z),F.p(x+w/2,y-h/2,z),F.p(x+w/2,y+h/2,z),F.p(x-w/2,y+h/2,z),1,1)
  }
  const lamp=(F,y,s=1,power=1)=>{
    lathe(brass,F,8,[[.16*s,y],[.08*s,y+.11*s],[.14*s,y+.22*s],[.12*s,y+.26*s]])
    lathe(cream,F,8,[[.075*s,y+.25*s],[.075*s,y+.56*s],[0,y+.56*s]])
    if(power)lathe(candle,F,6,[[0,y+.56*s],[.071*s,y+.63*s],[0,y+(.68+.23*power)*s]])
    else lathe(ebony,F,4,[[.014*s,y+.56*s],[.009*s,y+.63*s]])
  }
  // Two courses of split stairs, each joining over the entrance before
  // climbing back up the nave. The top balcony faces the orrery.
  const runs=[]
  function rail(F,x,z,X,Z,y,Y,spacing=.38){
    const len=hypot(x-X,z-Z)
    if(len<.2)return
    const n=Math.ceil(len/spacing)
    rod(walnut,F.p(x,y+.98,z),F.p(X,Y+.98,Z),.098,.098,6)
    rod(gold,F.p(x,y+1.05,z),F.p(X,Y+1.05,Z),.045,.045,6)
    rod(brass,F.p(x,y+.17,z),F.p(X,Y+.17,Z),.061,.061,4)
    for(let i=0;i<=n;i++){
      const u=i/n,b=F.child(x+(X-x)*u,z+(Z-z)*u)
      const h=y+(Y-y)*u
      if(!i||i===n){
        box(walnut,b,0,h-.07,0,.24,1.2,.24)
        box(gold,b,0,h+.97,0,.27,.09,.28)
        lathe(gold,b,6,[[.07,h+1.13],[.136,h+1.22],[0,h+1.43]])
      }else{
        lathe(bone,b,8,[[.094,h+.09],[.103,h+.24],[.066,h+.27],[.096,h+.46],[.052,h+.74],[.092,h+.79],[.092,h+.96]])
        box(bone,b,0,h+.06,0,.19,.16,.19)
        lathe(brass,b,4,[[.095,h+.43],[.11,h+.46],[.088,h+.49]])
      }
    }
  }
  // The lip of each tread has a different profile. A shallow central dish
  // wears into the limestone and flakes break away at the exposed sides.
  function nosing(B,h,z,w,d){
    const n=28,front=z+d/2,back=z-d/2
    const profile=u=>{
      const x=(u-.5)*w
      const dish=.009*(1-Math.pow(Math.abs(u-.5)*2,2))
      const chip=.003+rand()*.003+(rand()<.105?.024*rand():0)
      return [B.p(x,h,back),B.p(x,h-dish,front-.029-chip),
        B.p(x,h-dish-.008-chip*.44,front-.008-chip),
        B.p(x,h-.032-chip*.68,front-chip*.62),B.p(x,h-.092,front),B.p(x,h-.092,back)]
    }
    let a=profile(0)
    for(let i=0;i<n;i++){
      const b=profile((i+1)/n)
      for(let j=0;j<5;j++)quad(bone,a[j+1],b[j+1],b[j],a[j],w/n,j===0?d:.028,i*w/n,h-j*.028)
      if(!i||i===n-1){
        const edge=i===0?a:b
        for(let j=1;j<5;j++)tri(bone,edge[0],edge[i?j:j+1],edge[i?j+1:j])
      }
      a=b
    }
  }
  function flight(x,z,X,Z,y,Y,w=3.1){
    const len=hypot(X-x,Z-z),dx=(X-x)/len,dz=(Z-z)/len
    // The stairs climb toward local negative Z.
    const B=F.child(x,z,Math.atan2(-dx,-dz))
    const n=Math.round((Y-y)/.17),d=len/n,r=(Y-y)/n
    const carpetWidth=w*.62
    for(let i=0;i<n;i++){
      const u=-d*(i+.5),h=y+(i+1)*r
      box(bone,B,0,h-r-.29,u,w,r+.28,d+.01)
      nosing(B,h,u,w+.055,d+.056)
      box(carpet,B,0,h-r-.01,u+.021,carpetWidth,r+.028,d+.026)
      for(const s of [-1,1])box(gold,B,s*carpetWidth*.45,h-r-.013,u+.025,.037,r+.038,d+.037)
      rod(brass,B.p(-carpetWidth*.55,h+.054,u-d*.45),B.p(carpetWidth*.55,h+.054,u-d*.45),.022,.022,6)
    }
    for(const s of [-1,1]){
      const x=s*(w/2-.064)
      rod(walnut,B.p(x,y-.26,0),B.p(x,Y-.26,-len),.24,.24,6)
      rod(bone,B.p(x,y-.26,0),B.p(x,Y-.26,-len),.255,.255,4)
      rail(B,x,0,x,-len,y+.07,Y+.07)
    }
    runs.push((u,v)=>{
      const t=(u-x)*dx+(v-z)*dz
      if(t<-.29||t>len+.29||abs((u-x)*dz-(v-z)*dx)>w/2-.29)return
      return y+(Y-y)*max(0,min(1,t/len))
    })
  }
  function landing(x,z,y,w,d,edges){
    const B=F.child(x,z)
    box(walnut,B,0,y-.54,0,w,.52,d)
    box(brass,B,0,y-.28,0,w+.06,.069,d+.06)
    box(mahogany,B,0,y-.14,0,w,.14,d)
    box(carpet,B,0,y,0,w-.62,.018,d-.62)
    for(let edge of edges){
      const horizontal=(edge==='N'||edge==='S')
      const g=B.child(0,0,{N:PI,W:-PI/2,E:PI/2,S:0}[edge])
      const a=(horizontal?w:d)/2-.064,b=(horizontal?d:w)/2-.064
      rail(g,-a,b,a,b,y,y)
    }
    runs.push((u,v)=>abs(u-x)<=w/2-.27&&abs(v-z)<=d/2-.27?y:undefined)
  }
  for(let cycle=0;cycle<2;cycle++){
    const y=cycle*11.9
    flight(0,cycle?3.65:6.4,0,-3.65,y,y+5.2,3.4)
    landing(0,-5.3,y+5.2,3.4,3.3,'N')
    for(const s of [-1,1]){
      flight(s*1.7,-5.3,s*4.7,-5.3,y+5.2,y+6.7)
      landing(s*6.2,-5.3,y+6.7,3,3.3,s===1?'NE':'NW')
      flight(s*6.2,-3.65,s*6.2,3.65,y+6.7,y+10.4,3)
      landing(s*6.2,5.3,y+10.4,3,3.3,s===1?'SE':'SW')
      flight(s*4.7,5.3,s*1.7,5.3,y+10.4,y+11.9)
    }
    landing(0,5.3,y+11.9,3.4,3.3,'S')
  }
  function floor(x,z,feet=40) {
    const u=x+9,v=z-15
    if(abs(u)>8||abs(v)>7.2)return
    let best=0,d=Infinity
    for(const run of runs){
      const y=run(u,v)
      if(y!=null&&abs(40+y-feet)<d){d=abs(40+y-feet);best=y}
    }
    if(feet<40.19&&best>.5)return 40
    return best+40
  }
  floors.push(floor)
  barriers.push((x,z,y)=>{
    const u=abs(x+9),v=z-15,r=hypot(u,v)
    if(r>14.32)return false
    if(v>9.4&&u<1.71)return false
    if(r>10.14&&r<(v>10?13.95:13.46))return true
    if(y>68.8&&r<11.26)return false
    if(v< -8.71&&u<3.6)return true
    if(y<40.21&&v>1.4&&v<6.39&&u<1.93&&u>1.39)return true
    if(y<40.11&&v>1.4&&v<6.0&&u<=1.39)return true
    return false
  })
  // A revolving final flight docks against the arc of the dormitory landing.
  // Keep the railing, treads and carpet in one group about the bronze pivot.
  const span=9.35, pivot=3.65, reach=PI/6, top=29.2
  flush(group)
  flight(0,pivot,0,pivot-span,23.8,top,2.40)
  runs.pop()
  const swivel=new T.Group()
  swivel.name='The enchanted stair'
  group.add(swivel);swivel.position.set(...F.p(0,23.8,pivot))
  const timber=new T.Group()
  timber.position.copy(swivel.position).multiplyScalar(-1)
  swivel.add(timber)
  flush(timber)
  timber.children.forEach(mesh=>mesh.castShadow=false)
  const foot=F.child(0,pivot)
  lathe(brass,foot,36,[[.8,23.07],[1.36,23.47],[1.38,23.65],[1.31,23.8],[0,23.8]])
  lathe(gold,foot,36,[[1.34,23.81],[1.25,23.81]])
  const arc=u=>Math.min(-3.12,pivot-Math.sqrt(Math.max(0,span*span-u*u))+Math.max(0,Math.abs(u)-5.62)*1.83)
  const point=(u,z,h=top)=>F.p(u,h,z)
  for(let i=0;i<80;i++){
    const u=-8+i*.2,U=u+.2
    const outline=k=>Math.max(-8.07,-Math.sqrt(110-k*k))
    const f=arc(u),g=arc(U),a=outline(u),b=outline(U)
    quad(mahogany,point(u,f),point(U,g),point(U,b),point(u,a),.2,f-a)
    quad(walnut,point(u,f,top-.49),point(U,g,top-.49),point(U,g),point(u,f),.2,.5)
    quad(gold,point(u,f+.015,top-.16),point(U,g+.015,top-.16),point(U,g+.015,top-.09),point(u,f+.015,top-.09),.2,.08)
    quad(walnut,point(u,a,top-.49),point(U,b,top-.49),point(U,g,top-.49),point(u,f,top-.49),.2,f-a)
    if(i%2===0)rod(brass,point(u,f),point(u,a),.015,.015,4)
  }
  rail(F,-2.98,arc(-2.98),0,arc(0),top,top)
  rail(F,0,arc(0),2.98,arc(2.98),top,top)
  for(const s of [-1,1]){
    for(const u of [2.98,5.5]){
      const B=F.child(s*u,arc(u)-.04)
      box(walnut,B,0,top,0,.19,1.38,.19)
      lamp(B,top+1.34,1.25)
    }
    box(carpet,F,s*5.97,top+.005,-4.85,3.24,.028,3.39)
    for(let k=0;k<3;k++){
      const r=.58+k*.21,B=F.child(4.16*s,-4.86)
      lathe(gold,B,28,[[r,top+.05],[r-.045,top+.05]])
    }
  }
  let angle=-reach,previous=angle
  function offset(u,v,theta=angle){
    const c=cos(theta),s=sin(theta)
    return [(pivot-v)*c-u*s,u*c+(pivot-v)*s]
  }
  motion.span=span
  motion.tick=(seconds,p,feet,walk)=>{
    const half=seconds%16,step=Math.min(1,Math.max(0,((half%8)-3.5)/4.5))
    previous=angle
    angle=(half<8?-1:1)*reach*cos(step*PI)
    motion.docked=step===0
    motion.angle=angle
    swivel.rotation.y=angle
    if(!walk||feet<63.76||feet>69.21||Math.abs(angle-previous)<1e-8)return
    const u=p.x+9,v=p.z-15
    const [t,lateral]=offset(u,v,previous)
    if(t<.04||t>=span||Math.abs(lateral)>.99||
       Math.abs(63.8+t/span*5.4-feet)>.29)return
    // Rotate the passenger in the same frame as the physical staircase.
    const a=angle-previous
    p.x=-9+u*cos(a)+(v-pivot)*sin(a)
    p.z=15+pivot-u*sin(a)+(v-pivot)*cos(a)
    return a
  }
  motion.tick(0,null,0,false)
  floors.unshift((x,z,Y)=>{
    if(Y<63.35||Y>77)return
    const u=x+9,v=z-15,a=abs(u),r=hypot(u,v)
    if(r>11.25)return
    if(Y>=68.75){
     if(a>=3.78&&a<10.15&&v>=-3.32&&v<=6.4)return 69.2
     if(v>=-7.85&&v<=arc(u)+.035&&a<=7.92)return 69.2
    }
    const [t,side]=offset(u,v)
    if(t<-.19||t>span+.08||abs(side)>.95)return
    if(!motion.docked&&t>span-.54)return
    return 63.8+5.4*Math.max(0,Math.min(1,t/span))
  })
  const glints=new T.BufferGeometry(),num=116,coords=new Float32Array(num*3)
  glints.setAttribute('position',new T.BufferAttribute(coords,3))
  const sparks=new T.Points(glints,new T.PointsMaterial({size:.031,transparent:true,blending:T.AdditiveBlending,depthWrite:false,color:new T.Color(1.3,1.42,1.78)}))
  sparks.frustumCulled=false;swivel.add(sparks)
  updates.push(t=>{
    for(let i=0;i<num;i++){
      const k=(i/num+.051*t)%1
      coords.set([(i%2?1:-1)*(1.14+.19*sin(2.1*t+i*17)),5.4*k+.33+.48*sin(t+i*14),-k*span],i*3)
    }
    glints.attributes.position.needsUpdate=true
    sparks.material.opacity=motion.docked?.12:.83
  })
  // Painted views of the loch. Each frame has independently layered mountains,
  // atmospherics, a sun, shores, islands, highland pines and narrow reflections.
  function painting(index) {
    const canvas=document.createElement('canvas')
    canvas.width=384;canvas.height=448
    const g=canvas.getContext('2d')
    const [sky,sun,edge,stone,black]=[
      ['#35566b','#edbb87','#f3da9e','#804637','#2e1716'],
      ['#273447','#97bbc5','#ffeaaa','#385564','#152421'],
      ['#4c3742','#d88352','#fdda86','#4e3131','#220f15'],
      ['#23273d','#78929d','#f2d5b1','#2c394e','#10131c']
    ][index%4]
    const skyColor=g.createLinearGradient(0,0,0,448)
    for(const [a,c] of [[0,sky],[.57,sun],[.68,sun],[1,sky]])skyColor.addColorStop(a,c)
    g.fillStyle=skyColor;g.fillRect(0,0,384,448)
    const x=72+rand()*232,y=85+rand()*106,r=15+rand()*18
    g.fillStyle=edge;g.beginPath();g.arc(x,y,r,0,tau);g.fill()
    for(let i=0;i<135;i++){
      g.globalAlpha=rand()*.19
      g.fillRect(rand()*384,rand()*214,10+rand()*134,rand()*5)
    }
    for(let j=0;j<4;j++){
      g.globalAlpha=.33+j*.18
      g.fillStyle=stone;g.beginPath();g.moveTo(0,284)
      let k=0
      const phase=rand()*tau
      for(let i=0;i<=384;i+=3){
        k=.86*k+(rand()-.5)*16
        g.lineTo(i,173+j*24+k+31*sin(i*.024+phase)+12*sin(i*.056+phase))
      }
      g.lineTo(384,284);g.closePath();g.fill()
    }
    for(let i=0;i<330;i++){
      g.globalAlpha=rand()*.48;g.fillStyle=i%2?edge:sky
      g.fillRect(i%4===0?x+(rand()-.5)*42:rand()*384,284+rand()*120,rand()*38,rand()*3)
    }
    g.globalAlpha=1;g.fillStyle=black
    for(let i=0;i<112;i++){
      const x=rand()*384,rel=abs(x-192)/192
      const y=424-rel*rel*141+rand()*34,h=13+rand()*(17+rel**6*220)
      g.fillRect(x,y,8,450-y)
      for(let j=0;j<4;j++){
        const t=y-h+j*h*.18,w=h*(.065+.023*j)
        g.beginPath();g.moveTo(x,t);g.lineTo(x-w,t+.45*h);g.lineTo(x+w,t+.45*h);g.fill()
      }
    }
    for(let i=0;i<13500;i++){
      g.globalAlpha=.095*rand();g.fillStyle=i%2?black:edge
      g.fillRect(rand()*384,rand()*448,3+rand()*4,1+rand()*4)
    }
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
    return new T.MeshBasicMaterial({map,color:0xbac4c6})
  }
  const collection=Array.from({length:12},(_,i)=>painting(i))
  const faces=portraits(T)
  let placement=7
  const mounted=[]
  function frameArt(B,x,h,w,H){
    const alpha=placement%4===0?.049*sin(placement*4.19):.009*cos(placement*3.67)
    const mount=B
    B={...mount,p:(u,y,z=0)=>mount.p(x+(u-x)*cos(alpha)-(y-h)*sin(alpha),h+(u-x)*sin(alpha)+(y-h)*cos(alpha),z)}
    const pt=new T.Vector3(...B.p(x,h,.2))
    const options=(++placement%6===0||w/H>1.19)?collection:faces
    const nearest=options.map((m,i)=>({m,d:mounted.reduce((d,e)=>e.m===m?min(d,e.pt.distanceToSquared(pt)):d,500)+.1*((i*17+placement*11)%29)}))
    const m=nearest.sort((a,b)=>b.d-a.d)[0].m
    mounted.push({m,pt})
    box(ebony,B,x-w*.01,h-H*.5-.16,.071,w+.43,H+.36,.23)
    flat(m,B,x,h,.201,w,H)
    for(const s of [-1,1]){
      box(brass,B,x+s*(w*.5+.074),h-H*.5-.15,.19,.16,H+.29,.16)
      box(gold,B,x+s*(w*.5+.03),h-H*.5-.09,.289,.061,H+.18,.06)
      box(brass,B,x,h+s*(H*.5+.074)-.08,.19,w+.29,.16,.16)
      box(gold,B,x,h+s*(H*.5+.03)-.03,.289,w+.18,.06,.06)
      box(gilded,B,x+s*(w*.5+.134),h-H*.5-.145,.299,.035,H+.291,.054)
      box(gilded,B,x,h+s*(H*.5+.141)-.025,.299,w+.267,.053,.054)
      for(let u of [-1,1]){
        const X=x+s*(w*.5+.074),Y=h+u*(H*.5+.068)
        ring(gilded,B,X,Y,.354,.136,.076,12)
        ring(gold,B,X,Y,.352,.058,.058,8)
        for(let k=1;k<=3;k++){
          const r=.07/k**.5,d=.113+k*.078
          ring(gilded,B,X-s*d,Y,.346,r,.028,6)
          ring(gilded,B,X,Y-u*d,.346,r,.028,6)
        }
      }

    }
    box(cream,B,x,h-H*.5-.185,.32,w*.37,.12,.012)
  }
  const floorStone=trim.clone()
  floorStone.color.set(0x96948a)
  // The vestibule meets the outside arch directly. A broad carpet crosses
  // the mosaic and ends exactly at the first tread.
  lathe(floorStone,F,28,[[11.8,.04],[0,.04]])
  for(const r of [7.4,7.64,8.8,9.21])lathe(brass,F,56,[[r,.051],[r-.08,.051]])
  box(carpet,F,0,.055,10.63,2.77,.022,8.4)
  for(const s of [-1,1])box(gold,F,s*1.24,.078,10.63,.064,.013,8.4)
  for(let j=0;j<12;j++){
    const a=j*tau/12
    const B=F.child(10.96*sin(a),10.96*cos(a),a+PI)
    const w=10.96*Math.tan(PI/12)
    box(wall,B,0,j?-.1:5.15,-.21,2*w+.06,j?33.45:28.21,.42)
    box(walnut,B,w,0,0,.45,33.69,.68)
    box(brass,B,w,0,.35,.12,33.42,.067)
    for(let i=0;i<6;i++){
      const h=5.54*i
      if(!j&&!i)continue
      box(walnut,B,0,h,.11,2*w,.38,.37)
      box(mahogany,B,0,h+.31,.21,2*w,.12,.33)
      box(gold,B,0,h+.33,.39,2*w,.04,.05)
      if(j===6)continue
      if((i+j)%4===0){
        frameArt(B,-1.13,h+3.04,2.29,3.83)
        frameArt(B,1.31,h+1.91,1.63,1.52)
        frameArt(B,1.31,h+4.12,1.63,1.72)
      }else if((i+j)%3===0){
        for(const s of [-1,1])frameArt(B,s*1.22,h+2.92,1.8,3.24)
      }else frameArt(B,0,h+2.9,3.74-rand()*.77,3.16+rand()*.97)
      const L=B.child(w,.65)
      box(brass,L,0,h+2.18,-.25,.17,.13,.84)
      const wick=wicks[i*12+j]
      lamp(L,h+2.31,.89+.32*wick,wick)
    }
  }
  // Recessed gothic paneling on the outer faces of the two sleeping galleries.
  // Scrollwork, sills and narrow reliquaries break up the underside of the deck.
  for(const side of [-1,1]){
    const W=F.child(side*3.8,1.56,-side*PI/2)
    for(const y of [29.02,29.24,32.79]){
      box(walnut,W,0,y,.061,9.54,.21,.23)
      box(brass,W,0,y+.136,.189,9.54,.043,.05)
    }
    for(let i=-2;i<=2;i++){
      const P=W.child(i*1.83,.013)
      box(ebony,P,0,29.42,.02,1.49,2.13,.064)
      for(const s of [-1,1]){
        box(mahogany,P,.77*s,29.3,.096,.158,2.41,.15)
        box(bone,P,.78*s,29.38,.125,.207,.31,.194)
        for(let j=0;j<6;j++){
          const h=j/6,k=(j+1)/6
          const a=t=>P.p(s*.736*(1.-t*t),31.44+t*1.2,.133)
          rod(bone,a(h),a(k),.089,.088,6)
        }
      }
      ring(brass,P,0,31.7,.175,.36,.039,24)
      for(let j=0;j<8;j++){
        const a=j*PI*.25
        ring(gold,P,.17*cos(a),31.7+.17*sin(a),.18,.148,.022,12)
      }
      if(i%2){
        box(brass,P,0,30.1,.21,.18,.14,.43)
        lamp(P.child(0,.39),30.22,1.07)
      }else frameArt(P,0,30.51,.92,1.33)
      lathe(brass,P.child(-.87,.17),6,[[.019,28.26],[.124,28.63],[.068,28.78],[.188,29.1]])
    }
  }
  // Pinpoints of light collect along the stair before each turn, then unfurl.
  const curl=new T.BufferGeometry()
  const field=new T.BufferAttribute(new Float32Array(304*3),3)
  curl.setAttribute('position',field)
  const dust=new T.Points(curl,new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{heightPx:{value:860},power:{value:0}},
    vertexShader:`uniform float heightPx; varying float strength;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        float i=float(gl_VertexID);
        strength=.19+.81*pow(abs(cos(i*3.817)),4.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(heightPx*(.027+.089*strength)/max(1.,-p.z),1.,40.);
      }`,
    fragmentShader:`uniform float power;varying float strength;
      void main(){
        float r=length(gl_PointCoord-.5);
        float aura=pow(max(0.,1.-2.*r),3.);
        gl_FragColor=vec4(vec3(.47,.81,1.34)*strength*power*(1.3*aura+4.*exp(-320.*r*r)),1.);
      }`
  }))
  dust.frustumCulled=false;swivel.add(dust)
  updates.push(t=>{
    if(!group.visible)return
    for(let i=0;i<304;i++){
      const k=(i/304+t*.094)%1
      const a=k*22.+t*1.7+i%3
      const r=.066+.34*sin(k*PI)**2
      field.setXYZ(i,(i%2?1:-1)*(1.15+r*cos(a)),5.4*k+.82+r*sin(a)+.37*sin(5*k+t),-span*k)
    }
    field.needsUpdate=true
    dust.material.uniforms.heightPx.value=typeof innerHeight==='number'?innerHeight:960
    dust.material.uniforms.power.value=.12+.93*(1.-(motion.angle/reach)**2)
  })
  // The northern chimney breast hides the masonry of a flanking turret.
  const hearth=F.child(0,-9.43)
  box(wall,hearth,0,.02,-.74,6.88,11.36,1.5)
  box(ebony,hearth,0,.12,.044,4.79,3.54,.21)
  for(const s of [-1,1]){
    box(trim,hearth,s*2.47,.02,.21,.78,3.68,.66)
    box(gold,hearth,s*2.47,.24,.5,.23,3.44,.23)
    for(const h of [.18,3.29])box(cream,hearth,s*2.47,h,.33,.94,.23,.8)
    for(let j=0;j<3;j++)lamp(hearth.child(s*(1.44+j*.51),.41),4.02,1.8-j*.27)
  }
  box(cream,hearth,0,3.53,.21,6.48,.53,1.11)
  box(gold,hearth,0,3.97,.21,6.67,.11,1.19)
  box(ebony,hearth,0,.09,.48,5.25,.32,1.16)
  for(let j=0;j<11;j++){
    const B=hearth.child((j-5)*.337,.62+.14*rand())
    const h=.86+rand()*.94
    lathe(candle,B,5,[[.18,.41],[.26,.71],[.09,h],[0,h+.28]])
    box(ebony,B,0,.4,.33,.058,.62,.058)
  }
  frameArt(hearth,0,7.74,3.90,5.56)
  for(const s of [-1,1]){
   const B=hearth.child(s*2.54,.58)
   box(brass,B,0,7.13,-.21,.09,.148,.69)
   lamp(B,7.19,1.6)
   lathe(brass,B,8,[[.05,7.1],[.31,7.48],[.29,7.53],[.026,7.54]])
  }
  // Above the hearth, an astronomical clock occupies the chimney breast.
  // Its weight swings in the recess below a pair of gilt chapter rings.
  box(wall,hearth,0,11.32,-.6,5.79,22.13,1.23)
  box(ebony,hearth,0,11.51,.064,5.21,19.3,.2)
  for(const h of [11.14,30.53]){
    box(bone,hearth,0,h,.21,6.33,.39,1.18)
    for(let i=-13;i<=13;i++){
      const x=i*.22
      box(walnut,hearth,x,h+.025,.804,.18,.327,.042)
      ring(gilded,hearth,x,h+.195,.84,.084,.023,8)
    }
    for(let y of [h-.015,h+.323])box(gilded,hearth,0,y,.832,6.38,.058,.045)
  }
  for(const s of [-1,1]){
    box(mahogany,hearth,2.55*s,11.49,.18,.38,19.06,.51)
    box(gold,hearth,2.55*s,11.54,.44,.11,19.05,.09)
    for(let k=0;k<3;k++){
      const x=s*(1.68+.21*k)
      rod(brass,hearth.p(x,11.53,.36),hearth.p(x,30.5,.36),.043)
      lathe(gold,hearth.child(x,.36),8,[[.073,12.1+k],[.17,12.27+k],[.17,13.28+k],[.07,13.43+k]])
    }
  }
  const dial=21.96
  ring(brass,hearth,0,dial,.54,2.84,2.84,64)
  ring(ebony,hearth,0,dial,.56,2.64,2.64,64)
  for(const r of [2.75,2.54,2.03,1.03])ring(gold,hearth,0,dial,.59,r,.051,64)
  for(let j=0;j<60;j++){
    const a=j*tau/60,s=sin(a),c=cos(a)
    if(j%5===0){
      rod(gold,hearth.p(2.11*s,dial+2.11*c,.65),hearth.p(2.42*s,dial+2.42*c,.65),.054,.071,6)
      rod(brass,hearth.p(.24*s,dial+.24*c,.63),hearth.p(1.86*s,dial+1.86*c,.63),.11,.018,5)
      ring(candle,hearth,1.92*s,dial+1.92*c,.72,.057,.057,8)
    }else ring(gold,hearth,2.39*s,dial+2.39*c,.63,.037,.037,6)
  }
  for(const a of [-1.14,.74]){
    const r=a<0?1.66:2.45,s=sin(a),c=cos(a)
    rod(gold,hearth.p(-.47*s,dial-.47*c,.83),hearth.p(r*s,dial+r*c,.83),.071,.041)
    ring(gold,hearth,.72*r*s,dial+.72*r*c,.91,.15,.15,6)
  }
  ring(candle,hearth,0,dial,.99,.18,.18,16)
  const pendulum=new T.Group()
  pendulum.position.set(...hearth.p(0,19.47,.68))
  group.add(pendulum)
  function hung(geo,m,y,z){
    const part=new T.Mesh(geo,m)
    part.position.set(0,y,z)
    pendulum.add(part)
  }
  hung(new T.CylinderGeometry(.077,.077,6.06,8),brass,-3.03,0)
  hung(new T.TorusGeometry(.69,.11,8,36),gold,-6,0)
  hung(new T.TorusGeometry(.49,.043,6,36),gold,-6,0)
  hung(new T.IcosahedronGeometry(.29,1),candle,-6,0)
  for(let j=0;j<7;j++){
    const y=25.56+j*.59
    ring(gold,hearth,0,y,.26,.24,.046,16)
    ring(candle,hearth,sin(j*.52)*.12,y,.28,.091,.091,12)
  }
  const hearthLight=new T.PointLight(0xffb268,39,12,1.84)
  hearthLight.position.set(...F.p(0,2.21,-7.76));group.add(hearthLight)
  // The upper gallery and suspended brass chandeliers.
  lathe(ebony,F,24,[[0,33.05],[11.7,33.05]])
  const wheels=[[-3.46,0,7.72,.91],[3.46,0,9.07,.91],[0,8.1,27.7,1.45]]
  for(const [x,z,y,s] of wheels){
    const B=F.child(x,z)
    rod(brass,B.p(0,y+.12,0),B.p(0,33,0),.054)
    lathe(brass,B,20,[[s,y],[s,y+.25],[s-.13,y+.25],[s-.13,y],[s,y]])
    for(let i=0;i<12;i++){
      const L=B.child(0,0,i*tau/12)
      const power=x>0?([2,4,5,11].includes(i)?.58:0):i===1||i===8?0:1.21
      lamp(L.child(0,s-.06),y+.25,.79+.37*(.5+.5*cos(i*7.33+x)),power)
      if(i%3===0)rod(gold,L.p(0,y+.19,s),L.p(0,y+1.73*s,0),.041)
    }
  }
  // A gilded fan vault over the turning stair, with rose bosses and oak ribs.
  const vault=F.child(0,-.38)
  for(let j=0;j<24;j++){
    const beam=vault.child(0,0,j*tau/24)
    for(let k=0;k<4;k++){
      const p=t=>beam.p(0,32.82-.52*t*t,3.43*t)
      const a=k/4,b=(k+1)/4
      rod(walnut,p(a),p(b),.175,.17,7)
      rod(brass,p(a).map((n,l)=>l===1?n-.133:n),p(b).map((n,l)=>l===1?n-.133:n),.052,.042,6)
    }
  }
  for(let [r,h] of [[1.6,32.72],[2.55,32.53],[3.43,32.30]]){
    lathe(brass,vault,72,[[r-.15,h],[r,h-.19],[r+.13,h],[r,h+.18],[r-.15,h]])
    lathe(gold,vault,72,[[r-.04,h-.18],[r,h-.22],[r+.04,h-.18]])
  }
  lathe(gold,vault,32,[[0,32.01],[.6,32.54],[1.72,32.78],[1.5,33.02]])
  // Light the stone and frames between the dark bays. A pair of hanging
  // candle wheels casts warm sidelight across the relief of the balustrade.
  for(const [x,z,y] of wheels.slice(0,2)){
    const lamp=new T.PointLight(0xffb35c,43,11.6,1.85)
    lamp.position.set(-9+x,40+y+.89,15+z)
    group.add(lamp)
    updates.push(t=>{
     lamp.intensity=(x>0?9:69)*(1+.074*sin(t*12.17+x)+.098*sin(t*5.8+x))
    })
  }
  const landingGlow=new T.PointLight(0xffbf7d,42,14,1.86)
  landingGlow.position.set(-9,69,21.75);group.add(landingGlow)
  const mantle=new T.PointLight(0xffba69,47,11,1.88)
  mantle.position.set(-11.39,48.34,7.14);group.add(mantle)
  const lanterns=new T.PointLight(0xffdc9f,14,10,1.84)
  lanterns.position.set(-9,70.55,10.5);group.add(lanterns)
  const glow=new T.PointLight(0xa6cdea,62,23,1.82)
  glow.position.set(-3.85,56.26,22.05)
  group.add(glow)
  updates.push((t,dt,camera)=>{
    const p=camera.position
    group.visible=hypot(p.x+9,p.z-15)<50&&p.y<90
    if(!group.visible)return
    pendulum.rotation.z=.18*sin(t*1.28)
    hearthLight.intensity=36+3*sin(t*31)+5*sin(t*8)
  })
}
