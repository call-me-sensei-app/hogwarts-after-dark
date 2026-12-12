import {guardians} from './guardian.js'
// Lamp glass is batched by the remaining oil level. The same choices drive
// the spill and the broken specular highlights on the wet walk below.
export function wardPanes(T){
  const cold=new T.MeshStandardMaterial({color:0x283235,metalness:.35,roughness:.36})
  const tints=[0,.23,.55,1,1.56]
  const materials=tints.map((strength,i)=>{
    if(!i)return cold
    const color=new T.Color(2.13,.63+.094*i,.115+.048*i).multiplyScalar(strength)
    const m=new T.MeshBasicMaterial({color})
    m.onBeforeCompile=s=>{
      s.vertexShader='varying vec3 lampP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlampP=position;')
      s.fragmentShader='varying vec3 lampP;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float u=dot(lampP.xz,vec2(19.6,16.8));
        float v=lampP.y;
        float grime=.44+.23*sin(u+sin(v*11.))+.31*cos(v*4.9+u*.25);
        float glint=pow(.5+.5*cos(u*1.74+.22*sin(v*12.)),8.);
        diffuseColor.rgb*=.46+.85*grime+.33*glint;
      `)
    }
    return m
  })
  return power=>materials[tints.indexOf(power)]??cold
}
// The viaduct, forecourt and south gate. One non-indexed mesh per finish,
// with UVs in world metres, including the intrados of each pointed arch.
export function masonryKit({ scene, THREE:T, materials }) {
  const { stone, trim, glass } = materials
  const batches = new Map()
  const tau = 2 * Math.PI
  function face(m,a,b,c,d,uv){
    let g = batches.get(m)
    if (!g) { g = { p:[], uv:[] }; batches.set(m,g) }
    g.p.push(...a,...b,...c,...a,...c,...d)
    const [A,B,C,D] = uv
    g.uv.push(...A,...B,...C,...A,...C,...D)
  }
  // Horizontal prism with ends at y0 and y1
  function box(m,x,z,y0,y1,w,d){
    const l=x-w/2,r=x+w/2,n=z-d/2,s=z+d/2
    for (const y of [y0,y1]){
      const [a,b] = y===y1 ? [s,n] : [n,s]
      face(m,[l,y,a],[r,y,a],[r,y,b],[l,y,b],[[l,a],[r,a],[r,b],[l,b]])
    }
    const p=[[l,s],[r,s],[r,n],[l,n]]
    for(let j=0;j<4;j++){
      const [a,b]=p[j], [c,e]=p[(j+1)%4], u=j%2?-b:a, v=j%2?-e:c
      face(m,[a,y0,b],[c,y0,e],[c,y1,e],[a,y1,b],[[u,y0],[v,y0],[v,y1],[u,y1]])
    }
  }
  function drum(m,x,z,y0,y1,r,R=r,count=8,cap=false) {
    const f = Math.cos(Math.PI/count)
    for(let j=0;j<count;j++){
      function pt(k,y,rad){
        const a=tau*(k-.5)/count
        return [x+rad*Math.sin(a)/f,y,z+rad*Math.cos(a)/f]
      }
      const a=pt(j,y0,r),b=pt(j+1,y0,r),c=pt(j+1,y1,R),d=pt(j,y1,R)
      const span=2*Math.tan(Math.PI/count)*(r+R)*.5
      const u=j*span,v=u+span
      face(m,a,b,c,d,[[u,y0],[v,y0],[v,y1],[u,y1]])
      if(cap){
        const t=[x,y1,z], p=[x,y0,z]
        face(m,t,d,c,t,[t,d,c,t].map(q=>[q[0],q[2]]))
        face(m,p,b,a,p,[p,b,a,p].map(q=>[q[0],q[2]]))
      }
    }
  }
  // Two-centred arcs built with a common pair of compass points so the
  // stepped archivolts follow the voussoirs all the way to the keystone.
  function arch(x,z,alongZ, spring, radius,rise,depth,top,size=1,steps=10) {
    const off=(rise*rise-radius*radius)/(2*radius)
    const plane=(u,y,w)=>alongZ?[x-w,y,z+u]:[x+u,y,z+w]
    function point(j,extra) {
      const R=radius+off+extra
      const a=Math.acos(off/R)*(1-Math.abs(j)/steps)
      return [Math.sign(j)*(Math.cos(a)*R-off),spring+R*Math.sin(a)]
    }
    function course(mat, inner,outer,thickness,wall) {
      for(let i=-steps;i<steps;i++) {
        const a=point(i,inner), b=point(i+1,inner)
        const c=wall?[b[0],top]:point(i+1,outer), d=wall?[a[0],top]:point(i,outer)
        const p=thickness/2
        const f=(q,v)=>plane(q[0],q[1],v)
        face(mat,f(a,p),f(b,p),f(c,p),f(d,p),[a,b,c,d])
        face(mat,f(b,-p),f(a,-p),f(d,-p),f(c,-p),[b,a,d,c])
        face(mat,f(a,-p),f(b,-p),f(b,p),f(a,p),[[a[0],-p],[b[0],-p],[b[0],p],[a[0],p]])
        if(!wall) face(mat,f(d,p),f(c,p),f(c,-p),f(d,-p),[[d[0],p],[c[0],p],[c[0],-p],[d[0],-p]])
      }
    }
    if(top) course(stone,0,0,depth,true)
    course(trim,-.105*size,.35*size,depth+.34*size)
    course(stone,.35*size,.74*size,depth+.2*size)
    course(trim,.74*size,.89*size,depth+.47*size)
    // Cut individual wedge stones and leave an actual recessed joint. The
    // caps and their four chamfers catch the grazing light from the lake.
    if(size>.5)for(let i=-steps;i<steps;i++)for(const sign of [-1,1]) {
      const cap=i===0||i===-1
      const blocks=(a,b,w,d,m)=>{
        const outer=[point(i+.022,a),point(i+.978,a),point(i+.978,b),point(i+.022,b)]
        const inner=[point(i+.071,a+.045),point(i+.929,a+.045),point(i+.929,b-.045),point(i+.071,b-.045)]
        if(sign<0){outer.reverse();inner.reverse()}
        const rim=outer.map(q=>plane(q[0],q[1],sign*(depth/2+w*size)))
        const tip=inner.map(q=>plane(q[0],q[1],sign*(depth/2+d*size)))
        const color=cap||!((i+steps)%5)?trim:m
        const uv=[[.1,.1],[.8,.1],[.8,.36],[.1,.36]]
        face(color,...tip,uv)
        for(let j=0;j<4;j++){
          const k=(j+1)%4
          face(color,rim[j],rim[k],tip[k],tip[j],[outer[j],outer[k],inner[k],inner[j]])
        }
      }
      blocks(-.07*size,.33*size,.169,cap?.41:.244,trim)
      if(size>.9)blocks(.36*size,.70*size,.099,cap?.38:.196,stone)
    }
  }

  // The face of every leaf is creased about its spine. Use a small number
  // of batches, so the old growth can run over the top of the masonry.
  const ivy=[0x314125,0x4b5827,0x373d18,0x647239].map(color=>new T.MeshLambertMaterial({color,side:T.DoubleSide}))
  let seed=77
  function growth(x,y,z,alongZ,length,direction=1,radius=0) {
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    const surface=(u,v,w)=>{
      const q=radius?radius*Math.sin(u/radius):u
      const r=direction*(radius?(w+radius)*Math.cos(u/radius):w)
      return alongZ?[x+r,y+v,z+q]:[x+q,y+v,z+r]
    }
    for(let k=-3;k<=3;k++){
      const l=length*(.7+.3*rand())*(1-.146*Math.abs(k))
      const phase=rand()*tau
      for(let i=0;i<l;i+=.098){
        const u=k*.267+.19*Math.sin(i*2+phase)+.145*Math.sin(4*i)+rand()*.21
        const s=.095+(.06+rand()*.15)*(1-i/l)
        const t=.06+.128*rand(), tilt=(rand()-.5)*2.3
        const leaf=(a,b,h)=>surface(u+s*(a+b*tilt),-i+s*(b-a*tilt*.48),t+h*s)
        const uv=[[0,1],[0,0],[1,0],[1,1]]
        const A=leaf(0,-1.06,.6),B=leaf(0,.23,.37),C=leaf(0,.51,.04)
        const m=ivy[Math.floor(rand()*4)]
        face(m,A,leaf(-.71,-.04,.25),leaf(-.39,.57,0),B,uv)
        face(m,A,B,leaf(.39,.57,0),leaf(.71,-.04,.25),uv)
        if(i<.28)face(m,B,C,leaf(.34,.94,-.55),leaf(-.4,.9,-.48),uv)
      }
    }
  }
  function finish(name) {
    const root=new T.Group()
    root.name=name
    for(const [material,{p,uv}] of batches) {
      const geom=new T.BufferGeometry()
      geom.setAttribute('position',new T.Float32BufferAttribute(p,3))
      geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      geom.computeVertexNormals()
      const mesh=new T.Mesh(geom,material)
      mesh.castShadow=material!==glass&&!material.isMeshBasicMaterial
      mesh.receiveShadow=true
      root.add(mesh)
    }
    scene.add(root)
  }
  return {box,drum,arch,face,finish,tau,growth}
}

export function build(ctx) {
  const { scene, THREE:T, rect, circle, materials, updates } = ctx
  const { stone, trim, roof, dark, glass } = materials
  const {box,drum,arch,face,finish,tau,growth}=masonryKit(ctx)
  const wet=stone.clone()
  wet.roughness=.57
  wet.customProgramCacheKey=()=> 'lake-masonry'
  wet.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vLakePier;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vLakePier=position;')
    shader.fragmentShader='varying vec3 vLakePier;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 q=vLakePier;
      vec2 st=vec2(q.x+.92*q.z,q.y);
      float mineral=texture2D(map,st*.135).g;
      float grit=texture2D(map,st*.878).r;
      float band=.6*sin(q.x*1.7+sin(q.z*4.))+.52*sin(.41*q.z+.23*q.x)+.23*cos(q.z*9.+q.y);
      float edge=band+.94*mineral+grit;
      float soaked=1.-smoothstep(.5,2.7,q.y-edge);
      float moss=1.-smoothstep(.22,.62,q.y-edge);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.135,.066)*(.35+grit*1.25),.49*moss);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.42,.59,.53),soaked);
    `)
  }
  const span = 122/6, via = j=>72+span*j
  for(let i=0;i<6;i++) arch(22,via(i+.5),true,23.6,(span-4.6)/2,11.25,8.85,38.65,1.24,14)
  for(let i=0;i<=6;i++) {
    const z=via(i)
    box(wet,22,z,-8,38.8,8.85,4.6)
    box(trim,22,z,22.8,23.65,9.45,5.1)
    box(dark,22,z,22.6,22.95,9.38,4.9)
    box(wet,22,z,-4,2.5,10.05,5.6)
    for (const x of [17.55,26.45]){
      drum(wet,x,z,-7,2.4,2.48)
      drum(wet,x,z,2.4,3.1,2.62,2.15,8,true)
      drum(wet,x,z,3.1,16,2.09,1.76)
      drum(wet,x,z,1.28,1.5,2.52,2.52,8,true)
      drum(wet,x,z,3.08,3.3,2.25,2.14,8,true)
      drum(trim,x,z,15.9,16.56,1.9,1.63,8,true)
      drum(stone,x,z,16.56,28.45,1.6,1.45)
      drum(trim,x,z,28.45,29.04,1.61,1.39,8,true)
      drum(stone,x,z,29.04,37.98,1.38,1.31)
      drum(trim,x,z,37.98,39.27,1.33,1.84)
      drum(stone,x,z,39.27,40,1.82,1.82,8,true)
      const s=Math.sign(x-22)
      if(i>0&&i<6){
        growth(x,38.25,z,true,4.92+2.48*Math.sin(i*3.5+s),s,1.36)
        if(i%2)growth(x,16.28,z,true,5.42,s,1.91)
      }
    }
  }
  box(stone,22,133,38.6,39.97,9.65,122)
  box(trim,22,133,38.45,38.83,9.86,122)
  box(trim,22,133,39.5,40,10,122)
  for(const x of [17.45,26.55]){
    box(stone,x,133,40,41.02,.79,122)
    box(trim,x,133,40.97,41.19,1,122)
    box(trim,x,133,40,40.22,1.04,122)
    rect(x,133,.86,122)
  }
  box(stone,22,57,30,39.8,44,30)
  box(trim,22,57,39.5,40.04,44,30)
  for(const x of [7.8,36.2]){
    box(stone,x,71.5,40,41.04,15.6,.93)
    box(trim,x,71.5,41.04,41.26,15.7,1.08)
    rect(x,71.5,15.6,.96)
  }

  const brass=new T.MeshStandardMaterial({color:0xc59044,roughness:.43,metalness:.42})
  const shadow=new T.MeshStandardMaterial({color:0x262328,roughness:.77})
  const iron=new T.MeshStandardMaterial({color:0x463e39,roughness:.51,metalness:.47})
  const patina=new T.MeshStandardMaterial({color:0x43625d,roughness:.66,metalness:.27})
  // A circular shield boss on each spandrel. The scalloped ridge is built
  // by turning a variable-radius profile around its local face normal.
  function medallion(x,y,z,nx,nz,r,n=32){
    function p(a,d,w){return [x+r*(nx*w+nz*d*Math.cos(a)),y+r*d*Math.sin(a),z+r*(nz*w-nx*d*Math.cos(a))]}
    function band(m,outer,inner,w,W,lobes=0){
      const at=(j,d,h)=>p(tau*j/n,d*(1+lobes*Math.cos(4*tau*j/n)),h)
      for(let j=0;j<n;j++){
        face(m,at(j,outer,w),at(j+1,outer,w),at(j+1,inner,W),at(j,inner,W),[[0,0],[.15,0],[.15,.11],[0,.11]])
      }
    }
    band(trim,1,.952,-.01,.125)
    band(trim,.952,.843,.125,.185)
    band(iron,.843,.69,.185,.064)
    band(brass,.77,.703,.135,.174)
    band(shadow,.728,0,.075,.076)
    band(patina,.562,.45,.073,.166,.25)
    band(brass,.45,.405,.166,.095,.25)
    band(brass,.177,.082,.077,.23)
    band(brass,.082,0,.23,.264)
    for(let i=0;i<8;i++){
      const a=i*tau/8,l=i%2?.283:.496
      face(brass,p(a-.49,.113,.109),p(a,l,.121),p(a+.49,.113,.109),p(a,.082,.211),[[0,0],[.5,.5],[1,0],[.5,.1]])
    }
  }
  for(const s of [-1,1]){
    for(let i=0;i<6;i++)for(const d of [-1,1])
      medallion(22+4.425*s,35.58,via(i+.5)+d*5.72,s,0,1.54)
    for(let i=1;i<6;i++){
      const x=22+s*4.45,z=via(i)
      drum(trim,x,z,36.58,36.83,1.42,1.47,8,true)
      drum(trim,x,z,36.83,37.41,1.47,1.34,8,true)
      drum(trim,x,z,33.04,33.25,1.42,1.42,8,true)
      box(dark,x+s*1.36,z,29.19,32.95,.125,.827)
      box(trim,x+s*1.447,z,29.2,33.02,.089,.106)
      medallion(x+s*1.355,34.92,z,s,0,.91)
      for(const d of [-1,1]) {
        box(trim,x+s*1.35,z+d*.492,29.06,33.09,.21,.147)
        box(stone,x+s*1.21,z+d*.782,33.25,36.67,.17,.157)
      }
    }
  }
  // Paired plinths support the guardians at both ends of the bridge.
  for(const x of [17.45,26.55])for(const z of [76,187]){
    box(stone,x,z,38.89,40.51,1.98,2.33)
    box(trim,x,z,40.24,40.45,2.13,2.51)
    box(stone,x,z,40.45,41.81,1.861,2.22)
    box(trim,x,z,41.71,41.93,2.023,2.42)
    box(iron,x,z,41.93,42.08,1.91,2.28)
    medallion(x-Math.sign(x-22)*.931,41.08,z,-Math.sign(x-22),0,.545)
    rect(x,z,2.09,2.46)
  }
  guardians(ctx)
  const pane=wardPanes(T)
  const flames=[],strengths=[]
  const bridgeLamps=[]
  stone.userData.bridgeLamps=bridgeLamps
  function finial(x,z,y,s=1){
    drum(brass,x,z,y,y+.28*s,.11*s,.18*s)
    drum(brass,x,z,y+.28*s,y+.62*s,.18*s,.07*s)
    drum(brass,x,z,y+.62*s,y+1.38*s,.07*s,.001)
  }
  function lamp(x,z,y,s=1,power=1) {
    if(power>0){
      flames.push(x,y+1.81*s,z)
      strengths.push(power)
    }
    const part=(m,a,b,r,R=r)=>drum(m,x,z,y+a*s,y+b*s,r*s,R*s,6,true)
    part(iron,0,.28,.28,.14)
    part(brass,.042,.108,.273,.266)
    part(iron,.26,1.01,.119,.08)
    part(brass,.27,.35,.157,.151)
    part(brass,.83,.94,.155,.19)
    part(iron,.94,1.29,.135,.32)
    part(brass,1.28,1.37,.34,.32)
    part(pane(power),1.37,2.23,.245,.309)
    part(iron,1.455,1.477,.268,.268)
    part(iron,2.079,2.112,.313,.313)
    part(brass,2.113,2.131,.313,.313)
    part(iron,2.23,2.34,.389,.42)
    part(brass,2.291,2.314,.422,.423)
    part(iron,2.34,2.46,.42,.312)
    part(iron,2.46,2.85,.312,.076)
    part(brass,2.792,2.868,.107,.079)
    finial(x,z,y+2.83*s,.38*s)
    for(let j=0;j<6;j++){
      const a=tau*(j+.5)/6,sa=Math.sin(a),ca=Math.cos(a)
      const p=(d,h,w)=>[x+s*(d*sa+w*ca),y+h*s,z+s*(d*ca-w*sa)]
      for(let k=0;k<4;k++){
        const t=k*tau/4,v=t+tau/4
        const q=(b,d,h)=>p(d+.037*Math.sin(b),h,.037*Math.cos(b))
        face(iron,q(t,.281,1.34),q(v,.281,1.34),q(v,.359,2.24),q(t,.359,2.24),[[0,0],[.03,0],[.03,1],[0,1]])
      }
      for(const d of [1,-1]){
        // Hooked bronze leaves are riveted between the ribs.
        const uv=[[0,0],[1,0],[1,1],[0,1]]
        face(brass,p(.366,2.31,0),p(.385,2.25,d*.121),p(.38,2.112,0),p(.37,2.25,-d*.121),uv)
        face(brass,p(.271,1.36,0),p(.298,1.41,d*.093),p(.32,1.622,0),p(.291,1.41,-d*.093),uv)
        face(iron,p(.216,1.25,d*.027),p(.137,1.208,d*.02),p(.088,.55,d*.017),p(.15,.76,d*.02),uv)
      }
    }
  }
  function tower(x,z,r,h,base) {
    const e=40+h
    circle(x,z,r*1.07)
    drum(stone,x,z,base,40.55,r*1.16)
    drum(trim,x,z,40.55,41.27,r*1.2,r,8,true)
    drum(stone,x,z,41.27,e,r)
    drum(trim,x,z,41.23,41.57,r*1.058,r*1.04,8,true)
    drum(trim,x,z,42,42.19,r*1.038,r*1.024,8,true)
    drum(trim,x,z,e-7.15,e-6.92,r*1.044,r*1.076,8,true)
    drum(trim,x,z,e-6.69,e-6.36,r*1.06,r*1.06,8,true)
    drum(trim,x,z,e-1.87,e-.84,r,r*1.14)
    drum(stone,x,z,e-.84,e,r*1.14)
    drum(trim,x,z,e,e+.26,r*1.21,r*1.21,8,true)
    drum(roof,x,z,e+.26,e+1.34,r*1.28,r*.91,8,true)
    drum(roof,x,z,e+1.34,e+r*4.48,r*.91,.08)
    drum(roof,x,z,e+1.34,e+1.55,r*.975,r*.935,8,true)
    finial(x,z,e+r*4.47,1.22)
    for(let i=0;i<8;i++) {
      const u=i*tau/8,c=Math.cos(u),s=Math.sin(u)
      function panel(mat,w,y,h,t) {
        const points=[[-w,y],[w,y],[w,y+h],[0,y+h+1.39*w],[-w,y+h]]
        const f=points.map(([a,b])=>[x+(r+t)*s+a*c,b,z+(r+t)*c-a*s])
        face(mat,f[0],f[1],f[2],f[4],[points[0],points[1],points[2],points[4]])
        face(mat,f[4],f[2],f[3],f[4],[points[4],points[2],points[3],points[4]])
      }
      panel(trim,r*.289,e-6.3,2.96,.035)
      panel(shadow,r*.209,e-6.17,2.73,.066)
      const occupancy=(i+(z>100?3:0)+(x>22?6:0))%8
      panel(pane([.55,0,1,0,0,.23,0,.55][occupancy]),r*.137,e-6.01,2.40,.089)
      box(iron,x+(r+.102)*s,z+(r+.102)*c,e-6.11,e-3.26,.068,.068)
      const a=u+Math.PI/8,X=x+1.08*r*Math.sin(a),Z=z+1.08*r*Math.cos(a)
      if(i%2===0)medallion(x+r*s,e-8.56,z+r*c,s,c,r*.378,24)
      drum(trim,X,Z,41.16,e-1.1,.148,.148,5)
      drum(trim,X,Z,e-2.33,e-1.19,.159,.297,5)
      for(const y of [41.66,e-7.16,e-3.04]) {
        drum(trim,X,Z,y,y+.31,.242,.182,6,true)
        drum(patina,X,Z,y+.31,y+.391,.165,.179,6,true)
      }
    }
    growth(x,e-6.51,z,false,4.56,1,r+.12)
  }
  for (const x of [14.8,29.2]) {
    tower(x,71,2.27,15.2,28)
    tower(x,192,2.04,12.6,31)
  }
  arch(22,192,false,44.66,5.41,5.88,2.04,51.26,1.06)
  for(const x of [16.34,27.66]){
    box(stone,x,192,40,51.22,.52,2.2)
    box(trim,x,192,44.33,44.68,.82,2.61)
    box(trim,x,192,40,40.84,.84,2.67)
  }
  box(trim,22,192,51.21,51.57,12.81,2.66)
  for(let j=-4;j<5;j++) {
    const h=52.04+(j===0?.8:0)
    box(stone,22+1.18*j,192,51.57,h,.68,2.37)
    box(trim,22+1.18*j,192,h,h+.14,.84,2.56)
  }
  for(const x of [17.45,26.55]){
    for(let i=1;i<=11;i++){
      const side=x<22?0:1
      const power=(side?[.55,0,.23,1.56,1,0,0,.23,1.56,.55,.23]:
        [1,1.56,0,.23,0,1.56,.55,1,0,.23,0])[i-1]
      const z=via(i/2)+(i%2?.41*Math.sin(i*2.47+side*4):0)
      const scale=(i%2?.83:1.32)*(1+.038*Math.cos(i*5.41+side))
      const base=i%2?41.75:41.82
      bridgeLamps.push([z,base+1.81*scale,power])
      if(i%2===0){
        drum(stone,x,z,39.99,41.61,1.21,1.21,8,true)
        drum(trim,x,z,41.55,41.82,1.33,1.33,8,true)
        circle(x,z,1.25)
      } else {
        box(stone,x,z,40,41.57,1.01,1.2)
        box(trim,x,z,41.54,41.75,1.18,1.37)
      }
      lamp(x,z,base,scale,power)
    }
    for(let j=0;j<120;j++) box(trim,x,73+j,40.15,41.04,.882,.16)
  }

  // The paired cloisters leave the long axis of the nave clear.
  for(const x of [2.98,41.02]) {
    for(const side of [-1,1]) {
      const X=x+side*2
      for(let i=0;i<=4;i++) {
        const z=44+6.25*i
        box(stone,X,z,43.71,47.96,.92,.92)
        drum(trim,X,z,40.04,40.57,.81,.68,8,true)
        drum(stone,X,z,40.57,43.4,.49)
        drum(trim,X,z,40.57,40.87,.55,.49,8,true)
        drum(trim,X,z,43.38,43.72,.49,.69)
        box(trim,X,z,43.69,43.88,1.42,1.42)
        circle(X,z,.74)
        if(i<4) arch(X,z+3.125,true,43.86,2.665,3.26,.88,47.93,.49,7)
        if(side>0) arch(x,z,false,43.86,1.57,2.23,.88,47.93,.39,7)
        if((X===4.98 || X===39.02) && i%2===0) {
          const p=X+side*.8
          box(iron,p,z,41.84,41.98,.79,.14)
          lamp(p,z,41.98,.63,(side>0?[.55,0,1.56]:[1,.23,0])[i/2])
        }
      }
      box(trim,X,56.5,47.72,48.11,1.34,26.55)
      for(const z of [44.37,56.26,68.76])growth(X+.466*side,47.77,z,true,2.96,side)
      const l=x+side*2.91
      const a=56.5-side*13.55,b=56.5+side*13.55
      face(roof,[l,48.11,b],[l,48.11,a],[x,50.84,a],[x,50.84,b],[[b,0],[a,0],[a,4],[b,4]])
      const p=56.5+side*13.11
      face(stone,[x-side*2.7,47.91,p],[x+side*2.7,47.91,p],[x,50.83,p],[x,50.83,p],[[0,0],[5.4,0],[2.7,2.92],[2.7,2.92]])
      finial(x,56.5+side*13.28,50.83)
    }
    box(stone,x,56.5,47.87,48.14,5.28,26.25)
    box(trim,x,56.5,50.72,50.98,.27,27.24)
  }

  for(const x of [8.32,35.68]){
    for(const z of [44.12,69.88]){
      drum(stone,x,z,40.06,40.89,.8,.61,8,true)
      drum(trim,x,z,40.89,41.14,.74,.91,8,true)
      lamp(x,z,41.14,1.18,x<22?(z<55?1.56:0):(z<55?.23:1))
      circle(x,z,.92)
    }
  }
  const aura=new T.BufferGeometry(),clock={value:0}
  updates.push(t=>clock.value=t)
  aura.setAttribute('position',new T.Float32BufferAttribute(flames,3))
  aura.setAttribute('strength',new T.Float32BufferAttribute(strengths,1))
  const haze=new T.ShaderMaterial({
    uniforms:{clock},
    blending:T.AdditiveBlending,depthWrite:false,transparent:true,
    vertexShader:`
      attribute float strength;
      varying float gain;
      uniform float clock;
      void main(){
        gain=strength*(.92+.08*sin(position.z*3.7+clock*5.2+position.x));
        vec4 p=modelViewMatrix*vec4(position,1.);
        p.xyz-=normalize(p.xyz)*.6;
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(1250.*projectionMatrix[1][1]/max(1.,-p.z),1.,300.);
      }`,
    fragmentShader:`
      varying float gain;
      void main(){
        float d=2.*length(gl_PointCoord-.5);
        float light=pow(max(0.,1.-d),3.);
        gl_FragColor=vec4(1.,.40+.077*gain,.104,.64*light*gain);
      }`
  })
  scene.add(new T.Points(aura,haze))

  // Inlaid flagstones and a 16-point compass under the open sky.
  let seed=83
  function random(){ seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296 }
  const inset=new T.MeshStandardMaterial({color:0x4d4541,roughness:.86})
  const granite=materials.granite=stone.clone()
  granite.color.set(0x928a7b);granite.roughness=.49;granite.bumpScale=.045
  const pale=materials.pale=stone.clone()
  pale.color.set(0xd1c6b5);pale.roughness=.55;pale.bumpScale=.03
  const pavement=[granite,stone,stone,stone,trim]
  function tile(m,a,b,c,d,y) {
    const p=([x,z])=>[x,y,z]
    face(m,p(a),p(b),p(c),p(d),[a,b,c,d])
  }
  function slab(m,x,z,w,d,y){
    const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2
    tile(m,[a,e],[b,e],[b,c],[a,c],y)
  }
  function paver(){return pavement[Math.floor(random()*pavement.length)]}
  slab(inset,22,57,44,30,40.049)
  for(let j=0;j<30;j++){
    for(let i=0;i<32;i++)slab(paver(),.6875+1.375*i,42.5+j,1.35,.975,40.065)
  }
  slab(inset,22,133,8.76,122,40.012)
  for(let j=0;j<122;j++){
    for(let i=0;i<8;i++)slab(paver(),18.29+1.06*i,72.5+j,1.039,.978,40.028)
  }
  for(const s of [-1,1]){
    slab(inset,22+3.36*s,118, .38,152,40.073)
    slab(brass,22+3.36*s,118,.064,152,40.081)
    slab(inset,22+14*s,57,.36,27.8,40.073)
    slab(brass,22+14*s,57,.067,27.8,40.081)
    slab(inset,22,57+s*13.9,28.4,.36,40.075)
    slab(brass,22,57+s*13.9,28.18,.067,40.083)
  }
  function star(x,z,r,y) {
    const pt=(a,b)=>[x+r*b*Math.sin(a),z+r*b*Math.cos(a)]
    function ring(m,a,b,h){
      for(let i=0;i<96;i++) {
        const u=i*tau/96,v=(i+1)*tau/96
        tile(m,pt(u,a),pt(u,b),pt(v,b),pt(v,a),h)
      }
    }
    ring(inset,0,1,y)
    ring(brass,.969,.984,y+.008)
    ring(brass,.824,.838,y+.008)
    ring(granite,0,.811,y+.008)
    for(let i=0;i<48;i++){
      const u=i*tau/48,v=(i+1)*tau/48
      tile(i%3?granite:pale,pt(u,.852),pt((u+v)/2,.953),pt(v,.852),pt(u,.852),y+.008)
    }
    for(let i=0;i<16;i++){
      const a=i*tau/16,tip=pt(a,i%2?.56:.793),o=[x,z],b=tau/32
      tile(i%2?shadow:brass,o,tip,pt(a+b,.223),o,y+.017)
      tile(i%2?trim:pale,o,pt(a-b,.223),tip,o,y+.017)
    }
    ring(brass,0,.09,y+.026)
  }
  star(22,57,8.14,40.097)
  for(let i=1;i<6;i++) star(22,via(i),1.51,40.052)

  // The device woven on the standard is a winged solar disc. Draw the
  // embroidery once, including fine warp and weft on the velvet ground.
  const fabric=document.createElement('canvas')
  fabric.width=1024;fabric.height=512
  const g=fabric.getContext('2d')
  const gradient=g.createLinearGradient(0,0,0,512)
  ;['#4f0713','#841526','#9d1726','#6c0b1c','#450613'].forEach((c,i)=>gradient.addColorStop(i/4,c))
  g.fillStyle=gradient;g.fillRect(0,0,1024,512)
  function rim(t,w,color) {
    g.lineWidth=w;g.strokeStyle=color
    g.strokeRect(t,t,1024-2*t,512-2*t)
  }
  rim(23,40,'#481821');rim(18,9,'#d79d56');rim(46,4,'#eabe70')
  rim(57,2,'#bc924e')
  function oval(x,y,r,color,aspect=1) {
    g.beginPath();g.ellipse(x,y,r,r*aspect,0,0,tau)
    g.fillStyle=color;g.fill()
  }
  function starlet(x,y,s,color){
    g.beginPath()
    for(let k=0;k<8;k++){
      const a=tau*k/8,r=k%2?s*.23:s
      g.lineTo(x+r*Math.cos(a),y+r*Math.sin(a))
    }
    g.fillStyle=color;g.fill()
  }
  for(const i of [33,479])for(let u=32;u<=996;u+=24)starlet(u,i,8,'#ffe199')
  for(let i=0;i<13;i++)for(let j=0;j<5;j++){
    starlet(100+i*69+12*(j%2),108+74*j,9+random()*7,'#b34337')
  }
  g.save();g.translate(476,256)
  const gold=g.createLinearGradient(0,-140,0,155)
  gold.addColorStop(0,'#fff1ab');gold.addColorStop(.53,'#dc9b38');gold.addColorStop(1,'#fae1a1')
  for(const sign of [-1,1]){
    g.save();g.scale(sign,1)
    for(let i=0;i<8;i++){
      const r=400-i*34,y=-139+i*37
      g.beginPath();g.moveTo(64,87-i*8)
      g.bezierCurveTo(136,85,179,y+70,r,y)
      g.bezierCurveTo(r-32,y+58,149,171,54,118)
      g.lineWidth=4;g.strokeStyle='#67221e';g.fillStyle=gold;g.fill();g.stroke()
    }
    for(let i=0;i<7;i++)starlet(164+i*35,-72+i*25,8,'#8a2819')
    g.restore()
  }
  oval(0,0,145,'#572332');oval(0,0,135,gold);oval(0,0,126,'#581627')
  for(let i=0;i<24;i++){
    g.rotate(tau/24)
    g.beginPath();g.moveTo(-10,-61);g.lineTo(0,i%2?-120:-99);g.lineTo(10,-61);g.fillStyle=gold;g.fill()
    oval(0,-145,5,'#ffe89d')
  }
  oval(0,0,54,gold);oval(0,0,43,'#5f1424');starlet(0,0,42,'#f7dd91')
  g.restore()
  const texels=g.getImageData(0,0,1024,512),pixels=texels.data
  for(let i=0;i<pixels.length;i+=4) {
    const warp=(i%12===0?1.1:.94)*(i%8192<4096?.94:1.06)*(.87+random()*.26)
    for(let j=0;j<3;j++)pixels[i+j]*=warp
  }
  g.putImageData(texels,0,0)
  const textile=new T.CanvasTexture(fabric)
  textile.colorSpace=T.SRGBColorSpace;textile.anisotropy=8
  const banner=new T.MeshStandardMaterial({map:textile,bumpMap:textile,bumpScale:.007,roughness:.82,emissiveMap:textile,emissive:0x5d4736,side:T.DoubleSide})
  const flags=new T.BufferGeometry(), vertices=[], coords=[], ix=[]
  const cols=32,rows=16
  for(let j=1;j<=5;j++)for(const s of [-1,1]){
    const x=22+s*5.48,z=via(j)
    drum(iron,x,z,41.81,48.43,.08,.046,6)
    finial(x,z,48.43,.6)
    for(const h of [42.08,42.4,46.09,48.18])drum(brass,x,z,h,h+.12,.12,.12,8,true)
    if((s<0&&j===4)||(s>0&&j===2))continue
    const drop=.13*(1+Math.sin(z+4*s)),ragged=j===3&&s>0?.63:.16
    for(let u=0;u<=cols;u++)for(let v=0;v<=rows;v++){
      const k=vertices.length/3,U=u/cols,V=v/rows
      const reach=U*(3.81-1.08*(1-Math.abs(V*2-1))*U**3-ragged*U**6*random())
      vertices.push(x+reach,48.21-drop-V*2.11-(.34+drop)*Math.sin(U*2.45),z)
      coords.push(U,1-V)
      if(u&&v)ix.push(k,k-1,k-rows-1,k-1,k-rows-2,k-rows-1)
    }
  }
  const pos=new T.Float32BufferAttribute(vertices,3)
  flags.setAttribute('position',pos)
  flags.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  flags.setIndex(ix)
  scene.add(new T.Mesh(flags,banner))
  updates.push(t=>{
    for(let i=0;i<pos.count;i++){
      const u=coords[i*2],v=coords[i*2+1], a=8.6*u-t*3+vertices[i*3+2]+.6*v
      const fold=Math.sin(a+.32*Math.sin(t+v*2.4))*.48+.098*Math.sin(a*2.26+1.12*v)+.061*Math.sin(31*u+v*2-t*6)
      pos.setZ(i,vertices[i*3+2]+u*fold)
      pos.setY(i,vertices[i*3+1]+u*(.152*Math.sin(a*.78)+.071*Math.sin(a*1.54+v*3)))
    }
    flags.computeVertexNormals()
    pos.needsUpdate=true
  })
  flags.computeVertexNormals()
  finish('Viaduct and cloister')
}
