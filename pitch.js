// South and north goals share one lawn. All distances are in world metres.
export function build({scene, THREE: T, circle, updates, height:terrain = ()=>18}) {
  const root = new T.Group()
  root.name = 'Quidditch grounds'
  root.position.set(234, 18, -80)
  scene.add(root)

  const {sin, cos, PI, atan2} = Math, tau = PI*2
  let seed = 45391
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const mesh = (geo, mat, cast = true) => {
    const obj = new T.Mesh(geo, mat)
    obj.receiveShadow = true
    obj.castShadow = cast
    root.add(obj)
    return obj
  }

  // Several frequencies of irregular weathering, mixed before the texture is filtered.
  function patina(w,h,grain=0) {
    const c=document.createElement('canvas')
    c.width=w
    c.height=h
    const ctx=c.getContext('2d'), image=ctx.createImageData(w,h)
    const freq=[2,4,8,16,32,64]
    const layers=freq.map(n=>Float32Array.from({length:n*n},()=>rand()-.5))
    for(let y=0;y<h;y++) for(let x=0;x<w;x++){
      let value=0
      for(let i=0;i<freq.length;i++) {
        const n=freq[i], data=layers[i], u=x/w*n,v=y/h*n
        const a=u|0, b=(v|0)*n, a1=(a+1)%n, b1=(b+n)%(n*n)
        const t=u-a, q=v-(v|0)
        value+=((data[b+a]*(1-t)+data[b+a1]*t)*(1-q)+(data[b1+a]*(1-t)+data[b1+a1]*t)*q)*(1-.1*i)
      }
      const grainY=y+h*(value*.092+.02*sin(x*8/w))
      const rings=sin(grainY*.67)+.64*sin(grainY*2.1)+.48*sin(grainY*.22)
      const g=217+value*35+grain*rings*13+(rand()-.5)*43
      const d=(x+y*w)*4
      image.data[d]=g
      image.data[d+1]=g*.986
      image.data[d+2]=g*.962
      image.data[d+3]=255
    }
    ctx.putImageData(image,0,0)
    const map=new T.CanvasTexture(c)
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    return map
  }
  // Saw marks, checks, old fasteners and knots go into the albedo and bump relief.
  // An independent generator keeps the tents and wind rows fixed as these maps evolve.
  let weatherSeed=763248
  const noise=()=> (weatherSeed=(Math.imul(weatherSeed,1664525)+1013904223)>>>0)/4294967296
  function timber() {
    const canvas=document.createElement('canvas')
    const w=768,h=256
    canvas.width=w
    canvas.height=h
    const ctx=canvas.getContext('2d')
    const data=ctx.createImageData(w,h)
    const knots=[[93,168,74,22],[317,74,61,12],[609,104,100,21],[514,216,83,18]]
    const stripe=Float32Array.from({length:512},()=>noise()-.5)
    for(let x=0;x<w;x++) {
      const split=1.81*sin(x*.021)+1.08*cos(x*.032)+sin(x*.007)*4
      for(let y=0;y<h;y++) {
        let line=y+split*(.7+sin(y*.07)*.49), knot=0
        for(const [cx,cy,ax,ay] of knots){
          const u=(x-cx)/ax,v=(y-cy)/ay, q=u*u+v*v
          if(q>5)continue
          const fade=1-q*.2
          line+=ay*v*fade*fade/(.36+q)
          const ring=Math.sqrt(q)
          knot+=Math.max(0,1-ring*2)*98 + Math.max(0,1-ring)*sin(39*ring)*28
        }
        const edge=Math.min(y,h-y,x*.5,(w-x)*.5)
        const worn=edge<3?19:edge<9?-22:0
        const grain=sin(line*.33)+sin(line*1.57)*.42+cos(line*.117)
        const a=Math.floor(line+10)
        const g=209+grain*13+stripe[a]*35+stripe[a>>3]*26+(noise()-.5)*24-knot+worn
        const offset=(y*w+x)*4
        data.data[offset]=g
        data.data[offset+1]=g
        data.data[offset+2]=g*.986
        data.data[offset+3]=255
      }
    }
    ctx.putImageData(data,0,0)
    for(let n=0;n<62;n++) {
      const x=w*noise(),y=h*noise(),len=noise()**2*190
      ctx.strokeStyle=n%4?'rgba(33,30,27,.29)':'rgba(255,245,224,.52)'
      ctx.lineWidth=.3+noise()*1.7
      ctx.beginPath()
      ctx.moveTo(x,y)
      for(let j=0;j<7;j++)ctx.lineTo(x+j*len/7,y+noise()*1.1+sin(j*.7))
      ctx.stroke()
    }
    for(const x of [26,w-26]) for(const y of [38,h-38]) {
      for(const [r,fill] of [[8,'rgba(58,49,36,.36)'],[5,'#4a4944'],[3,'#7f7e78']]) {
        ctx.fillStyle=fill
        ctx.beginPath()
        ctx.ellipse(x,y,r,r*1.07,0,0,tau)
        ctx.fill()
      }
    }
    const map=new T.CanvasTexture(canvas)
    map.anisotropy=8
    map.colorSpace=T.SRGBColorSpace
    return map
  }
  const grain=timber()
  const flecks=patina(384,384)
  const close=new T.Group()
  close.name='Pitch surroundings, fittings and rigging'
  root.add(close)
  const wind={value:0}
  updates.push((time,dt,camera)=>{
    wind.value=time
    close.visible=!camera||camera.position.distanceToSquared(root.position)<225*225
  })

  // Mowing direction, chalk, weathering and grass tufts share a single albedo map.
  function lawn() {
    const w=1024, h=2048
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    const data = ctx.createImageData(w,h)
    const sx = Float32Array.from({length:w},(_,x)=>sin(x*.05)+cos(x*.107))
    const cx = Float32Array.from({length:w},(_,x)=>cos(x*.017)+sin(x*.021))
    const dx = Float32Array.from({length:w},(_,x)=>(x-512)**2)
    const patchiness = Float32Array.from({length:64*128},()=>rand()-.5)
    for(let y=0;y<h;y++) {
      const sy=sin(y*.038)*.037, cy=cos(y*.017)*.029, dy=(y-1024)**2
      const damage=Math.max(0,1-Math.abs(Math.abs(y-1024)-706)/166)
      const tile=y>>4, v=(y%16)/16
      const stripe = (y>>6)%2 ? 1.055 : .958
      for(let x=0;x<w;x++) {
        const wear = Math.max(0,1-(dx[x]+dy)/18000)
        const falloff = Math.max(0,(dx[x]+dy*.269)/262144-.73)
        const i=(tile<<6)+(x>>4), u=(x%16)/16
        const grunge=(patchiness[i]*(1-u)+patchiness[(i+1)%8192]*u)*(1-v)
          +(patchiness[(i+64)%8192]*(1-u)+patchiness[(i+65)%8192]*u)*v
        const d = (y*w+x)*4
        const patch = sy*sx[x]+cy*cx[x]+.215*grunge
        const k = stripe+patch+.37*(rand()-.5)-falloff*1.74
        const track = Math.max(0,1-dy/3200)*Math.max(0,(dx[x]-94000)/150000)
        const scuff = (wear*wear + damage*Math.max(0,1-dx[x]/51000)+track)*(.62+grunge)
        data.data[d] = (96+scuff*67)*k
        data.data[d+1] = (129-scuff*10)*k
        data.data[d+2] = (69+scuff*3)*k
        data.data[d+3] = 255
      }
    }
    ctx.putImageData(data,0,0)
    ctx.translate(w/2,h/2)
    ctx.scale(w/100,h/200)
    ctx.lineWidth=.24
    ctx.strokeStyle = 'rgba(255,252,220,.85)'
    function ink(x,y,rx,ry) {
      ctx.beginPath()
      ctx.ellipse(x,y,rx,ry,0,0,tau)
      ctx.stroke()
    }
    ink(0,0,44,85)
    ink(0,0,9,9)
    ink(0,0,.75,.75)
    for(const end of [-1,1]) {
      ink(0,65*end,16,16)
      for(let i=-1;i<=1;i++) ink(i*7,69*end,1.5,1.5)
    }
    ctx.beginPath()
    ctx.moveTo(-44,0)
    ctx.lineTo(44,0)
    ctx.stroke()
    ctx.lineWidth=.11
    ink(0,0,44.57,85.57)
    ink(0,0,9.48,9.48)
    // Divots, worn chalk and contact patches under the poles.
    for(let i=0;i<5200;i++){
      const x=rand()*100-50,y=rand()*188-94
      ctx.fillStyle=rand()<.5?'rgba(49,43,15,.123)':'rgba(232,196,116,.117)'
      ctx.fillRect(x,y,.07+rand()*.26,.04+rand()*.15)
    }
    for(const x of [-7,0,7]) for(const z of [-69,69]) {
      for(let i=0;i<25;i++){
        ctx.fillStyle='rgba(40,20,10,.049)'
        ctx.beginPath()
        ctx.ellipse(x,z,.4+.045*i,.4+.045*i,0,0,tau)
        ctx.fill()
      }
    }
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    const g = new T.CircleGeometry(1,128)
    const uv = g.attributes.uv
    for(let i=0; i<uv.count;i++) uv.setY(i, .5+(uv.getY(i)-.5)*.94)
    const turf=new T.MeshStandardMaterial({map,roughness:.91})
    // Short, overlapping grass fibres catch low sunlight in the walking view.
    const lawnSeed=seed
    const stubble=patina(512,512)
    seed=lawnSeed
    const grass=stubble.image.getContext('2d')
    for(let i=0;i<13500;i++) {
      const px=noise()*512,py=noise()*512
      const angle=.54*sin(px*.052)+.31*cos(py*.033)+noise()-.5
      const height=1.65+noise()*7.2
      grass.strokeStyle=noise()<.6?'rgba(39,50,21,.48)':'rgba(253,252,181,.64)'
      grass.lineWidth=.53+noise()*.98
      grass.beginPath()
      grass.moveTo(px,py)
      grass.lineTo(px+height*sin(angle),py+height*cos(angle))
      grass.stroke()
    }
    stubble.needsUpdate=true
    stubble.repeat.set(19,38)
    turf.bumpMap=stubble
    turf.bumpScale=.012
    turf.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        float fibre=texture2D(bumpMap,vBumpMapUv).g;
        float damp=texture2D(bumpMap,vBumpMapUv*.39+vec2(.25,.55)).b;
        diffuseColor.rgb*=clamp(.63+.41*fibre+.22*damp,.6,1.24);
      `)
    }
    const pitch = mesh(g,turf,false)
    pitch.rotation.x = -PI/2
    pitch.position.y=.045
    pitch.scale.set(50,94,1)
  }
  lawn()
  const metalWear=patina(384,128,.41)
  const brass = new T.MeshStandardMaterial({map:metalWear,bumpMap:metalWear,bumpScale:.005,color:0xf4c780, roughness:.27, metalness:.69, emissive:0x361f0b})
  // Broad reflected horizon band and a narrower warm rim on the rolled metal.
  brass.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 skyReflection = transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float sky=0.044+0.28*smoothstep(-.18,.23,skyReflection.y)+.78*exp(-abs(skyReflection.y-.1)*23.);
      outgoingLight+=diffuseColor.rgb * (sky + 1.23*pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),3.));
      #include <opaque_fragment>`)
  }
  const hoop = new T.TorusGeometry(2,.135,8,40)
  const pole = new T.CylinderGeometry(.11,.19,1,12)
  const collar = new T.CylinderGeometry(.28,.34,1,12)
  // All structural members are instanced in stadium space, including the radial terraces.
  const lumber = new T.MeshLambertMaterial({map:grain,bumpMap:grain,bumpScale:.013})
  lumber.onBeforeCompile=shader=>{
    // Rotate the grain along the longest board edge. Running seams are lighter
    // near their worn edges, while the bottom edges carry an accumulation of dirt.
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      float longBoard=step(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
      vMapUv=mix(vMapUv,vMapUv.yx,longBoard);
      if(fract(dot(instanceMatrix[3].xyz,vec3(.18,.36,.61)))>.5)
        vMapUv.x=1.-vMapUv.x;
      vBumpMapUv=vMapUv;
    `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float edge=abs(vMapUv.y-.5);
      vec3 indirect=vec3(.11,.135,.157)*diffuseColor.rgb;
      outgoingLight+=indirect+vec3(.038,.037,.035)*smoothstep(.46,.5,edge)*sqrt(diffuseColor.rgb);
      #include <opaque_fragment>`)
  }
  const details=[], posts=[], gilded=[], lamps=[]
  const boxes = [], logs = []
  const temp = new T.Object3D()
  const frame = new T.Matrix4()
  function local(x,z,a) {
    frame.makeRotationY(a).setPosition(x,0,z)
  }
  function add(batch, color) {
    temp.updateMatrix()
    batch.push([temp.matrix.clone().premultiply(frame),color])
  }
  function box(x,y,z,w,h,d,color,tilt=0,target=boxes) {
    temp.position.set(x,y,z)
    temp.scale.set(w,h,d)
    temp.rotation.set(tilt,0,0)
    add(target,color)
  }
  const up = new T.Vector3(0,1,0)
  function beam(x,y,z,xx,yy,zz,r,col,target=logs) {
    const delta = new T.Vector3(xx-x,yy-y,zz-z)
    temp.position.set((x+xx)/2,(y+yy)/2,(z+zz)/2)
    temp.scale.set(r,delta.length(),r)
    temp.quaternion.setFromUnitVectors(up,delta.normalize())
    add(target,col)
  }
  function batch(list,geo,material,group=root) {
    const obj = new T.InstancedMesh(geo,material,list.length)
    const c = new T.Color()
    list.forEach(([matrix,color],i) => {
      obj.setMatrixAt(i,matrix)
      obj.setColorAt(i,c.set(color))
    })
    obj.castShadow = obj.receiveShadow = true
    group.add(obj)
    return obj
  }
  const rings=[], shafts=[], collars=[]
  for(const end of [-1,1]) {
    for(let i=-1;i<=1;i++) {
      const x=7*i, z=69*end, h=18-i*end*2-Math.abs(i)*4
      temp.position.set(x,h,z)
      temp.rotation.set(0,0,0)
      temp.scale.set(1,1,1)
      add(rings,0xffffff)
      temp.position.set(x,(h-2)*.5,z)
      temp.scale.y=h-2
      add(shafts,0xffffff)
      for(const y of [.55,1.23,h-2.2]) {
        temp.position.set(x,y,z)
        temp.scale.y=y===.55?1:.24
        add(collars,0xffffff)
      }
      for(const y of [.19,.67,.79,.91,1.52,2.1,h-3,h-2.85,h-2.65]) {
        temp.position.set(x,y,z)
        const r=y<1?1.36:y<2?.98:.73
        temp.scale.set(r,y===.19?.28:.088,r)
        add(collars,y===.19||y===1.52||y===h-3?0x896746:0xfff0ce)
      }
      for(let n=0;n<8;n++) {
        const a=n*PI/4,r=2
        temp.position.set(x+r*sin(a),h+r*cos(a),z)
        temp.scale.set(.58,.068,.58)
        temp.rotation.z=PI/2-a
        add(collars,0xd19851)
        temp.rotation.z=0
      }
      for(const sign of [-1,1]) beam(x,h-3.01,z,x+.86*sign,h-1.85,z,.066,0xffe7a8,gilded)
      circle(x+234,z-80,.26)
    }
  }
  batch(rings,hoop,brass)
  batch(shafts,pole,brass)
  batch(collars,collar,brass)
  const wood=0x6b5d4c, oak=0x917f67, gold=0xc6a96c, dark=0x423b31
  const fabrics=[
    [0x802038,0xccaa65],[0x18494a,0xb0c6bd],[0xcda547,0x352f32],[0x193e67,0xbda783]
  ]
  const point = a=>[52.7*sin(a),96.7*cos(a)]
  const sector = tau/16
  const arcs = 6
  const step = sector/arcs
  const cloth=[], dyes=[]
  function triangle(a,b,c,color) {
    cloth.push(...a,...b,...c)
    const tone=new T.Color(color)
    for(let i=0;i<3;i++) dyes.push(tone.r,tone.g,tone.b)
  }
  // A strip of gilded piping and the contrasting triangular hem follow a sagging rope.
  function bunting(a,b,drop,n,main,alt) {
    const pos=t=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])-4*t*(1-t)*drop,a[2]+t*(b[2]-a[2])]
    for(let i=0;i<n;i++){
      const start=pos(i/n), end=pos((i+1)/n)
      beam(...start,...end,.048,0xbe9d61,posts)
      const tip=pos((i+.5)/n)
      tip[1]-=.8+rand()*.51
      tip[0]+=.26*rand()
      tip[2]+=.23*rand()
      triangle(pos((i+.095)/n),pos((i+.905)/n),tip,i%2?alt:main)
    }
  }
  const heights=[25,28,31,29,29,31,28,25]
  for(let j=0;j<16;j++) {
    const a=(j+.5)*sector
    const [x,z]=point(a), [u,v]=point(a+sector)
    const y=heights[j%8]-1, h=heights[(j+1)%8]-1
    const n=Math.floor(Math.hypot(u-x,v-z)/1.28)
    bunting([x,y,z],[u,h,v],7.5,n,...fabrics[j%4])
  }
  function lantern(x,y,z,k=1) {
    box(x,y,z,.31*k,.59*k,.31*k,0xffc160,0,lamps)
    box(x,y+.33*k,z,.48*k,.09*k,.48*k,dark,0,details)
    box(x,y-.33*k,z,.44*k,.09*k,.44*k,dark,0,details)
    box(x,y+.47*k,z,.22*k,.22*k,.22*k,gold,0,details)
  }
  function block(x,z,r) {circle(234+x,-80+z,r)}
  for(let j=0;j<16*arcs;j++) {
    const [x0,z0]=point(j*step), [x1,z1]=point((j+1)*step)
    const x=(x0+x1)/2, z=(z0+z1)/2, w=Math.hypot(x1-x0,z1-z0)
    local(x,z,atan2(z0-z1,x1-x0))
    const gate = (j+1)%(4*arcs)<=1
    const [base,accent]=fabrics[(j/arcs|0)%4]
    if (gate) {
      box(0,5.95,.6,w+.6,.45,10.6,dark)
      box(0,6.8,-4.4,w+.35,1.6,.16,base)
      for(let i=0;i<4;i++) box(0,6.1+i*.48,.1+i*1.35,w+.32,.55,1.52,oak)
      box(0,8.1,5.8,w+.4,1,.35,wood)
      box(0,7.62,-4.46,w+.47,.15,.23,gold)
      continue
    }
    // Closely spaced terraces, darkened undersides, knee braces and a painted kickboard.
    for(let i=0; i<7; i++) {
      const y=2.44+i*.81, dz=-3.65+i*1.45
      box(0,y,dz,w+dz*.18+.55,.82,1.47,i%2?wood:dark)
      box(0,y+.47,dz-.39,w+dz*.18+.56,.14,.53,rand()>.5?oak:0xa69178)
      const seats=Math.round(w/.76)
      // Separate raked backs with a handrail at each stepped aisle.
      if(j%arcs!==2&&j%arcs!==3) {
        if(j%arcs===0) {
          for(let k=0;k<2;k++)box(0,y+.24+k*.4,dz+k*.71-.3,1.13,.39,.73,oak,0,details)
          for(const side of [-1,1]) {
            box(side*.61,y+1.17,dz,.08,1.51,.08,dark,0,details)
            box(side*.61,y+1.91,dz,.096,.11,1.70,oak,-.51,details)
          }
        }
        for(let k=0;k<seats;k++) {
          const dx=(k+.5-seats*.5)*(w+dz*.09)/seats
          if(j%arcs===0&&Math.abs(dx)<.69) continue
          const timber=rand()>.41?0x897762:0x66594b
          box(dx,y+.89,dz+.02,(w+dz*.06)/seats-.065,.76,.145,rand()>.82?base:timber,.14,details)
          if(rand()>.82)box(dx,y+.57,dz-.35,.57,.12,.52,rand()>.42?base:accent,0,details)
        }
      }
    }
    box(0,1.32,-4.3,w+.11,2.7,.19,base)
    for(const s of [-1,1]) {
      box(s*w*.43,1.48,-4.42,.072,1.95,.068,accent,0,details)
      box(s*w*.37,1.48,-4.42,.034,1.95,.068,accent,0,details)
      beam(0,.82,-4.47,.57*s,1.5,-4.47,.041,accent,posts)
      beam(0,2.18,-4.47,.57*s,1.5,-4.47,.041,accent,posts)
    }
    box(0,1.5,-4.47,.17,.5,.09,gold,0,details)
    if(j%3===1)lantern(-w*.5,3.52,-4.44,.89)
    box(0,2.56,-4.36,w+.15,.2,.28,accent)
    box(0,.46,-4.36,w+.14,.17,.28,dark)
    box(0,1.52,-3.82,w+.1,3,.68,wood)
    box(0,8.04,5.85,w+1.55,1.25,.19,base)
    box(0,8.67,5.87,w+1.65,.16,.24,accent)
    box(0,7.38,5.92,w+1.55,.29,.35,dark)
    box(-w*.5,4.45,5.63,.33,8.9,.36,dark)
    box(-w*.5,1.52,-4.44,.27,3.13,.31,dark)
    box(-w*.5,3.14,-4.44,.34,.14,.34,gold)
    beam(-w*.5,.32,5.62,w*.5,7.32,5.62,.14,wood)
    beam(-w*.5,7.32,5.6,w*.5,.32,5.6,.14,oak)
    beam(-w*.5,1.89,-4.11,-w*.5,7.17,5.86,.18,wood)
    for (const side of [-1,1]) {
      const p = new T.Vector3(side*w*.23,0,-3.6).applyMatrix4(frame)
      block(p.x,p.z,Math.max(w*.27,.95))
      const q = new T.Vector3(side*w*.23,0,4.6).applyMatrix4(frame)
      block(q.x,q.z,Math.max(w*.27,.95))
    }
  }
  // Four hand-woven patterns. Shading is baked into the hems and the gathered folds.
  function woven(material) {
    material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        // Blue skylight catches the silky fibres along oblique folds. A narrow
        // pale sheen is reserved for the outermost grazing angles.
        float nap = pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.85);
        outgoingLight += diffuseColor.rgb*vec3(.103,.124,.17)
          +sqrt(max(vec3(0.),diffuseColor.rgb))*vec3(.17,.18,.196)*nap;
        #include <opaque_fragment>`)
    }
    return material
  }
  function textile([base,accent]) {
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 768
    const ctx = c.getContext('2d')
    const rgb = n => '#' + n.toString(16).padStart(6,'0')
    ctx.fillStyle=rgb(base)
    ctx.fillRect(0,0,256,768)
    for(let j=0;j<12;j++) for(let k=0;k<4;k++) {
      ctx.fillStyle = rgb((j+k)%2===0 ? accent : base)
      ctx.fillRect(k*64,j*64,64,64)
      ctx.strokeStyle = 'rgba(241,220,160,.4)'
      ctx.lineWidth = 1
      ctx.strokeRect(k*64+2,j*64+2,60,60)
    }
    for(const x of [0,247]) {
      ctx.fillStyle=rgb(base)
      ctx.fillRect(x,0,9,768)
      ctx.fillStyle=rgb(gold)
      ctx.fillRect(x+3,0,2,768)
    }
    // Narrow stitched medallions down the centre stripe.
    for(let j=0;j<12;j++) for(let k=0;k<4;k++) {
      ctx.strokeStyle='rgba(246,223,152,.47)'
      ctx.lineWidth=1.3
      ctx.beginPath()
      for(let n=0;n<=8;n++) {
        const a=PI*n/4, r=n%2===0?17:6
        const x=k*64+32+cos(a)*r,y=j*64+32+sin(a)*r
        if(n===0)ctx.moveTo(x,y)
        else ctx.lineTo(x,y)
      }
      ctx.stroke()
    }
    for(let j=0;j<80;j++) {
      const x=rand()*256,y=rand()*768
      ctx.fillStyle='rgba(28,18,9,.05)'
      ctx.fillRect(x,y,1+rand()*9,4+rand()*69)
    }
    for(let i=0;i<256;i++) {
      ctx.fillStyle='rgba(10,5,15,'+(.13+.095*cos(i*.23)+rand()*.08)+')'
      ctx.fillRect(i,0,1,768)
    }
    for(let j=0;j<768;j++) {
      ctx.fillStyle='rgba(23,8,5,'+(.026+rand()*.08+.61*Math.exp(-j/31)+.29*Math.exp((j-768)/68))+')'
      ctx.fillRect(0,j,256,1)
    }
    // Cross-stitches in the outer selvedge and a darker, reinforced edge.
    for(const x of [6,249])for(let j=0;j<768;j+=6){
      ctx.fillStyle='rgba(244,224,161,.8)'
      ctx.fillRect(x,j,1,3.3)
    }
    for(let j=1;j<12;j++) {
      const y=j*64
      ctx.fillStyle='rgba(31,19,15,.23)'
      ctx.fillRect(0,y-1,256,1)
      ctx.fillStyle='rgba(255,244,206,.29)'
      ctx.fillRect(0,y,256,.65)
    }
    ctx.globalAlpha=.23
    ctx.globalCompositeOperation='multiply'
    ctx.drawImage(flecks.image,0,0,256,768)
    ctx.globalCompositeOperation='source-over'
    ctx.globalAlpha=1
    for(let i=0;i<810;i++) {
      const x=noise()*256,y=noise()*768
      ctx.fillStyle=i%3?'rgba(2,2,15,.061)':'rgba(232,203,164,.133)'
      ctx.fillRect(x,y,.8,1+noise()*24)
    }
    const map = new T.CanvasTexture(c)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    return woven(new T.MeshLambertMaterial({map,bumpMap:map,bumpScale:.016,side:T.DoubleSide}))
  }
  const weaves=fabrics.map(textile)
  const facades=weaves.map(()=>[])
  const drape=new T.PlaneGeometry(1,1,28,9)
  const attr=drape.attributes.position
  for(let i=0;i<attr.count;i++){
    const x=attr.getX(i),y=attr.getY(i)
    const gather=(1-4*x*x)*(.5+.5*sin(12*y+5*x))
    attr.setZ(i,(.18+.12*y)*sin(x*44+gather)+.11*cos(x*17+y*5)+.21*gather)
    attr.setX(i,x+.014*sin(9*y+x*4)*(1-4*x*x))
    attr.setY(i,y-.013*cos(x*19)*(.5-y)-.032*gather)
  }
  drape.computeVertexNormals()

  const flagColors=[], flagPoints=[], flagIndices=[], flagCoords=[], flagUV=[]
  function pennant(x,y,z,length,height,main,secondary) {
    const start=flagPoints.length/3
    const origin = new T.Vector3(x,y,z).applyMatrix4(frame)
    for(let i=0;i<=12;i++) {
      const u=i/12
      for(let j=0;j<=2;j++) {
        const v=j*.5-.5
        const notch = (j===1 ? .32 : 0) * u**5
        const px=origin.x+length*(u-notch)
        const py=origin.y+height*(v*(1-.25*u)-.5)
        flagPoints.push(px,py,origin.z)
        flagCoords.push(u)
        flagUV.push(u,v+.5)
        const c = new T.Color(i<2 || i>10 ? secondary : main)
        flagColors.push(c.r,c.g,c.b)
      }
      if (i===12) continue
      for(let k=0;k<2;k++){
        const n=start+i*3+k
        flagIndices.push(n,n+3,n+1,n+1,n+3,n+4)
      }
    }
  }
  // Timber gateways with knees, a plank walk on each approach and a row of streamers.
  for(let i=0;i<4;i++) {
    const a=i*PI/2
    const [x,z]=point(a)
    local(x,z,a)
    const [base,accent]=fabrics[i]
    const half=i%2?5.6:2.92
    for(const side of [-1,1]) {
      for(const dz of [-4.5,-1.1,2.3,5.7]) {
        const dx=half*side
        box(dx,2.88,dz,.38,5.76,.41,dark)
        box(dx,.38,dz,.57,.76,.57,wood)
        box(dx,.72,dz,.63,.12,.63,gold)
        box(dx,5.33,dz,.74,.29,.53,oak)
        beam(dx,3.27,dz,dx-1.7*side,5.66,dz,.25,wood)
        if(side===1) box(0,5.58,dz,2*half,.34,.43,dark)
      }
      box(half*side,2.55,.66,.19,5.1,10.2,wood)
      box(half*side,6.5,6.17,.39,3.5,.39,dark)
      beam(half*side,7.9,6.17,half*side,13.95,6.17,.13,oak)
      pennant(half*side,13.9,6.17,4.12,1.59,base,accent)
      box(half*side,14,6.17,.34,.36,.34,gold)
    }
    for(let k=0;k<32;k++) box(0,.022,-5.2+k*.405,2*half,.105,.391,rand()>.46?oak:wood)
    for(let k=-3;k<=3;k++) {
      const pos=k*half*.283
      box(pos,6.53,-4.88,half*.175,1.63,.05,k%2?base:accent)
      box(pos,5.95,-4.92,half*.175,.097,.05,gold)
    }
  }
  for(let j=0;j<16;j++) {
    const a = (j+.5)*sector
    const [x,z]=point(a)
    const normal=atan2(sin(a)*96.7,cos(a)*52.7)
    const house=j%4, [base,accent]=fabrics[house]
    local(x,z,normal)
    const height=heights[j%8]
    const w=8, cap=height+4.1
    block(x,z,4.54)
    // Cloth wraps the four sides of the scaffold below the viewing deck.
    const sleeve = frame.clone()
    for(let i=0;i<4;i++) {
      frame.copy(sleeve).multiply(new T.Matrix4().makeRotationY(i*PI/2))
      temp.position.set(0,height/2+1,-4.21)
      temp.scale.set(7.75,height-2,1)
      temp.rotation.set(0,PI,0)
      add(facades[house],0xffffff)
      box(0,1.2,-4.1,w,.37,.47,wood)
      box(0,1.83,-4.1,w,.19,.52,gold)
      box(0,height-1.2,-4.18,w,.23,.46,wood)
      box(0,height-.8,-4.25,w,.11,.37,gold)
      for(const t of [-1,1]) beam(t*3.8,height-2.57,-4.33,t*3.8,height-.06,-5.23,.16,dark)
      // Balcony mullions, carved knees, small bronze rail knobs and a central hanging cloth.
      for(const dx of [-2.48,0,2.48]){
        box(dx,height+2.61,-5.04,.118,2.7,.119,dark,0,details)
        box(dx,height+1.75,-5.04,.235,.25,.25,gold,0,details)
        for(const s of [-1,1]) beam(dx,height+2.86,-5.03,dx+s*.9,height+3.91,-5.03,.081,oak,posts)
      }
      for(const s of [-1,1]) {
        box(s*1.49,height-.54,-5.39,.087,3.58,.088,accent,0,details)
        beam(s*3.72,height-4.1,-4.43,s*2.92,height-.27,-5.23,.13,oak,posts)
        beam(0,cap+5.9,0,s*4.69,cap+1.3,-4.84,.034,0xd29c51,posts)
      }
      box(0,height-.43,-5.36,2.91,3.67,.075,base,0,details)
      box(0,height-1.95,-5.41,2.91,.14,.05,accent,0,details)
      for(const side of [-1,1]) {
        beam(0,height+.37,-5.47,.75*side,height-.55,-5.47,.061,accent,posts)
        beam(.75*side,height-.55,-5.47,0,height-1.47,-5.47,.061,accent,posts)
      }
      box(0,height-.55,-5.45,.22,.71,.08,accent,0,details)
      box(0,height+.81,-5.05,10.2,1.34,.23,base)
      box(0,height+1.54,-5.09,10.3,.16,.36,accent)
      box(0,height+.38,-5.09,10.3,.09,.32,accent)
      box(0,cap-.21,-5.09,10.1,.52,.28,base)
      box(0,cap+.11,-5.14,10.4,.14,.34,accent)
      for(let k=-2;k<=2;k++) {
        box(k*1.94,cap+.46,-4.96,1.02,.83,.44,base)
        box(k*1.94,cap+.91,-4.96,1.13,.13,.53,accent)
      }
    }
    frame.copy(sleeve)
    for(const dx of [-1,1]) for(const dz of [-1,1]) {
      box(dx*4, height/2,dz*4,.44,height,.44,dark)
      box(dx*4, height/2,dz*4,.5,.33,.5,oak)
      box(dx*4.9,height+2.04,dz*4.9,.37,4.1,.37,wood)
      box(dx*4.9,cap+.65,dz*4.9,.34,1.5,.34,oak)
      box(dx*4.9,cap+1.5,dz*4.9,.43,.33,.43,gold)
      if(dx!==dz) lantern(dx*4.9,cap+2.12,dz*4.9,1.55)
      if(dx===dz) {
        beam(dx*4.9,cap+1.5,dz*4.9,dx*4.9,cap+4.6,dz*4.9,.083,dark)
        pennant(dx*4.9,cap+4.5,dz*4.9,3.48,1.26,accent,base)
      }
    }
    box(0,height*.5,0,7.6,height,7.6,dark)
    box(0,height,0,10.56,.44,10.56,wood)
    box(0,height+.83,0,7.63,1.65,7.63,dark)
    box(0,cap,0,10.4,.33,10.4,dark)
    // Stitched, four-sided canvas caps with brass edging and a lead flashing.
    box(0,cap+.46,0,8.2,.76,8.2,base)
    box(0,cap+.83,0,8.29,.15,8.29,accent)
    for(let i=0;i<4;i++) {
      frame.copy(sleeve).multiply(new T.Matrix4().makeRotationY(i*PI/2))
      const rig=(x,y,z)=>new T.Vector3(x,cap+y,z).applyMatrix4(frame).toArray()
      const apex=rig(0,3.89,0)
      for(let k=0;k<8;k++) {
        const u=k-4, v=u+1
        const color=k===0||k===7?accent:base
        const pa=rig(u,.84,-4), pb=rig(v,.84,-4)
        const qa=rig(u*.49,1.79,-1.96), qb=rig(v*.49,1.79,-1.96)
        triangle(pa,pb,qa,color)
        triangle(pb,qb,qa,color)
        triangle(qa,qb,apex,color)
        const capFrame=frame.clone()
        frame.identity()
        beam(...pa,...qa,.034,0xae8353,posts)
        beam(...qa,...apex,.031,0xb99563,posts)
        frame.copy(capFrame)
      }
    }
    frame.copy(sleeve)
    box(0,cap+3.53,0,.88,.43,.88,accent)
    box(0,cap+3.98,0,.52,.47,.52,gold)
    beam(0,cap+1.44,0,0,cap+9.28,0,.13,oak)
    box(0,cap+9.27,0,.41,.44,.41,gold)
    pennant(0,cap+9,0,7.9,2.85,base,accent)
  }
  facades.forEach((list,i)=>batch(list,drape,weaves[i]))

  // Clustered canvas pavilions under the slope, with pegged guy ropes and lanterns.
  // Keep the approaches on all axes clear, including the castle path on the west.
  frame.identity()
  const pavilions=[]
  for(let i=0;i<90;i++){
    const a=rand()*tau
    const x=(69+rand()*8)*sin(a), z=(112+rand()*12)*cos(a)
    const radius=2.34+rand()*3.06
    if(Math.abs(x)<10||Math.abs(z)<15||pavilions.some(p=>Math.hypot(x-p.x,z-p.z)<radius+p.r+2.8))continue
    const y=terrain(x+234,z-80)-18
    if(Math.abs(y)>3 || [0,1,2,3].some(k=>Math.abs(terrain(234+x+sin(k*PI/2)*radius,z-80+cos(k*PI/2)*radius)-18-y)>1.44))continue
    pavilions.push({x,z,r:radius})
    block(x,z,.86*radius)
    const dye=[0x81372c,0x896534,0x354e5b,0x365449,0x86543c][i%5]
    const canvas=rand()<.5?0xc6b186:0xe2ccaa
    const eave=y+2.3+radius*.35, apex=eave+radius*.96, N=16
    const radial=(n,r,h)=>[x+r*sin(n*tau/N+a),h,z+r*cos(n*tau/N+a)]
    const peg=n=>{
      const [px,,pz]=radial(n,radius*1.4,y)
      return [px,terrain(px+234,pz-80)-18,pz]
    }
    for(let n=0;n<N;n++) {
      const e=radial(n,radius,eave), f=radial(n+1,radius,eave)
      const r=radial(n,radius*.41,eave+radius*.36),s=radial(n+1,radius*.41,eave+radius*.36)
      const tone=n%2?canvas:dye
      triangle(e,f,r,tone)
      triangle(f,s,r,tone)
      triangle(s,[x,apex,z],r,tone)
      triangle(e,f,radial(n+.5,radius*1.01,eave-.56),tone)
      const b=radial(n,radius*.91,y-1.6), c=radial(n+1,radius*.91,y-1.6)
      if(n!==7&&n!==8) {
        triangle(b,c,e,canvas)
        triangle(e,c,f,canvas)
      }
      if(n%2===0) {
        beam(...peg(n),...e,.023,0xbb9864,posts)
        beam(...e,...b,.061,dark,posts)
      }
    }
    beam(x,y-1,z,x,apex+2,z,.093,wood)
    const [dx,dy,dz]=radial(7,radius*1.08,y+2.04)
    lantern(dx,dy,dz)
    pennant(x,apex+2,z,1.65+radius*.34,.96,dye,canvas)
  }
  // A single wind field bends seeded tufts across the cut lawn and the uncut verge.
  const tufts=[], blades=[], tones=[]
  for(let i=0;i<5;i++){
    const a=i*2.4, x=.28*sin(a), z=.28*cos(a)
    blades.push(x-.105*cos(a),0,z+.105*sin(a),x+.105*cos(a),0,z-.105*sin(a),
      x*1.7+.12,.66+rand()*.44,z*1.7)
    tones.push(.31,.38,.28,.22,.31,.23,1.39,1.22,.84)
  }
  const tuft=new T.BufferGeometry()
  tuft.setAttribute('position',new T.Float32BufferAttribute(blades,3))
  tuft.setAttribute('color',new T.Float32BufferAttribute(tones,3))
  tuft.computeVertexNormals()
  const grassMaterial=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  grassMaterial.onBeforeCompile=shader=>{
    shader.uniforms.windTime=wind
    shader.vertexShader='uniform float windTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 p=instanceMatrix[3].xyz;
      transformed.x += position.y*(.19+.15*sin(.42*p.x+.17*p.z-windTime*2.8)
                           +.08*cos(.94*p.z-.11*p.x-windTime));
    `)
  }
  for(let i=0;i<16800;i++){
    const a=tau*rand(), verge=i>11400
    const r=verge?1.16+rand()*.19:Math.sqrt(rand())
    const x=48*r*sin(a),z=92*r*cos(a)
    if(verge&&(Math.abs(x)<4||Math.abs(z)<7))continue
    const grassHeight=verge?.14+rand()*.49:.052+rand()*.071+Math.max(0,r-.92)*1.3
    const y=verge?terrain(x+234,z-80)-18-.026:.038
    temp.position.set(x,y,z)
    temp.rotation.set(0,a*23.7,0)
    temp.scale.setScalar(grassHeight)
    add(tufts,verge?(rand()<.6?0x968640:0x78843d):rand()<.72?0x7f9e47:0x9caa51)
  }
  batch(tufts,tuft,grassMaterial,close).castShadow=false

  const flagGeo = new T.BufferGeometry()
  flagGeo.setIndex(flagIndices)
  flagGeo.setAttribute('position',new T.Float32BufferAttribute(flagPoints,3))
  flagGeo.setAttribute('uv',new T.Float32BufferAttribute(flagUV,2))
  flagGeo.setAttribute('color',new T.Float32BufferAttribute(flagColors,3))
  const positions=flagGeo.attributes.position
  const handCloth=flecks
  const coloredCloth=woven(new T.MeshLambertMaterial({
    map:handCloth,vertexColors:true,bumpMap:handCloth,bumpScale:.007,side:T.DoubleSide
  }))
  mesh(flagGeo,coloredCloth,false)
  flagGeo.computeBoundingSphere()
  flagGeo.boundingSphere.radius+=3
  const flutter=(time,dt,camera)=>{
    if(camera && camera.position.distanceToSquared(root.position)>310000) return
    for(let i=0;i<positions.count;i++) {
      const u = flagCoords[i], x=flagPoints[i*3], z=flagPoints[i*3+2]
      const phase=time*3.8-x*.54+z*.4-u*5.13
      positions.setY(i,flagPoints[i*3+1]+u*.22*sin(phase*.73)-u*.25)
      positions.setZ(i,z+u*(.72*sin(phase)+.26*cos(phase*1.75)+1.5))
    }
    positions.needsUpdate=true
    flagGeo.computeVertexNormals()
  }
  flutter(0)
  updates.push(flutter)

  const rigging=new T.BufferGeometry()
  rigging.setAttribute('position',new T.Float32BufferAttribute(cloth,3))
  rigging.setAttribute('color',new T.Float32BufferAttribute(dyes,3))
  rigging.computeVertexNormals()
  const roofUV=[]
  for(let i=0;i<cloth.length;i+=3) {
    const x=cloth[i],y=cloth[i+1],z=cloth[i+2]
    roofUV.push((x-z*.41)*.19,(z*.3+y)*.33)
  }
  rigging.setAttribute('uv',new T.Float32BufferAttribute(roofUV,2))
  const sails=new T.Mesh(rigging,coloredCloth)
  sails.castShadow=sails.receiveShadow=true
  root.add(sails)
  batch(details,new T.BoxGeometry(),lumber,close)
  batch(posts,new T.CylinderGeometry(1,1,1,4,1,true),lumber,close)
  batch(lamps,new T.BoxGeometry(),new T.MeshBasicMaterial({color:new T.Color(4,2.9,1.8)}),close)

  // One depth-tested draw for the diffused glow around the lantern glass.
  const halos=new T.BufferGeometry()
  const haloOrigins=[]
  for(const [m] of lamps)haloOrigins.push(m.elements[12],m.elements[13],m.elements[14])
  halos.setAttribute('position',new T.Float32BufferAttribute(haloOrigins,3))
  const haze=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        p.z+=.21;
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(1450.*projectionMatrix[1][1]/max(.01,-p.z),2.,147.);
      }`,
    fragmentShader:`
      void main(){
        float d=length(gl_PointCoord-.5)*2.;
        float a=max(0.,exp(-4.8*d)-.009);
        gl_FragColor=vec4(1.0,.56,.16,a*.77);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  close.add(new T.Points(halos,haze))
  batch(gilded,new T.CylinderGeometry(1,1,1,8),brass,close)
  batch(boxes,new T.BoxGeometry(),lumber)
  batch(logs,new T.CylinderGeometry(1,1,1,5),lumber)
}

