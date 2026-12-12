import { trailDistance } from './terrain.js'
// The woods are grown deterministically. Firs use crossed, painted branch fans;
// the larger specimens along the path have solid bark, roots and deadwood.
export function build({scene,THREE:T,rect,circle,materials,updates,height,sun}) {
  let seed = 648241
  const rnd = () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296)
  const range = (a,b) => a + (b-a)*rnd()
  const TAU = Math.PI*2, V = T.Vector3, col = new T.Color(), up = new V(0,1,0)
  const group = new T.Group()
  group.name = 'Forbidden Forest'
  scene.add(group)
  const item = new T.Object3D(), batches = []
  function batch(geo,mat,cast=true) {
    const data = {geo,mat,cast,list:[]}
    batches.push(data)
    return data
  }
  function put(batch,x,y,z,sx,sy,sz,tone,ry=0,rx=0,rz=0) {
    item.position.set(x,y,z)
    item.rotation.set(rx,ry,rz,'YXZ')
    item.scale.set(sx,sy,sz)
    item.updateMatrix()
    batch.list.push([item.matrix.clone(),new T.Color(tone)])
  }
  function limb(batch,from,to,width,tone) {
    const axis = to.clone().sub(from)
    item.position.lerpVectors(from,to,.5)
    item.scale.set(width,axis.length(),width)
    item.quaternion.setFromUnitVectors(up,axis.normalize())
    item.updateMatrix()
    batch.list.push([item.matrix.clone(),new T.Color(tone)])
  }
  const highDetail=[]
  function flush() {
    for(const data of batches) {
      const {geo,mat,list,cast}=data
      if(!list.length) continue
      const mesh = new T.InstancedMesh(geo,mat,list.length)
      for(let i = 0; i < list.length; i++) {
        mesh.setMatrixAt(i,list[i][0])
        mesh.setColorAt(i,list[i][1])
      }
      mesh.castShadow = cast
      mesh.receiveShadow = true
      group.add(mesh)
      if(data.woodland || [fernBlade,needleFan,rootLimb,blade,litter,cap,bud].includes(data)) {
        mesh.computeBoundingBox()
        highDetail.push(mesh)
      }
      list.length = 0
    }
  }
  function canvasMap(w,h,draw) {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    draw(canvas.getContext('2d'),w,h)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    return map
  }
  const breeze={value:0}
  updates.push(t=>{breeze.value=t})
  const bark=barkMaterial(T)
  // Root flares use denser rings near the ground. Upper rings lean slightly
  // toward the prevailing wind without separating from the crown.
  const stemGeo=new T.CylinderGeometry(1,1,1,9,4,true)
  const positions=stemGeo.attributes.position, tex=stemGeo.attributes.uv
  for(let j=0;j<positions.count;j++) {
    const a=tex.getX(j)*TAU, ring=Math.round((1-tex.getY(j))*4)
    const h=[1,.51,.21,.116,0][ring]
    const r=[.23,.53,.81,1.13,1.84][ring]*(1+Math.sin(a*5+.23*ring)*.079)
    positions.setXYZ(j,Math.sin(a)*r+.094*Math.sin(13*h),h-.5,Math.cos(a)*r)
    tex.setY(j,h*3)
  }
  stemGeo.computeVertexNormals()
  const trunk = batch(stemGeo,bark)
  const wood = new T.MeshLambertMaterial()
  const twig = batch(new T.CylinderGeometry(.12,1,1,4,1,true),wood)
  const rootGeo = new T.CylinderGeometry(.08,1,1,6,3,true)
  for(let i=0;i<rootGeo.attributes.position.count;i++){
    const p=rootGeo.attributes.position, t=p.getY(i)+.5
    p.setX(i,p.getX(i)+Math.sin(t*4.7)*.31)
    p.setZ(i,p.getZ(i)+Math.sin(t*3.5)*.32)
  }
  rootGeo.computeVertexNormals()
  const rootLimb=batch(rootGeo,bark)
  // The texture is painted branch by branch, with pale highlights on upper needles.
  function foliage(map,alphaTest) {
    const mat = new T.MeshLambertMaterial({side:T.DoubleSide,map,alphaTest})
    // Leaves scatter light through their backs. Soften abrupt shading changes
    // where fans intersect and tilt the effective normals toward the sky.
    mat.onBeforeCompile = shader=>{
      shader.uniforms.breeze=breeze
      shader.vertexShader='varying vec3 vGrove; uniform float breeze;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>',`
        #include <begin_vertex>
        vGrove=(instanceMatrix*vec4(position,1.)).xyz;
        float windPhase=dot(instanceMatrix[3].xz,vec2(.43,.71));
        float amplitude=clamp(1./max(.001,length(instanceMatrix[1].xyz)),.18,1.);
        transformed.x+=uv.y*uv.y*.023*amplitude*(sin(windPhase+breeze*1.3)+.43*sin(.68*windPhase-breeze*1.87));`
      )
      shader.fragmentShader = 'varying vec3 vGrove;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float lum=dot(diffuseColor.rgb,vec3(.24,.65,.11));
        vec2 p=vGrove.xz+vGrove.y*vec2(.85,-.52);
        float shade=sin(.87*p.x+.14*p.y)*sin(1.03*p.y-.45*p.x)+.53*sin(p.x*2.13-p.y*.94)+.31*sin(p.y*7.6+p.x*4.22);
        float dapple=smoothstep(.33,1.39,shade);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(lum),.23)*(.78+dapple*.66);
      `).replace(
        '#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\nnormal = normalize(normal * .42 + mat3(viewMatrix) * vec3(0.,.83,0.));'
      )
    }
    return mat
  }
  function firMap(variant) {
    // A two-year shoot consists of short needle-bearing side twigs. Paint a
    // small reusable brush with individual needles, then comb it along each
    // bowed stem with independent rotations. The alpha silhouette carries the
    // finest details down to the closest walk camera.
    const brushes=[]
    for(let kind=0;kind<5;kind++){
      const piece=document.createElement('canvas')
      piece.width=152;piece.height=92
      const c=piece.getContext('2d')
      c.lineCap='round'
      function stroke(x,y,X,Y,w,tone) {
        c.strokeStyle=tone;c.lineWidth=w
        c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
      }
      stroke(0,46,142,46,3,'#52432e')
      for(let j=0;j<29;j++){
        const side=j%2?1:-1, x=4+4.44*j
        const length=range(.62,1.07)*(1-j/36)*31
        const X=x+length*.79, Y=46+side*length
        const hue=range(86,136), light=range(12,24)+kind*4
        stroke(x,46,X,Y,1.76,'#5a492e')
        for(let n=0;n<28;n++){
          const t=n/28
          const u=x+(X-x)*t,v=46+(Y-46)*t
          const a=side*(.86+range(-.96,.96))
          const s=range(3.5,10)
          stroke(u,v,u+Math.cos(a)*s,v+Math.sin(a)*s,range(.75,1.66),'hsl('+hue+' 28% '+(light+t*8+range(-4,7))+'%)')
        }
      }
      brushes.push(piece)
    }
    const map=canvasMap(768,1536,(c)=>{
      c.scale(2,2)
      c.lineCap='round';c.strokeStyle='#554433'
      c.beginPath();c.moveTo(192,768);c.lineTo(192,32)
      c.lineWidth=3.1;c.stroke()
      for(let i=0;i<78;i++){
        const t=1-i/79
        const y=9+t*(variant?474:589)
        const side=i%2?1:-1
        const span=Math.pow(t,.69)*range(.42,1)*(variant?162:141)+4
        const dip=span*range(-.11,.64)
        const lift=span*range(.13,.31)
        const bend=f=>y+f*dip-lift*f*f*f
        const scale=.48+span*.009
        c.save();c.translate(192,0);c.scale(side,1)
        c.lineWidth=scale*1.2
        c.beginPath();c.moveTo(0,y)
        for(let j=1;j<=8;j++) c.lineTo(j*span/8,bend(j/8))
        c.stroke()
        const count=14+span*.23
        for(let j=0;j<count;j++){
          const u=rnd(), x=u*span, h=bend(u)
          const s=scale*range(11,26)*(1.25-.75*u)
          const a=(j%2===1?1:-1)*range(.23,1.38)*(1-u*.35)
          const brush=brushes[Math.floor(range(0,5))]
          c.save();c.translate(x,h)
          c.rotate(a+Math.atan2(dip-3*lift*u*u,span))
          c.drawImage(brush,0,-s*.31,s,s*.62)
          c.restore()
        }
        c.restore()
      }
    })
    map.anisotropy=4
    return map
  }
  const plane = new T.PlaneGeometry(1,1).translate(0,.5,0)
  const firs = [0,1].map(i=>{
    const m = foliage(firMap(i),.28)
    return [batch(plane,m,false),batch(plane,m,true)]
  })
  seed=3589431729 // independent undergrowth texture stream
  // The front of each fern is a curved surface with paired serrated leaflets.
  // Use an independent random stream here so polish never moves a landmark.
  const savedSeed=seed
  seed=739
  const leafletMap=canvasMap(192,512,(c,W,H)=>{
    c.lineCap='round'
    c.fillStyle='#acb95f'
    c.beginPath()
    c.moveTo(93,512);c.lineTo(96,0);c.lineTo(99,512);c.fill()
    for(let j=0;j<29;j++) {
      const t=j/29, y=455*(1-t)
      const w=(Math.sin(t*Math.PI)*.58+1-t)*range(.85,1)*68
      for(let side of [-1,1]) {
        c.save()
        c.translate(96,y+side*3)
        c.scale(side,1)
        c.rotate(-.21-.65*t)
        const grad=c.createLinearGradient(0,0,w,0)
        grad.addColorStop(0,'hsl(91 48% '+(26+t*17)+'%)')
        grad.addColorStop(.45,'hsl(89 52% '+(31+t*14)+'%)')
        grad.addColorStop(1,'hsl(76 47% '+(49+t*16)+'%)')
        c.fillStyle=grad
        c.beginPath()
        c.moveTo(0,0)
        for(let i=1;i<=9;i++) {
          const a=i*.1, d=w*a
          const p=(1-a*a)*8
          c.lineTo(d,-p)
          c.lineTo(d+5,-p-1.7)
        }
        c.lineTo(w,-1)
        for(let i=9;i>0;i--) {
          const a=i*.1,d=w*a
          const p=(1-a*a)*7
          c.lineTo(d+4.5,p+1.65)
          c.lineTo(d,p)
        }
        c.closePath();c.fill()
        c.strokeStyle='#c9cd736e'
        c.lineWidth=1.4
        c.beginPath();c.moveTo(0,0);c.lineTo(w,0);c.stroke()
        c.restore()
      }
    }
  })
  function fan(bend,curve,leafWidth) {
    const g=new T.PlaneGeometry(1,1,1,4)
    const v=g.attributes.position
    for(let i=0;i<v.count;i++){
      const t=g.attributes.uv.getY(i)
      const sag=Math.sin(t*Math.PI)
      v.setXYZ(i,v.getX(i)*leafWidth,bend*t+curve*sag,t)
    }
    g.computeVertexNormals()
    return g
  }
  const fernBlade=batch(fan(.43,.32,.4),foliage(leafletMap,.33),false)
  const needleMap=canvasMap(384,512,(c,W,H)=>{
    c.lineCap='round'
    function stroke(x,y,u,v,w,tint) {
      c.beginPath();c.moveTo(x,y);c.lineTo(u,v)
      c.strokeStyle=tint;c.lineWidth=w;c.stroke()
    }
    stroke(192,512,192,22,5,'#483723')
    for(let i=0;i<27;i++){
      const t=i/27, y=503-465*t
      for(let s of [-1,1]) {
        const len=range(.59,1)*Math.pow(1-t,.42)*154
        const x=192+s*len, v=y-len*range(.3,.71)
        stroke(192,y,x,v,2,'#3c4834')
        for(let j=0;j<14;j++){
          const f=j/14
          const a=192+len*f*s,b=y+f*(v-y),d=range(10,38)*(1-.33*f)
          const u=a+s*d,h=b+range(-1.15,.68)*d
          const tone=range(.75,1.3)*(1+f*.16)
          stroke(a,b,u,h,3,'#435c38')
          for(let k=0;k<19;k++){
            const z=k/19,X=a+(u-a)*z,Y=b+(h-b)*z
            stroke(X,Y,X+s*range(-2,10),Y+range(-10,8),range(.75,1.9),'hsl('+range(83,153)+' 28% '+range(16,40)*tone+'%)')
          }
        }
      }
    }
  })
  const needleFan=batch(fan(-.13,.067,.85),foliage(needleMap,.33))
  seed=savedSeed
  const nearFirs=[],nearFerns=[]
  const road = [[-146.5,-134],[-146.5,-128],[-152,-125],[-159,-130],[-163,-152],[-164,-168],[-160,-185],[-171,-199],[-167,-227],[-147,-242],[-152,-265],[-174,-279],[-198,-312]]
  function roadDistance(x,z) {
    let best = Infinity
    for(let i=1;i<road.length;i++){
      const [a,b] = road[i-1], u = road[i][0]-a,v = road[i][1]-b
      const q = Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)))
      best = Math.min(best,(x-a-u*q)**2+(z-b-v*q)**2)
    }
    return Math.sqrt(best)
  }
  // A spray carries paired branches and long, fine terminal needles. Its
  // silhouette is visible from the air and between the trunks on foot.
  const sprays=canvasMap(512,512,(c,w,h)=>{
    c.lineCap='round'
    function stroke(x,y,X,Y,d,tone){
      c.lineWidth=d
      c.strokeStyle=tone
      c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
    }
    stroke(256,512,247,46,6,'#44382c')
    for(let j=0;j<52;j++){
      const t=j/52, side=j%2?1:-1
      const bx=256-t*9,by=485-t*405
      const ex=bx+side*range(92,214)*Math.pow(1-t,.52)
      const ey=by-range(53,145)*(1-.72*t)
      stroke(bx,by,ex,ey,3,'#4b422d')
      for(let k=0;k<29;k++){
        const u=k/29,x=bx+(ex-bx)*u,y=by+(ey-by)*u
        const X=x+side*range(7,36),Y=y+range(-46,29)
        const tone=range(17,31)+t*7+u*5
        stroke(x,y,X,Y,2.2,'#35472b')
        for(let i=0;i<20;i++){
          const f=i/20,px=x+(X-x)*f,py=y+(Y-y)*f
          stroke(px,py,px+side*range(-3,12),py+range(-12,8),range(.6,1.68),'hsl('+range(87,145)+' 23% '+(tone+range(-7,12))+'%)')
        }
      }
    }
  })
  // Keep the upper crowns irregular in plan. Each bough bends twice, with
  // different pitch and roll. There is no smooth surface enclosing the tree.
  const crownGeo=new T.PlaneGeometry(1,1,1,2)
  for(let i=0;i<crownGeo.attributes.position.count;i++){
    const s=crownGeo.attributes.uv.getY(i)
    crownGeo.attributes.position.setXYZ(i,crownGeo.attributes.position.getX(i)*.89,Math.sin(s*3.14)*.086-s*.17,s)
  }
  crownGeo.computeVertexNormals()
  const crown=batch(crownGeo,foliage(sprays,.31),false)
  const farStem=batch(new T.CylinderGeometry(.23,1,1,5,1,true),bark,false)
  const pineArm=batch(new T.CylinderGeometry(.62,1,1,6,1,true),bark)
  const pineTwigs=batch(new T.CylinderGeometry(.075,1,1,5,1,true),bark)
  // Short leafy shoots taper away from the twig. Separate lobes of leaves
  // admit sky between them instead of closing the outline into a ball.
  function sprayTexture(pine){
    return canvasMap(512,512,(c,W,H)=>{
      c.lineCap='round'
      const clusters=[]
      function twig(x,y,a,s,n){
        const X=x+s*Math.cos(a),Y=y+s*Math.sin(a)
        c.strokeStyle='#624f43'
        c.lineWidth=1.6+n*1.14
        c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
        if(n<2)clusters.push([X,Y,a])
        if(n===0) return
        for(let j=-1;j<=1;j++)twig(X,Y,a+j*range(.36,.86)+range(-.18,.18),s*range(.51,.75),n-1)
      }
      for(let j=0;j<8;j++) twig(254,272,j*TAU/8+range(-.25,.25),range(43,87),3)
      for(const [x,y,a] of clusters){
        if(pine){
          c.save()
          c.translate(x,y);c.rotate(a+1.57)
          const w=range(29,88)
          c.drawImage(sprays.image,-w*.5,-w*.71,w,w)
          c.restore()
        } else {
          const tint=range(38,83),d=range(11,27)
          for(let j=0;j<38;j++){
            const u=x+range(-d,d),v=y+range(-d,d)
            c.fillStyle='hsl('+range(52,88)+' 18% '+(tint+(256-v)*.093+range(-12,12))+'%)'
            c.beginPath()
            c.ellipse(u,v,range(1.6,4.4),range(3.8,8.3),a+range(-.85,.85),0,TAU)
            c.fill()
          }
        }
      }
    })
  }
  const branchFan=new T.PlaneGeometry(1,1,2,2)
  const fanPos=branchFan.attributes.position
  for(let j=0;j<fanPos.count;j++){
    fanPos.setZ(j,.21-.59*(fanPos.getX(j)**2+fanPos.getY(j)**2))
  }
  branchFan.computeVertexNormals()
  const pineTuft=batch(branchFan,foliage(sprayTexture(true),.23))
  const leaf=batch(branchFan,foliage(sprayTexture(false),.27))
  seed=2219161305
  // This stream is dedicated to tree placement. Per-tree variation below
  // comes from a local stream to keep the trail and cottage layout stable.
  function scotsPine(x,y,z,h,a){
    const prev=seed
    seed=Math.abs(Math.round(x*98261+z*473891))
    const pads=9+Math.floor(rnd()*4)
    const wind=range(.028,.077)*h
    const tint=col.setHSL(range(.125,.27),.19,range(.32,.58)).getHex()
    const start=new V(x,y+.56*h,z)
    const top=new V(x+wind,y+h*.91,z)
    limb(pineArm,start,top,h*.009,0xf6c49c)
    for(let j=0;j<pads;j++){
      const t=j/pads,ang=a+2.39996*j+range(-.4,.4)
      const A=start.clone().lerp(top,t)
      const reach=h*range(.16,.29)*(1-t*.7)
      const B=A.clone().add(new V(.46*Math.cos(ang)*reach,h*range(.007,.077),.46*Math.sin(ang)*reach))
      const C=A.clone().add(new V(Math.cos(ang)*reach,h*range(.068,.135),Math.sin(ang)*reach))
      limb(pineArm,A,B,h*.0076*(1-t*.52),0xfcd2b7)
      limb(pineTwigs,B,C,h*.0057,0xe2b088)
      const s=h*range(.24,.39)
      for(let k=0;k<3;k++) {
        const q=ang+k*2.094
        put(pineTuft,C.x+.17*s*Math.cos(q),C.y+.067*s*rnd(),C.z+.15*s*Math.sin(q),
            s,s*range(.53,.88),s,tint,q,k===2?-1.38:range(-.83,-.21),range(-.38,.38))
      }
    }
    seed=prev
  }
  function deciduous(x,z,h,tint) {
    const y=height(x,z), angle=TAU*rnd(),prev=seed
    const warm=angle<2.9
    const trunkTint=warm?0xf2d2ae:0xece4d9
    put(trunk,x,y+h*.35-.41,z,h*.024,h*.72+1.25,h*.024,trunkTint,angle)
    circle(x,z,h*.024)
    const count=7+Math.floor(rnd()*3)
    for(let i=0;i<count;i++) {
      const t=i/count,a=angle+i*2.4,r=h*range(.12,.29)*(1-t*.74)
      const A=new V(x,y+h*(.24+t*.45),z)
      const B=new V(x+Math.cos(a)*r*.63,A.y+h*range(.08,.21),z+Math.sin(a)*r*.63)
      const C=new V(x+Math.cos(a+.12)*r,y+h*(.53+t*.42),z+Math.sin(a+.12)*r)
      limb(pineArm,A,B,h*.012*(1-t*.62),trunkTint)
      limb(pineTwigs,B,C,h*.008*(1-t*.52),trunkTint)
      const s=h*range(.32,.52)
      for(let k=0;k<3;k++){
        const u=a+k*2.094,w=range(.77,1.29)*s
        const leafTint=col.set(tint).multiplyScalar(.64+.37*t+range(-.16,.17))
        put(leaf,C.x+Math.cos(u)*s*.13,C.y+range(-.074,.09)*s,C.z+Math.sin(u)*s*.13,w,w*.87,w,leafTint,u,k===2?-1.4:range(-.71,.22),range(-.42,.42))
      }
    }
    seed=prev
    for(let i=0;i<28;i++)rnd()
  }
  function tree(x,z,scale=1) {
    const roadDist = roadDistance(x,z)
    const border = Math.hypot(x+145,z+139) - 24
    const glade = Math.hypot(x+152,z+265)
    if(roadDist<3.15 || border<0 || glade<12 || (border<7 && rnd()<.6)) return
    const y = height(x,z)
    if(y<4) return
    const near = scale<1 || roadDist<24 || border<18 || glade<32
    const v = Number(rnd()<.42)
    const size = scale*range(10,26)*(1+.17*Math.cos(x*.054+z*.093)+.11*Math.cos(z*.07))
    const w = size*range(.42,.66), angle = rnd()*TAU
    const color = col.setHSL(range(.19,.46), range(.09,.32),range(.33,.63)).getHex()
    const isPine=near && ((angle<1.97 && size>11.2) || scale<1 && angle<2.6)
    if(isPine) {
      scotsPine(x,y,z,size,angle)
    } else {
      const h=size*(.96+.12*Math.sin(angle*4.27))
      const spread=w*(v?.98:1.13)
      for(let p=0;p<3;p++) {
        put(firs[v][Number(near)],x,y-.75,z,spread,h,w,color,angle+p*Math.PI/3)
      }
      for(let j=0;j<(near?9:4);j++){
        const a=angle+2.39996*j
        const q=.35+.105*(j%5)+.12*Math.cos(a*1.63)
        const s=spread*(.47-.31*q)*(.86+.17*Math.sin(a))
        put(crown,x,y+h*q,z,s,s,s,color,a,Math.sin(a*3.82)*.46,Math.cos(a*1.76)*.58)
      }
    }
    if(!near) put(farStem,x,y+size*.32-.66,z,size*.014,size*.66+1.25,size*.014,0xbd9f84,angle)
    circle(x,z,size*.017+.07)
    if(near) {
      nearFirs.push([x,y,z,size,color,angle,isPine])
      const bark = col.setHSL(.065,.19,range(.2,.34)).getHex()
      put(trunk,x,y+size*.33-1,z,size*.02,size*.66+1.6,size*.02,col.set(bark).multiplyScalar(4.7),angle)
      if(roadDist<11 || glade<21) {
        for(let i=0;i<6;i++) {
          const a = angle+i*TAU/6
          const l = size*range(.037,.104)
          const ex=x+l*Math.cos(a),ez=z+l*Math.sin(a)
          limb(rootLimb,new V(x,y+size*.046,z),new V(ex,height(ex,ez)-.17,ez),size*.014,0xd1c4a3)
          const h = y+range(.12,.35)*size
          limb(twig,new V(x,h,z),new V(ex,h+range(-.6,.65),ez),size*.004,bark)
        }
      }
    }
  }
  for(let x=-361;x<94;x+=5.6) {
    for(let z=-400;z<108;z+=5.6) {
      const edge = Math.cos(x*.077+z*.05)*16+Math.sin(z*.09)*8+range(-9,9)
      if(z>-163+edge && x>-198+edge) continue
      if(rnd()<.12) continue
      tree(x+range(-2.5,2.5),z+range(-2.5,2.5))
    }
  }
  // The trail lies on a triangular, three-metre grid on this part of the
  // highland mesh. Sample its actual diagonal rather than a smooth spline.
  const cache=new Map()
  function sample(x,z) {
    const k=x*1000+z
    if(!cache.has(k)) cache.set(k,height(x,z))
    return cache.get(k)
  }
  function floorAt(x,z) {
    if(x> -100 || x< -340 || z> -100 || z< -340) return height(x,z)
    const X=Math.floor((x+100)/3)*3-100, Z=Math.floor((z+100)/3)*3-100
    const u=(x-X)/3,v=(z-Z)/3
    const a=sample(X,Z), b=sample(X+3,Z), c=sample(X,Z+3), d=sample(X+3,Z+3)
    if(Math.abs(a-d)<Math.abs(b-c)) return a+(b-a)*u+(c-a)*v+(a+d-b-c)*Math.min(u,v)
    return a+(b-a)*u+(c-a)*v+(a+d-b-c)*Math.max(0,u+v-1)
  }
  // Foot-worn earth. The outer verge carries a denser carpet of needles.
  const previous=seed
  const humus=canvasMap(512,512,(c,W,H)=>{
    c.fillStyle='#d7cab7'
    c.fillRect(0,0,W,H)
    for(let i=0;i<31000;i++) {
      const x=rnd()*W, y=rnd()*H, s=i<1500?range(4,19):range(.5,3.5)
      c.globalAlpha=i<1500?.12:range(.16,.65)
      c.fillStyle=rnd()<.69?'#604d3c':'#f7ede3'
      c.fillRect(x,y,s,s*range(.45,.89))
    }
    c.lineCap='round'
    for(let j=0;j<6400;j++) {
      const x=rnd()*W, y=rnd()*H, a=rnd()*TAU
      if(Math.abs(x-256)*.0038<rnd()*.65) continue
      const l=range(2,13), X=x+l*Math.cos(a), Y=y+l*Math.sin(a)
      c.globalAlpha=range(.32,.84)
      c.strokeStyle=rnd()<.56?'#4f4739':'#f8e3c1'
      c.lineWidth=range(.48,2.1)
      c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
    }
    c.globalAlpha=1
  })
  humus.wrapS=humus.wrapT=T.RepeatWrapping
  humus.anisotropy=4
  seed=previous
  // Exposed rock, sword ferns, foxfire and woody debris crowd the verge.
  const stone = batch(new T.IcosahedronGeometry(1),new T.MeshStandardMaterial({map:humus,normalMap:bark.normalMap,roughness:.93}))
  const fernMap = canvasMap(256,256,c=>{
    for(let i=-5;i<=5;i++) {
      const n = i*.2
      const bx = 128+106*n
      const by = 20+145*n*n+range(-18,18)
      const point = s=>[128+(bx-128)*s,256+(by-256)*s-125*n*n*s*(1-s)]
      c.beginPath()
      c.moveTo(128,256)
      c.quadraticCurveTo((128+bx)/2,(by+256)/2-62*n*n,bx,by)
      c.strokeStyle = '#7c8848'
      c.lineWidth = 3
      c.stroke()
      for(let k=1;k<19;k++) {
        const s = k/19
        const [x,y] = point(s)
        const [nx,ny] = point(s+.066)
        const angle = Math.atan2(ny-y,nx-x)
        const len = (1-s)*16+7
        for(let dir of [-1,1]) {
          c.save()
          c.translate(x,y)
          c.rotate(angle+dir*.94)
          c.beginPath()
          c.moveTo(0,0)
          c.quadraticCurveTo(len*.55,-8,len,0)
          c.quadraticCurveTo(len*.46,6,0,0)
          c.fillStyle = 'hsl('+range(68,109)+' 38% '+(22+s*28+rnd()*9)+'%)'
          c.fill()
          c.restore()
        }
      }
    }
  })
  const frond = batch(plane,foliage(fernMap,.42),false)
  const lichen=new T.IcosahedronGeometry(1,1)
  const rockPos=lichen.attributes.position
  for(let j=0;j<rockPos.count;j++) {
    const x=rockPos.getX(j),y=rockPos.getY(j),z=rockPos.getZ(j)
    const r=1+.117*Math.cos(7*x+3*z)*Math.sin(5*y-x)
    rockPos.setXYZ(j,x*r,y*r,z*r)
  }
  lichen.computeVertexNormals()
  const boulder=batch(lichen,stone.mat)
  const cap = batch(new T.SphereGeometry(1,8,3,0,TAU,0,1.88),new T.MeshLambertMaterial({emissive:0x281508}))
  const bud = batch(new T.CylinderGeometry(.4,.64,1,5,1,true),wood)
  function fern(x,z,size) {
    const y = floorAt(x,z)-size*.045
    const tone = col.setHSL(range(.115,.36),.28,range(.56,.9)).getHex(), a = rnd()*TAU
    if(roadDistance(x,z)<5.6 || Math.hypot(x+145,z+139)<19) {
      nearFerns.push([x,y,z,size,tone,a])
    } else for(let i=0;i<3;i++) put(frond,x,y,z,size,size*.7,size,tone,a+i*2.1,-.31)
  }
  function fungus(x,z,s) {
    const y = floorAt(x,z)
    put(bud,x,y+s*.34,z,s*.28,s*.88,s*.28,0xe5d5b0)
    put(cap,x,y+s*.79,z,s*.54,s*.41,s*.54,rnd()>.55?0xc7632f:0xb72a1e,0,range(-.35,.35))
  }
  for(let i=0;i<4800;i++){
    const x = range(-195,-124), z=range(-280,-145)
    const d = roadDistance(x,z)
    if(d>19 || d<1.34 || Math.hypot(x+145,z+139)<19) continue
    const y = height(x,z)
    if(rnd()<.135) {
      const s = range(.095,.67)
      put(s>.416?boulder:stone,x,y,z,s,s*.64,s*1.36,col.setHSL(range(.13,.29),.21,range(.18,.4)),rnd()*TAU,rnd())
    } else if(rnd()<.046) {
      for(let j=0;j<5;j++) fungus(x+range(-.34,.34),z+range(-.34,.34),range(.11,.39))
    } else fern(x,z,range(.45,1.64))
  }
  function path(points,span,color){
    const curve = new T.CatmullRomCurve3(points.map(([x,z])=>new V(x,0,z)))
    const pos=[], tint=[], index=[],uv=[]
    const steps=Math.ceil(curve.getLength()/.72)
    for(let i=0;i<=steps;i++) {
      const t = i/steps, ctr=curve.getPointAt(t), normal=curve.getTangentAt(t).cross(up)
      const w = span*range(.87,1.1)
      for(let j=0;j<=6;j++) {
        const x = ctr.x+w*(j/3-1)*normal.x
        const z = ctr.z+w*(j/3-1)*normal.z
        pos.push(x,floorAt(x,z)+.049,z)
        uv.push(j/6,i*.18)
        col.set(color).multiplyScalar(range(.69,1.15))
        tint.push(col.r,col.g,col.b,Math.min(1,j*.61,(6-j)*.61,(steps-i)*.27))
        const k=i*7+j
        if(i>0 && j>0) index.push(k-8,k-1,k,k-8,k,k-7)
        if(i>0 && j>0 && j<6 && rnd()<.41) {
          const s = range(.025,.113)
          put(stone,x,floorAt(x,z)+.045,z,s,s*.48,s*1.45,0x625443,range(0,TAU))
        }
      }
    }
    const ribbon = new T.BufferGeometry()
    ribbon.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    ribbon.setAttribute('color',new T.Float32BufferAttribute(tint,4))
    ribbon.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    ribbon.setIndex(index)
    ribbon.computeVertexNormals()
    const mat = new T.MeshLambertMaterial({map:humus,vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4})
    const mesh = new T.Mesh(ribbon,mat)
    mesh.receiveShadow = true
    group.add(mesh)
  }
  path([[-146.5,-134],[-146.5,-129],[-146.5,-123]],1.67,0x967853)
  path([[-146.5,-125],...road.slice(2)],1.83,0x967352)

  const branch = batch(new T.CylinderGeometry(.72,1,1,8,1,false),bark)
  function oak(x,z,size) {
    const base = new V(x,height(x,z)-1,z)
    const bark = 0xf8eada
    circle(x,z,size*1.1)
    function bough(origin,dir,radius,depth) {
      const dest = origin.clone().add(dir)
      const skin = depth>2 ? branch : twig
      const withCuff = dir.clone().normalize().multiplyScalar(radius*.43)
      limb(skin,origin.clone().sub(withCuff),dest.clone().add(withCuff),radius*(depth>2?1:.56),depth>2?bark:0x504039)
      if(depth===1) return
      const a = rnd()*TAU
      for(let k=0;k<2;k++) {
        const angle = a+k*Math.PI
        const d=dir.clone().multiplyScalar(.76)
        const length=dir.length()*.62
        d.x+=length*Math.cos(angle)
        d.z+=length*Math.sin(angle)
        d.y+=range(-.16,.55)*length
        d.setLength(dir.length()*range(.58,.86))
        bough(dest,d,radius*(k?.59:.76),depth-1)
      }
    }
    let knot = base.clone()
    for(let j=0;j<5;j++) {
      const end=knot.clone().addScaledVector(new V(range(-.63,.65),1.37,range(-.52,.52)),size)
      const r = size*(1.41-.18*j)
      limb(branch,knot.clone().addScaledVector(up,-.21*size),end.clone().addScaledVector(up,.19*size),r,bark)
      knot=end
      if(j>=2) for(let k=0;k<3;k++) {
        const a=k*2.1+j*.84
        const d=new V(Math.cos(a)*2.5,range(.35,2.7),Math.sin(a)*2.5).multiplyScalar(size)
        bough(knot,d,size*.51,j===4?6:5)
      }
    }
    for(let i=0;i<11;i++){
      const a = i*TAU/11, l=size*range(1.33,2.55)
      const mid=base.clone().add(new V(l*Math.cos(a),size*.52+1,l*Math.sin(a)))
      const end=mid.clone().add(new V(l*Math.cos(a+.52),0,l*Math.sin(a+.52)))
      end.y=height(end.x,end.z)-.18
      limb(branch,base.clone().addScaledVector(up,2.3*size),mid,.55*size,bark)
      limb(rootLimb,mid,end,.44*size,bark)
    }
  }
  oak(-157,-264,1.7)
  oak(-168,-189,1.13)
  oak(-163,-208,.86)
  oak(-157,-157,.72)
  oak(-177,-233,.8)
  const glow = canvasMap(64,64,c=>{
    const g = c.createRadialGradient(32,32,0,32,32,32)
    g.addColorStop(0,'#ffffff')
    g.addColorStop(.09,'#ffffff')
    g.addColorStop(.16,'#ffffff85')
    g.addColorStop(.32,'#ffffff26')
    g.addColorStop(1,'#ffffff00')
    c.fillStyle=g
    c.fillRect(0,0,64,64)
  })
  const motes = [], colors=[]
  for(let j=0;j<720;j++){
    const [x,z] = road[3+Math.floor(rnd()*9)]
    const px = x+range(-11,11), pz = z+range(-11,11)
    motes.push(px,height(px,pz)+range(.15,4.38),pz)
    colors.push(...col.set(rnd()<.75 ? 0xffcf6d : 0x94ffeb).multiplyScalar(range(.61,2.5)).toArray())
  }
  const cloud = new T.BufferGeometry()
  cloud.setAttribute('position',new T.Float32BufferAttribute(motes,3))
  cloud.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const dust = new T.Points(cloud,new T.PointsMaterial({size:.214,vertexColors:true,map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  group.add(dust)
  updates.push(t=>{
    for(let i=0;i<motes.length;i+=3) {
      const a = t*.55+i*1.78
      cloud.attributes.position.setXYZ(i/3,motes[i]+Math.sin(a)*.33,motes[i+1]+Math.sin(a*.7)*.23,motes[i+2]+Math.cos(a)*.4)
    }
    cloud.attributes.position.needsUpdate = true
  })
  // Will-o'-the-wisps drift between the roots. The pale core climbs inside
  // several transparent streamers. Each trail follows the wisp's actual path.
  const wispAnchors=[
    [-160,-148,.81],[-162,-161,1.54],[-166,-174,1.17],[-158,-188,.86],
    [-164,-194,1.45],[-173,-199,.93],[-168,-207,1.56],[-172,-219,.87],
    [-162,-232,1.17],[-146,-242,1.28],[-149,-257,1.58],[-155,-267,.72],
    [-162,-273,1.86],[-162,-133,1.32],[-131,-154,.78]
  ].map(([x,z,h])=>new V(x,floorAt(x,z)+h,z))
  const lightClock={value:0},lightStrength={value:1}
  const blueFire=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{clock:lightClock,power:lightStrength},
    vertexShader:`
      varying vec2 v;
      varying float phase;
      varying float fade;
      void main(){
        phase=float(gl_InstanceID)*23.7;
        vec4 center=modelViewMatrix*instanceMatrix[3];
        float d=-center.z;
        fade=smoothstep(.55,2.2,d)*(1.-smoothstep(22.,56.,d));
        center.xy+=position.xy*(1.14+.13*sin(phase));
        gl_Position=projectionMatrix*center;
        v=uv-.5;
      }
    `,
    fragmentShader:`
      varying vec2 v;
      varying float phase;
      varying float fade;
      uniform float clock;
      uniform float power;
      void main(){
        float age=clock*2.57+phase;
        float h=max(v.y,0.);
        float r=length(v);
        float pulse=.76+.17*sin(age)+.07*cos(3.31*age);
        vec2 p=v;
        p.x+=h*(.21*sin(age-h*15.)+.075*sin(age*1.7-h*37.));
        float wick=length(p*vec2(1.34,.77));
        float pearl=exp(-wick*wick*2950.);
        float tail=0.;
        for(int j=0;j<3;j++){
          float i=float(j);
          float line=p.x+(.012+h*.065)*sin(i*2.094+21.*h-age);
          float width=.006+.007*(1.-smoothstep(0.,.27,h));
          tail+=exp(-line*line/(width*width))*(1.-smoothstep(.02,.19+.038*sin(i+age),h));
        }
        tail*=smoothstep(-.022,.015,v.y);
        float halo=exp(-r*11.)*(1.-smoothstep(.22,.5,r));
        float beam=exp(-abs(v.y)*380.-abs(v.x)*12.);
        vec3 ice=mix(vec3(.054,.41,.82),vec3(.095,.96,.78),.54+.46*sin(phase));
        vec3 color=ice*(.56*halo+.48*tail+.27*beam)+vec3(.65,1.,1.)*pearl*3.4;
        gl_FragColor=vec4(color,fade*pulse*power);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  })
  const lights=new T.InstancedMesh(new T.PlaneGeometry(1,1),blueFire,wispAnchors.length)
  lights.name='Blue foxfire'
  lights.frustumCulled=false
  lights.renderOrder=5
  group.add(lights)
  const following=new T.BufferGeometry(),wake=[],wakeColors=[]
  const pooled=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({
    color:0x4cc8ca,map:glow,transparent:true,opacity:.23,depthWrite:false,blending:T.AdditiveBlending
  }),wispAnchors.length)
  pooled.frustumCulled=false
  group.add(pooled)
  for(let i=0;i<wispAnchors.length;i++)for(let j=0;j<32;j++){
    const k=(1-j/32)**2
    wake.push(0,0,0)
    wakeColors.push(.09*k,.62*k,.96*k)
  }
  following.setAttribute('position',new T.Float32BufferAttribute(wake,3))
  following.setAttribute('color',new T.Float32BufferAttribute(wakeColors,3))
  const trails=new T.Points(following,new T.PointsMaterial({size:.105,map:glow,vertexColors:true,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  trails.frustumCulled=false
  trails.renderOrder=4
  group.add(trails)
  const focus=new V()
  function drift(i,t){
    const a=i*19.31+t*.72,b=i*5.37+t*.51
    focus.copy(wispAnchors[i])
    focus.x+=Math.sin(a)*.97+.18*Math.cos(2.74*b)
    focus.y+=Math.sin(a*1.78)*.26+Math.sin(b*3.19)*.095
    focus.z+=Math.cos(b)*.87+.27*Math.sin(a*2.1)
  }
  updates.push((t,dt,camera)=>{
    const p=camera.position
    const close=p.z< -68 && p.z> -351 && Math.abs(p.x+152)<75 && p.y<62
    lights.visible=trails.visible=pooled.visible=close
    if(!close)return
    lightStrength.value=sun?.intensity>2 && sun.position.y>200?.65:1
    lightClock.value=t
    for(let i=0;i<wispAnchors.length;i++){
      drift(i,t)
      lights.setMatrixAt(i,item.matrix.makeTranslation(focus.x,focus.y,focus.z))
      const x=focus.x,z=focus.z,y=floorAt(x,z)
      const slope=new V(floorAt(x-.5,z)-floorAt(x+.5,z),1,floorAt(x,z-.5)-floorAt(x,z+.5)).normalize()
      item.position.set(x,y+.083,z)
      item.quaternion.setFromUnitVectors(up,slope)
      item.scale.set(3,1,3)
      item.updateMatrix()
      pooled.setMatrixAt(i,item.matrix)
      for(let j=0;j<32;j++){
        drift(i,t-j*.032)
        const u=j/32,v=t*3+i+j*2.4
        following.attributes.position.setXYZ(i*32+j,focus.x+Math.sin(v)*.12*u,focus.y+u*(.13+.15*Math.cos(v)),focus.z)
      }
    }
    pooled.instanceMatrix.needsUpdate=lights.instanceMatrix.needsUpdate=following.attributes.position.needsUpdate=true
  })
  // A few clusters of foxfire mark the outer bends, low enough that the
  // trail remains legible. Fine gills are brighter beneath each dark cap.
  const fungiShader=new T.MeshStandardMaterial({color:0x5d9482,side:T.DoubleSide,roughness:.49})
  fungiShader.onBeforeCompile=shader=>{
    shader.uniforms.moonTime=lightClock
    shader.vertexShader='varying vec2 gillUV; varying float gillPhase;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\ngillUV=uv; gillPhase=dot(instanceMatrix[3].xz,vec2(1.6,.87));'
    )
    shader.fragmentShader='varying vec2 gillUV; varying float gillPhase; uniform float moonTime;\n'+shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float filament=pow(abs(sin(47.1239*gillUV.x+.21*sin(gillUV.y*4.))),5.);
      float pulse=.74+.26*cos(gillPhase+moonTime*.91);
      float edge=exp(-52.*gillUV.y*gillUV.y);
      float light=.073+(.38+.38*filament)*(1.-smoothstep(.12,.71,gillUV.y))+.76*edge;
      totalEmissiveRadiance+=vec3(.025,.54,.41)*light*pulse;
      `
    )
  }
  const spores=[],caps=batch(new T.SphereGeometry(1,10,4,0,TAU,0,1.9),fungiShader,false)
  const rootlets=batch(new T.CylinderGeometry(.36,.49,1,6,1,true),new T.MeshLambertMaterial({
    color:0x568b82,emissive:0x184840
  }),false)
  const beforeFungi=seed
  seed=9417
  for(const [x,z] of [[-164.1,-192.6],[-169,-193.1],[-173.2,-201.5],[-162,-179.2],[-150,-251],[-161.7,-231],[-160.4,-143.8],[-157.1,-262]]){
    const turn=TAU*rnd()
    for(let j=0;j<9;j++){
      const a=turn+j*2.4,b=Math.sqrt(j)*range(.10,.28)
      const X=x+Math.cos(a)*b,Z=z+Math.sin(a)*b
      const y=floorAt(X,Z),h=range(.22,.53)*(1-j*.046),s=h*range(.31,.49)
      put(rootlets,X,y+h*.37,Z,s*.42,h*.92,s*.42,0xe1ede6)
      put(caps,X,y+h*.76,Z,s,h*.39,s,0x9ccdba,a,range(-.26,.29))
      spores.push(X,y+h*.75,Z)
    }
  }
  seed=beforeFungi
  caps.woodland=rootlets.woodland=true
  const softGlow=new T.BufferGeometry()
  softGlow.setAttribute('position',new T.Float32BufferAttribute(spores,3))
  const gillGlow=new T.Points(softGlow,new T.PointsMaterial({
    size:1.38,map:glow,color:0x4cffce,opacity:.105,transparent:true,depthWrite:false,blending:T.AdditiveBlending
  }))
  gillGlow.name='Foxfire at the path edge'
  group.add(gillGlow)
  updates.push((t,dt,camera)=>{
    gillGlow.visible=lights.visible
    gillGlow.material.opacity=(.081+.023*Math.sin(t*.83))*lightStrength.value
  })
  // October harvest in the keeper's kitchen garden.
  const pumpkinGeo = new T.SphereGeometry(1,27,10)
  const coord = pumpkinGeo.attributes.position
  for(let j=0;j<coord.count;j++) {
    const x=coord.getX(j), y=coord.getY(j), z=coord.getZ(j)
    const ridge=.91+.09*Math.cos(9*Math.atan2(z,x))
    coord.setXYZ(j,x*ridge,y*(1-.25*y**8),z*ridge)
  }
  pumpkinGeo.computeVertexNormals()
  const pumpkin = batch(pumpkinGeo,new T.MeshStandardMaterial({roughness:.74,bumpMap:humus,bumpScale:.019}))
  const fence = batch(new T.BoxGeometry(),new T.MeshStandardMaterial({map:humus,bumpMap:humus,bumpScale:.04}))
  const pole = batch(new T.CylinderGeometry(.77,1,1,6),wood)
  const mud = batch(new T.CylinderGeometry(.91,1,1,14),wood,false)
  const shadowMap = canvasMap(64,64,c=>{
    const g = c.createRadialGradient(32,32,0,32,32,32)
    g.addColorStop(0,'#000000ee')
    g.addColorStop(.55,'#0000009f')
    g.addColorStop(1,'#00000000')
    c.fillStyle=g
    c.fillRect(0,0,64,64)
  })
  const shade = batch(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false}),false)
  put(shade,-146.5,24.012,-138.25,15,15,1,0xffffff,0,-Math.PI/2)
  put(shade,-141.3,24.012,-143.45,12,12,1,0xffffff,0,-Math.PI/2)
  function squash(x,z,r,y=24.08) {
    const angle=rnd()*TAU
    const tint=col.setHSL(range(.038,.088),range(.77,.97),range(.34,.49),T.SRGBColorSpace)
    const h = r*range(.74,1.1)
    put(pumpkin,x,y+h*.72,z,r,h,r,tint,angle,range(-.22,.22))
    put(branch,x,y+h*1.57,z,r*.11,h*.47,r*.10,0x574225,angle,.52)
    put(shade,x,y+.01,z,r*3.35,r*3.35,1,0xffffff,0,-Math.PI/2)
    if(r>.43) circle(x,z,r*.8)
  }
  for(let row=0;row<3;row++) {
    const z=-130.5+row*2.35
    put(mud,-135,23.97,z,5.84,.22,1.25,0x593b21)
    for(let j=0;j<8;j++) {
      const x=-140+j*1.38+range(-.13,.13)
      squash(x,z+range(-.24,.24),range(.32,.81))
      fern(x+.48,z+.32,range(.43,.89))
      fern(x-.25,z-.41,range(.46,.9))
    }
  }
  squash(-144.1,-132.8,.43,24)
  squash(-143.4,-132.6,.28,24)
  squash(-150.6,-132.5,.65,24)
  for(const [x,z,dx,dz,count] of [[-141,-132,2,0,6],[-129,-132,0,2,4],[-129,-124,-2,0,6],[-141,-132,0,2,1],[-141,-124,0,-2,1]]) {
    for(let i=0;i<count;i++) {
      const a=x+dx*i, b=z+dz*i, yaw=dx?0:Math.PI/2
      for(let j=0;j<2;j++) {
        put(fence,a+dx*.5,24.43+j*.46,b+dz*.5,2.16,.127,.076,0x735337,yaw,0,range(-.058,.058))
      }
      put(pole,a,24.55,b,.12,range(1.17,1.47),.12,0x57361e,rnd(),range(-.098,.098))
      fern(a,b,range(.5,1.17))
    }
    put(pole,x+dx*count,24.56,z+dz*count,.12,1.34,.12,0x4b2a1c)
    rect(x+dx*count/2,z+dz*count/2,Math.abs(dx)*count+.14,Math.abs(dz)*count+.14)
  }
  for(let j=0;j<430;j++) {
    const t=range(0,TAU),r=range(6,24)
    const x=-145+Math.cos(t)*r,z=-139+Math.sin(t)*r
    if(x>-143 && z>-134 && x<-126 && z<-122 || Math.abs(x+146.5)<2.4 && z>-135 || roadDistance(x,z)<2 || Math.hypot(x+141.3,z+143.45)<4.25) continue
    fern(x,z,range(.35,.91))
  }
  // Low pockets of rowan and birch soften the tree line around both footways.
  for(const [cx,cz,r,n] of [
    [-138,54,27,32],[-97,32,13,8],[-125,-27,24,29],[-164,-48,28,51],
    [-112,-95,17,11],[-156,-102,16,15],[-183,9,32,45],[-99,-157,21,27],
    [-52,-155,19,22],[62,-181,36,49],[103,-121,28,28],[137,-92,16,13],
    [119,-39,27,31],[115,49,22,20],[154,38,19,19],[163,-145,19,16],
    [-241,77,24,38],[-269,-113,39,49],[-243,-230,32,27],[83,-250,27,31]
  ]) {
    const placed=[]
    for(let i=0;i<n;i++){
      const a=rnd()*TAU,d=r*Math.sqrt(rnd()),x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d
      if(height(x,z)<6 || Math.abs(height(x+2,z)-height(x-2,z))>2.9 ||
        Math.abs(height(x,z+2)-height(x,z-2))>2.9 || trailDistance(x,z)<4.2 || Math.hypot(x+145,z+139)<25 ||
        placed.some(([u,v])=>(x-u)**2+(z-v)**2<13)) continue
      placed.push([x,z])
      if(rnd()<.31) {
        tree(x,z,.75)
      } else {
        const tint = col.setHSL(rnd()<.35?range(.047,.122):range(.154,.239),range(.37,.65),range(.34,.62)).getHex()
        deciduous(x,z,range(7.4,15.8),tint)
      }
    }
  }
  // Windseeded saplings thin out into the heather. The last treeline recedes
  // in pockets around the stadium instead of ending along a straight line.
  seed=23847325
  for(let i=0;i<455;i++){
    const z=range(-411,-131)
    const x=range(81,172)+Math.cos(z*.051)*23
    if(x>107+Math.cos(z*.036)*33+Math.max(0,-z-170)*.38 || trailDistance(x,z)<5)continue
    if(Math.hypot((x-234)/80,(z+80)/127)<1)continue
    tree(x,z)
  }
  // Windbreaks enclosing the village. Keep the platform, streets and
  // approach clear and let the snow line continue through distant trees.
  seed=5245182
  for(let i=0;i<2040;i++){
    const x=range(-142,190),z=range(213,556),dx=Math.abs(x-22)
    if(z<301&&(dx<10+Math.sin(z*.071)*2||dx>48||z<234&&dx<18))continue
    if(z>=301&&z<392&&dx<39)continue
    if(z>=392&&z<433&&dx<(z<420?56:88))continue
    if(z>=302&&rnd()<.28||height(x,z)<6)continue
    tree(x,z,range(1,1.24))
  }
  seed=9241
  for(const [x,y,z,r,tone,a] of nearFerns) {
    for(let j=0;j<7;j++) {
      const w=r*range(.43,.75)
      put(fernBlade,x,y,z,w,w*range(.9,1.3),w,tone,a+j*2.4,range(-.51,.37))
    }
  }
  const leafTint=new T.Color(0xadc4a7)
  for(const [x,y,z,h,color,a,isPine] of nearFirs) {
    if(isPine)continue
    for(let i=0;i<17;i++) {
      const angle=a+i*2.4
      const s=h*range(.092,.167)*(1-.023*i)
      const baseY=y+Math.max(2.7,h*(.21+i*.024))
      const sheen=col.set(color).lerp(leafTint,.57)
      put(needleFan,x,baseY,z,s,s,s,sheen,angle,range(-.36,.29),range(-.38,.38))
    }
  }
  // A layer of detached leaves, grass tussocks and tree-root contact shadows.
  const grassMap=canvasMap(192,128,c=>{
    for(let j=0;j<95;j++){
      const x=range(67,125), h=range(33,119), d=range(-66,66)
      c.fillStyle='hsl('+range(52,109)+' 33% '+range(29,58)+'%)'
      c.beginPath();c.moveTo(x-1.27,128)
      c.quadraticCurveTo(x+d*.12,128-h*.82,x+d,128-h)
      c.quadraticCurveTo(x+d*.17+2,128-h*.84,x+1.27,128)
      c.fill()
    }
  })
  const blade=batch(plane,foliage(grassMap,.31),false)
  const litterMap=canvasMap(128,128,c=>{
    c.fillStyle='#dfb88b'
    c.beginPath();c.moveTo(66,125)
    c.quadraticCurveTo(28,73,54,3)
    c.quadraticCurveTo(112,62,66,125)
    c.fill()
    c.strokeStyle='#845c3f'
    c.lineWidth=1.8
    c.beginPath();c.moveTo(54,2);c.lineTo(66,125);c.stroke()
    for(let k=0;k<9;k++){
      const y=18+k*10
      c.beginPath();c.moveTo(40,y-12);c.lineTo(54+y*.1,y);c.lineTo(85,y-13);c.stroke()
    }
  })
  const litter=batch(new T.PlaneGeometry(1,1),new T.MeshLambertMaterial({side:T.DoubleSide,map:litterMap,alphaTest:.4}),false)
  const softShade=batch(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,opacity:.62}),false)
  function shadeAt(x,y,z,w) {
    const n=new V(floorAt(x-.6,z)-floorAt(x+.6,z),1.2,floorAt(x,z-.6)-floorAt(x,z+.6)).normalize()
    item.position.set(x,y+.034,z)
    item.quaternion.setFromUnitVectors(up,n)
    item.scale.set(w,1,w)
    item.updateMatrix()
    softShade.list.push([item.matrix.clone(),new T.Color(0xffffff)])
  }
  for(const [x,y,z,h] of nearFirs) shadeAt(x,floorAt(x,z),z,h*.235)
  for(const [x,y,z,r] of nearFerns) shadeAt(x,floorAt(x,z),z,r*.89)
  for(let j=0;j<5200;j++) {
    const f=2+rnd()*(road.length-3)
    const i=Math.floor(f), t=f-i
    const [a,b]=road[i], [c,d]=road[i+1]
    const x=a+(c-a)*t+range(-7,7),z=b+(d-b)*t+range(-7,7)
    const dist=roadDistance(x,z), y=floorAt(x,z)
    if(dist>1.36 && rnd()<.7){
      const s=range(.19,.88), w=range(.27,.52)*s, k=rnd()*TAU
      const tone=col.setHSL(range(.11,.25),.19,range(.4,.92))
      for(let j=0;j<2;j++) put(blade,x,y-.063,z,s,w,s,tone,k+j*1.76,range(-.43,.43))
    } else {
      const h=dist<1.67?.086:.025
      for(let i=0;i<3;i++) {
        const s=range(.078,.24)
        const X=x+range(-.27,.27), Z=z+range(-.29,.29)
        const tint=col.setHSL(range(.035,.14),range(.21,.65),range(.29,.73))
        put(litter,X,floorAt(X,Z)+h,Z,s,s,s,tint,rnd()*TAU,-Math.PI/2+range(-.25,.25))
      }
    }
  }
  // Trailing winter squash. Curled stalks, lobed leaves and copper-coloured
  // tendrils interrupt the fence line and partly cover the fruit.
  const melonMap=canvasMap(192,192,c=>{
    const grad=c.createRadialGradient(96,98,1,96,98,92)
    grad.addColorStop(0,'#91b85f')
    grad.addColorStop(.68,'#508031')
    grad.addColorStop(1,'#365124')
    c.fillStyle=grad
    c.beginPath()
    for(let j=0;j<160;j++){
      const a=TAU*j/160
      const d=76+15*Math.sin(5*a)+3*Math.sin(23*a)+range(-2,2)
      c.lineTo(96+d*Math.cos(a),96+d*Math.sin(a))
    }
    c.fill()
    c.save();c.clip();c.translate(96,96)
    for(let j=0;j<5;j++){
      c.rotate(TAU/5)
      c.strokeStyle='#b8c967a8'
      c.lineWidth=2.6
      c.beginPath();c.moveTo(0,0);c.lineTo(-28,91);c.stroke()
      c.lineWidth=1.2
      for(let i=2;i<10;i++){
        c.beginPath()
        c.moveTo(-i*2.23,i*7)
        c.lineTo(-i*2.23+((i%2)?.25:-1)*32,i*7+21)
        c.stroke()
      }
    }
    c.restore()
  })
  const heart=batch(new T.PlaneGeometry(1,1,2,2),foliage(melonMap,.4))
  heart.geo.attributes.position.setZ(4,.146)
  heart.geo.computeVertexNormals()
  const creeper=batch(new T.CylinderGeometry(1,1,1,4,1,true),wood)
  for(const [mx,mz,dx,dz,count] of [[-141,-124,1,0,12],[-141,-132,1,0,12],[-141,-132,0,1,2],[-141,-126,0,1,2],[-129,-132,0,1,8]]) {
    const sign=mx===-129||mz===-124?1:-1
    for(let j=0;j<count;j++) {
      if(rnd()<.19) continue
      let previous=null
      const x=mx+j*dx, z=mz+j*dz
      const r=range(.37,1)
      for(let i=0;i<7;i++) {
        const t=i/6,h=t*r
        const point=new V(x+dx*(t*.82)+dz*sign*.12,24+h,z+dz*t*.82+dx*sign*.12+.12*Math.sin(i))
        if(previous) limb(creeper,previous,point,.021,0x63722b)
        previous=point
        const l=range(.19,.42)
        put(heart,point.x+range(-.115,.115),point.y,point.z+range(-.13,.13),l,l,l,0xbcc974,TAU*rnd(),-range(.12,1.58))
      }
    }
  }
  for(let i=0;i<1700;i++) {
    const x=range(-156,-125),z=range(-134,-110)
    if(Math.abs(x+146.5)<1.75 || roadDistance(x,z)<1.84 || trailDistance(x,z)<1.74) continue
    const y=floorAt(x,z), s=range(.25,.91), a=rnd()*TAU
    const w=range(.32,.59)*s
    for(let j=0;j<2;j++) put(blade,x,y-.047,z,s,w,s,0xb2b780,a+j*1.28,range(-.19,.24))
  }
  // Sample the light penetrating small breaks in the canopy on a handful of
  // depth-tested slices. Projection along the sun vector keeps every shaft
  // fixed in the landscape as the viewer turns. No scene-wide fog changes.
  const densityData = new Uint8Array(128*128*4)
  for(let i=0;i<densityData.length;i++) densityData[i]=rnd()*255
  const canopy = new T.DataTexture(densityData,128,128)
  canopy.wrapS=canopy.wrapT=T.RepeatWrapping
  canopy.minFilter=canopy.magFilter=T.LinearFilter
  canopy.needsUpdate=true
  // Cool, shallow hollows of mist collect at the base of the trees. The
  // breeze carries successive eddies through the same world-space density
  // field so the mist stays in the dell when the camera turns around.
  const banks=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{canopy:{value:canopy},clock:lightClock,strength:lightStrength},
    vertexShader:`
      varying vec2 u;
      varying vec3 samplePoint;
      varying float fade;
      void main(){
        vec3 origin=instanceMatrix[3].xyz;
        vec2 side=normalize(vec2(cameraPosition.z-origin.z,origin.x-cameraPosition.x)+.00001);
        vec3 p=origin+position.x*instanceMatrix[0].x*vec3(side.x,0.,side.y);
        p.y+=position.y*instanceMatrix[1].y;
        samplePoint=p;
        u=uv;
        float d=distance(cameraPosition,origin);
        fade=smoothstep(2.8,8.0,d)*(1.-smoothstep(27.,73.,d));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:`
      uniform sampler2D canopy;
      uniform float clock;
      uniform float strength;
      varying vec2 u;
      varying vec3 samplePoint;
      varying float fade;
      void main(){
        vec2 p=samplePoint.xz*vec2(.0019,.0033)+samplePoint.y*vec2(.0006,.011);
        vec2 phase=vec2(-clock*.00086,clock*.00024);
        vec2 warp=texture2D(canopy,p*.51+phase).xy-.5;
        float mass=.57*texture2D(canopy,p+phase+warp*.004).r
          +.28*texture2D(canopy,2.73*p+phase*2.5).g
          +.15*texture2D(canopy,9.27*p+phase*5.8).b;
        float envelope=1.-smoothstep(.04,.49,length(u-.5));
        float weight=fade*envelope*smoothstep(.26,.79,mass);
        vec3 mist=mix(vec3(.042,.094,.124),vec3(.155,.265,.277),mass);
        gl_FragColor=vec4(mist,weight*.26*strength);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  }),105)
  const bankTransform=new T.Matrix4()
  for(let i=0;i<banks.count;i++){
    const j=2+(i*7)%(road.length-3)
    const [a,b]=road[j], [c,d]=road[j+1]
    const f=rnd(),x=a+f*(c-a)+range(-8,8),z=b+f*(d-b)+range(-5,5)
    const w=range(6.8,15.2),h=range(1.17,2.92)
    banks.setMatrixAt(i,bankTransform.makeScale(w,h,1).setPosition(x,floorAt(x,z)+h*.22,z))
  }
  banks.name='Mist between the roots'
  banks.renderOrder=2
  group.add(banks)
  updates.push((t,dt,camera)=>{
    const p=camera.position
    banks.visible=p.z< -79&&p.z> -353&&Math.abs(p.x+157)<84&&p.y<63
  })
  const veil = new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{
      canopy:{value:canopy}, strength:{value:0}, wind:{value:0},
      source:{value:new V()}, tint:{value:new T.Color()}
    },
    vertexShader:`
      varying vec3 world;
      varying float band;
      void main() {
        float layer=6.-float(gl_InstanceID);
        float z=2.6*pow(1.74,layer);
        band=.92+layer*.09;
        vec3 q=vec3(position.xy/vec2(projectionMatrix[0][0],projectionMatrix[1][1]),-1.)*z;
        world=cameraPosition+q*mat3(viewMatrix);
        gl_Position=projectionMatrix*vec4(q,1.);
      }
    `,
    fragmentShader:`
      varying vec3 world;
      varying float band;
      uniform sampler2D canopy;
      uniform float strength;
      uniform float wind;
      uniform vec3 source;
      uniform vec3 tint;
      void main(){
        vec3 dir=normalize(world-cameraPosition);
        vec2 phase=(world.xz-source.xz*(world.y-40.)/max(.31,source.y));
        vec2 sampleA=texture2D(canopy,phase*.0021+vec2(wind*.0008,0.)).rg;
        vec2 sampleB=texture2D(canopy,phase*.0092+vec2(0.,wind*.001)).rg;
        float flakes=texture2D(canopy,world.xz*.0012+wind*.0006).b;
        float ray=smoothstep(.62,.86,sampleA.x*.69+sampleB.x*.31)*(.49+.51*sampleB.y);
        float forwardScatter=pow(max(dot(dir,source),.0),5.);
        float glow=ray*(.27+.73*forwardScatter);
        // Keep the broad rays isolated at actual breaks in the foliage.
        vec2 shaftCenter=world.xz-source.xz*(world.y-26.)/max(.25,source.y);
        float gapA=length((shaftCenter+vec2(167.,201.))*vec2(.53,.79));
        float gapB=length((shaftCenter+vec2(153.,247.))*vec2(.58,.63));
        float openings=1.-smoothstep(.16,1.94,min(gapA,gapB));
        float high=smoothstep(21.,25.,world.y)*(1.-smoothstep(38.,52.,world.y));
        glow=.58*glow+openings*high*(.38+.37*sampleB.y);
        vec3 base=vec3(.049,.106,.133)*(.51+flakes*.68);
        vec3 light=tint*(.7+forwardScatter*.8);
        float haze=((.024+.039*flakes)*band+glow*.178)*smoothstep(-.49,-.08,dir.y);
        gl_FragColor=vec4(mix(base,light,glow),strength*haze);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  })
  const shaft = new T.InstancedMesh(new T.PlaneGeometry(2,2),veil,7)
  shaft.name='Morning mist in the pines'
  shaft.frustumCulled=false
  shaft.renderOrder=3
  group.add(shaft)
  updates.push((t,dt,camera)=>{
    const {x,y,z}=camera.position
    const edge=Math.max(0,Math.min(1,(-z-153)/18,(x+342)/20,(92-x)/24))
    const nearGround=edge>0?1-T.MathUtils.smoothstep(y-floorAt(x,z),4,22):0
    shaft.visible=nearGround*edge>.002 && !!sun
    dust.material.opacity=(sun?.intensity>3 && sun?.position.y>150)?.27:.68
    if(!shaft.visible) return
    const u=veil.uniforms
    u.source.value.copy(sun.position).sub(sun.target.position).normalize()
    u.tint.value.copy(sun.color)
    u.wind.value=t
    u.strength.value=edge*nearGround*(sun.intensity>2?.97:.66)
  })
  buildHut({scene,THREE:T,circle,rect,materials,updates,bark,humus})
  woodlandCover({T,group,batch,put,foliage,canvasMap,roadDistance,trailDistance,floorAt,height})
  flush()
  updates.push((_,dt,camera)=>{
    for(const mesh of highDetail) {
      const center=camera.position
      mesh.visible=mesh.boundingBox.distanceToPoint(center)<94
        && (mesh.geometry===needleFan.geo || Math.hypot(center.x+155,Math.max(0,Math.abs(center.z+216)-94))<122)
    }
  })
}

// Keeper's cottage. Local dimensions are metres, measured from the threshold.
function buildHut({scene, THREE:T, circle, rect, materials, updates,bark,humus}) {
  const x0=-146.5, y0=24, z0=-138.25, tau=Math.PI*2, a=Math.PI/4;
  const root=new T.Group();
  root.name='The gamekeeper’s cottage';
  root.position.set(x0,y0,z0);
  scene.add(root);
  let seed=136;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const body=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,flatShading:true});
  // Close views of the cottage use local-space weathering. Stone, plank grain
  // and slate stay fixed as the day changes. Firelight is restricted to the
  // interior fittings, avoiding additional scene-wide lights.
  const fire={value:1}
  body.onBeforeCompile = shader=>{
    Object.assign(shader.uniforms,{
      burn:fire, grain:{value:bark.map}, wear:{value:humus},slate:{value:materials.roof.map}
    })
    shader.vertexShader='varying vec3 localPoint; varying vec3 localNormal;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nlocalPoint=position;localNormal=normal;'
    )
    shader.fragmentShader=`
      varying vec3 localPoint;
      varying vec3 localNormal;
      uniform sampler2D grain;
      uniform sampler2D wear;
      uniform sampler2D slate;
      uniform float burn;
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 n=abs(normalize(localNormal));
      vec2 uvw=n.y>.81?localPoint.xz:vec2(dot(localPoint.xz,normalize(vec2(localNormal.z+.001,-localNormal.x))),localPoint.y);
      float weather=texture2D(wear,uvw*.47).g;
      float streak=texture2D(grain,uvw*vec2(1.2,.23)).g;
      float timber=smoothstep(1.41,1.87,diffuseColor.r/max(.004,diffuseColor.g));
      diffuseColor.rgb*=mix(.66+weather*.81,.54+streak*3.35,timber);
      float silver=dot(diffuseColor.rgb,vec3(.26,.61,.13));
      vec3 oakGrey=vec3(.73,.86,.93)*silver;
      diffuseColor.rgb=mix(diffuseColor.rgb,oakGrey,timber*(.53+.25*weather));
      float groundPatina=(1.-smoothstep(.2,1.47,localPoint.y+.34*streak))*smoothstep(.26,.74,weather*1.12);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.54,.66,.51),groundPatina);
      diffuseColor.rgb*=vec3(.85,.94,1.02);
      if(diffuseColor.b>diffuseColor.r&&localPoint.y>3.6) {
        diffuseColor.rgb*=.38+1.27*texture2D(slate,uvw*.162).g;
      }
      if(localPoint.y>.067&&localPoint.y<.101){
        vec2 q=localPoint.xz-vec2(.2,-.36);
        float r=length(q), a=atan(q.y,q.x);
        float medallion=abs(r-1.12-.29*cos(a*12.));
        vec3 gold=vec3(.36,.163,.05)*(.38+weather);
        if(r<1.8)diffuseColor.rgb=mix(diffuseColor.rgb,gold,1.-smoothstep(.017,.044,medallion));
      }
    `).replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float hearth=length(localPoint-vec3(-2.23,.7,-.25));
      float candle=length(localPoint-vec3(1.46,1.57,-.38));
      float lamp=length(localPoint-vec3(1.36,2.52,5.12));
      float glow=burn*(2.8/(.38+hearth*hearth)+.46/(.12+candle*candle))+1.05/(.12+lamp*lamp);
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.5,.64,.19)*glow;
    `)
  }
  updates.push(t=>{fire.value=.88+.08*Math.sin(11*t)+.06*Math.sin(7*t)+.075*Math.sin(23*t)})
  const glow=new T.MeshBasicMaterial({vertexColors:true});
  const darkWood=0x402219, oak=0x774021, iron=0x2c2622, straw=0xbd8c4e, light=0xffad42;
  const batch=new Map(), matrix=new T.Matrix4(), normal=new T.Matrix3();
  const v=new T.Vector3(), q=new T.Quaternion(), up=new T.Vector3(0,1,0);
  let frame=new T.Matrix4();
  function place(x=0,z=0,angle=0) {
    frame=new T.Matrix4().makeRotationY(angle).setPosition(x,0,z);
  }
  function put(g,x,y,z,sx,sy,sz,c,r=null,material=body) {
    if(!batch.has(material)) batch.set(material,{p:[],n:[],t:[],c:[]});
    const b=batch.get(material), p=g.attributes.position, n=g.attributes.normal, uv=g.attributes.uv;
    const col=new T.Color(c).multiplyScalar(.84+.28*rand());
    matrix.compose(v.set(x,y,z), r||q.identity(),new T.Vector3(sx,sy,sz)).premultiply(frame);
    normal.getNormalMatrix(matrix);
    const count=g.index?g.index.count:p.count;
    for(let i=0;i<count;i++) {
      const j=g.index?g.index.getX(i):i;
      v.fromBufferAttribute(p,j).applyMatrix4(matrix); b.p.push(v.x,v.y,v.z);
      v.fromBufferAttribute(n,j).applyNormalMatrix(normal); b.n.push(v.x,v.y,v.z);
      b.t.push(uv.getX(j)*sx,uv.getY(j)*sy);
      b.c.push(col.r,col.g,col.b);
    }
  }
  const cube=new T.BoxGeometry(), rod=new T.CylinderGeometry(1,1,1,8,1,true);
  const tube=new T.CylinderGeometry(1,1,1,12);
  const box=(x,y,z,w,h,d,c,m=body,yaw=0)=>put(cube,x,y,z,w,h,d,c,q.setFromAxisAngle(up,yaw),m);
  const cyl=(x,y,z,r,h,c,m=body)=>put(tube,x,y,z,r,h,r,c,null,m);
  const cone=(x,y,z,r1,r2,h,c,m=body)=>put(new T.CylinderGeometry(r2,r1,h,8,1,false,a/2),x,y,z,1,1,1,c,null,m);
  function beam(x,y,z,X,Y,Z,r,c,m=body) {
    const delta=new T.Vector3(X-x,Y-y,Z-z), len=delta.length();
    put(rod,(x+X)/2,(y+Y)/2,(z+Z)/2,r,len,r,c,q.setFromUnitVectors(up,delta.normalize()),m);
  }
  function lamp(x,y,z) {
    cyl(x,y,z,.125,.33,0xffda78,glow);
    cone(x,y+.215,z,.21,.045,.14,iron);
    cyl(x,y-.185,z,.165,.055,iron);
    for(let k=0;k<4;k++) box(x+Math.sin(k*2*a)*.12,y,z+Math.cos(k*2*a)*.12,.024,.38,.024,iron);
  }
  function stones(w,h,cy,offset) {
    box(offset,cy,0,w,h,.37,0x504c46);
    const rows=Math.round(h/.32), dy=h/rows;
    for(let i=0;i<rows;i++) {
      let u=0;
      const y=cy-h/2+dy*(i+.5);
      while(u<w-.015) {
        let d=Math.min(w-u,.4+.57*rand());
        if(w-u-d<.31) d=w-u;
        const c=[0x847867,0x74685a,0x7e7264,0x746e61,0x776c5d,0x8d816f][Math.floor(rand()*6)];
        box(offset+u-w/2+d/2,y,0,d-.012,dy-.014,.39+.07*rand(),c,body,.035*rand()-.017);
        u+=d;
      }
    }
  }
  function wall(w,h,opening,window) {
    if(!opening&&!window) return stones(w,h,h/2,0);
    const width=opening?1.83:1.19, bottom=opening?0:1.34, top=opening?2.83:2.9;
    for(let s of [-1,1]) {
      stones((w-width)/2,h,h/2,s*(w+width)/4);
      box(s*(width/2+.045),(top+bottom)/2,0,.15,top-bottom,.54,darkWood);
    }
    stones(width,h-top,(h+top)/2,0);
    box(0,top,0,width+.54,.2,.62,oak);
    if(window) {
      stones(width,bottom,bottom/2,0);
      box(0,bottom,0,width+.36,.16,.66,0x99886c);
      box(0,(top+bottom)/2,0,width,top-bottom,.08,light,glow);
      box(0,2.13,0,.064,1.55,.22,iron);
      box(0,2.13,0,width,.065,.23,iron);
      for(const sign of [-1,1]) for(let j=-3;j<=3;j++) {
        const off=j*.39, l=sign>0?Math.max(-.595,-.76-off):Math.max(-.595,off-.76);
        const r=sign>0?Math.min(.595,.76-off):Math.min(.595,off+.76);
        if(l<r) beam(l,2.12+sign*l+off,.053,r,2.12+sign*r+off,.053,.018,iron);
      }
    }
  }
  function tower(x,z,r,h,peak,joining,main) {
    const w=2*r*Math.tan(a/2), R=r/Math.cos(a/2);
    for(let k=0;k<8;k++) {
      const sn=Math.sin(k*a), cs=Math.cos(k*a), X=x+sn*r,Z=z+cs*r;
      place(X,Z,k*a);
      const opening=k===joining||(k===0&&main);
      wall(w+.04,h,opening,!opening&&(k%2===1||(!main&&k===2)));
      for(let t=-w/2+.16;t<w/2;t+=.37) {
        if(!opening||Math.abs(t)>1) circle(x0+X+cs*t,z0+Z-sn*t,.24);
      }
      box(0,h-.12,0,w+.32,.22,.62,darkWood);
      box(0,h+.02,0,w+.44,.1,.8,oak);
      for(let j=-2;j<=2;j++) {
        const u=j*w*.19;
        box(u,h-.22,.17,.16,.17,1.2,darkWood);
        beam(u,h-.68,.18,u,h-.17,.72,.065,oak);
      }
      beam(-w/2,h-.11,0,0,peak-.38,-r,.13,darkWood);
    }
    place(x,z);
    cone(0,.027,0,R,R,.075,0x60412c);
    const count=main?20:15;
    const profile=t=>.1+(R+.77)*(1-t)*(1-.27*Math.sin(t*Math.PI));
    for(let j=0;j<count;j++) {
      const t=j/count,dy=(peak-h)/count;
      cone(0,h+(j+.5)*dy,0,profile(t)+.09,profile(t+1/count),dy+.025,[0x303e46,0x43525b,0x36454b,0x39464e][Math.floor(rand()*4)]);
    }
    for(let j=0;j<8;j++) for(let i=0;i<4;i++) {
      const s=Math.sin((j+.5)*a),c=Math.cos((j+.5)*a), t=i*.25;
      beam(s*profile(t),h+t*(peak-h),c*profile(t),s*profile(t+.25),h+(t+.25)*(peak-h),c*profile(t+.25),.069,0x243038);
    }
    cone(0,peak-.05,0,.39,.065,.81,0x212d30);
    cyl(0,peak+.48,0,.039,1.1,iron);
  }
  tower(0,0,4.3,4.42,10.4,3,true);
  const side=7.36/Math.SQRT2;
  tower(side,-side,3.06,3.73,8.65,7,false);
  place();
  // Weathervane
  beam(-.72,11.15,0,.72,11.15,0,.032,iron);
  for(let s of [-1,1]) beam(-.72,11.15,0,-.45,11.15+s*.14,0,.03,iron);
  box(.52,11.15,0,.32,.29,.05,0xaa733b);
  // An open, iron-bound half door and a hanging lantern
  place(-.97,5.15,Math.PI/2);
  for(let j=0;j<10;j++) box((j-4.5)*.175,1.33,0,.172,2.64,.16,oak);
  for(let y of [.27,1.27,2.38]) {
    box(0,y,0,1.76,.113,.21,iron);
    for(let j=0;j<5;j++) cyl(-.74+.37*j,y,.112,.028,.038,straw);
  }
  place();
  rect(x0-.97,z0+5.15,.16,1.76);
  beam(1.36,3.15,4.44,1.36,3.15,5.23,.06,iron);
  beam(1.36,2.71,4.45,1.36,3.15,5,.033,iron);
  cyl(1.36,2.93,5.12,.02,.4,iron); lamp(1.36,2.52,5.12);
  box(0,.08,4.48,2.23,.17,.84,0x8a7d6b);
  box(0,.023,5.07,2.38,.105,.47,0x82735f);

  // Hearth, coal grate, copper cauldron, corbelled chimney
  const dx=-3.45;
  box(dx,1,-.25,1.4,2,2.55,0x393028);
  for(const s of [-1,1]) box(dx+.7,1,-.25+s,1.05,2,.46,0x67574c);
  box(dx+.34,2.04,-.25,2.18,.28,2.83,darkWood);
  box(dx+.92,.14,-.25,1.5,.17,2.35,0x665a4e);
  rect(x0+dx+.5,z0-.25,1.9,2.6);
  for(let i=0;i<8;i++) {
    const z=rand()*1.25-.875;
    beam(dx+.86,.25,z,dx+1,.41+rand()*.36,z+.08,.075,i%2?0xffde56:0xff7225,glow);
  }
  cone(dx+1.04,.86,-.26,.28,.45,.41,0x42261b);
  cone(dx+1.04,1.13,-.26,.45,.4,.14,0x966336);
  beam(dx+.93,1.21,-.65,dx+.93,1.47,-.26,.033,iron);
  beam(dx+.93,1.47,-.26,dx+.93,1.21,.13,.033,iron);
  cyl(dx+.93,1.69,-.26,.024,.48,iron);
  box(dx,5.25,-.25,1.44,6.46,1.48,0x645950);
  for(let j=0;j<13;j++) box(dx,5.5+.27*j,-.25,1.5+rand()*.1,.25,1.51+rand()*.08,0x7f6e5e);
  box(dx,8.95,-.25,1.87,.23,1.84,0x4b4740);
  for(let s of [-1,1]) {
    cone(dx,9.4,-.25+s*.36,.24,.195,.68,0x974d2f);
    cyl(dx,9.76,-.25+s*.36,.246,.13,0x7a3a20);
    cyl(dx,9.83,-.25+s*.36,.175,.015,iron);
  }
  // Heavy oak trestle table and stools, worn rug, books and candlelight
  for(const [r,c,y] of [[2.35,0x842d21,.07],[2.22,0xb47f37,.076],[2.15,0x872e20,.082],[1.86,0x56312c,.088]]) cyl(.2,y,-.36,r,.024,c);
  for(let j=-2;j<=2;j++) box(.82,.96,-.52+j*.25,2.16,.135,.246,oak);
  rect(x0+.82,z0-.52,2.16,1.25);
  for(let s of [-1,1]) {
    box(.82+.75*s,.5,-.52,.16,.94,1.03,darkWood);
    cyl(.82,.65,-.52+1.2*s,.4,.118,oak);
    for(let j=0;j<3;j++) cyl(.82+Math.sin(j*tau/3)*.235,.33,-.52+1.2*s+Math.cos(j*tau/3)*.235,.065,.61,darkWood);
  }
  for(let i=0;i<5;i++) box(.35,1.07+.096*i,-.66,.5,.091,.34,[0x6b2218,0x324433,0xa47241][i%3],body,rand()*.4);
  for(let i=0;i<3;i++) {
    const h=.23+rand()*.27;
    cyl(1.32+i*.135,1.03+h/2,-.38,.05,h,0xefe1ae);
    cone(1.32+i*.135,1.1+h,-.38,.05,0,.15,0xffcd59,glow);
  }
  cyl(0,4.3,0,.022,2.24,iron); lamp(0,3,0);
  place(side,-side);
  box(.68,.34,-.8,1.86,.61,2.52,oak);
  box(.68,.71,-.8,1.81,.22,2.47,0xa69d7f);
  box(.68,.88,-1.62,1.51,.21,.54,0xd0b794);
  box(.68,.86,-.44,1.88,.1,1.78,0x744333);
  rect(x0+side+.68,z0-side-.8,1.86,2.52);
  place();
  // Stack of firewood, rain barrel, water dish
  for(let j=0;j<5;j++) for(let i=0;i<6-j;i++) {
    const x=-3.58+.325*i+.162*j,y=.19+.30*j;
    beam(x,y,3.36,x,y,4.8,.17,darkWood);
    beam(x,y,4.76,x,y,4.81+rand()*.06,.146,straw);
  }
  rect(x0-2.76,z0+4.08,1.97,1.44);
  cone(2.41,.34,4.46,.44,.52,.62,oak);
  cone(2.41,.93,4.46,.52,.44,.59,oak);
  for(const y of [.135,.64,1.16]) cyl(2.41,y,4.46,y===.64?.548:.489,.088,iron);
  circle(x0+2.41,z0+4.46,.49);
  cone(1.7,.14,5.44,.21,.32,.24,0x624731);
  cyl(1.7,.25,5.44,.29,.022,0x617988);

  for(const [m,b] of batch) {
    const geo=new T.BufferGeometry();
    for(const [name,arr,size] of [['position',b.p,3],['normal',b.n,3],['uv',b.t,2],['color',b.c,3]]) geo.setAttribute(name,new T.Float32BufferAttribute(arr,size));
    const mesh=new T.Mesh(geo,m);
    mesh.castShadow=mesh.receiveShadow=(m===body);
    root.add(mesh);
  }

  // A single draw of windblown smoke, with opacity fading towards its ends.
  const smoke=new T.BufferGeometry(), pos=new T.BufferAttribute(new Float32Array(24*3),3);
  smoke.setAttribute('position',pos);
  const opacity=new T.BufferAttribute(new Float32Array(pos.count),1);
  smoke.setAttribute('strength',opacity);
  const haze=new T.ShaderMaterial({
    transparent:true, depthWrite:false,
    vertexShader:`attribute float strength;
    varying float alpha;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*p;
      alpha=strength*smoothstep(-250.,-65.,p.z);
      gl_PointSize=clamp((position.y-8.)*370./max(1.,-p.z),1.,120.);
    }`,
    fragmentShader:`varying float alpha;
    void main(){
      gl_FragColor=vec4(.49,.45,.39,alpha*(1.-smoothstep(0.,.5,length(gl_PointCoord-.5))));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
  const wisps=new T.Points(smoke,haze);
  root.add(wisps);
  smoke.boundingSphere=new T.Sphere(new T.Vector3(dx,13,0),9);
  updates.push(t=>{
    for(let i=0;i<pos.count;i++) {
      const f=(t*.15+i/pos.count)%1;
      pos.setXYZ(i,dx+f*f*4+Math.sin(t+f*9)*f*.7,9.83+f*6.7,-.25+.33*(i%2?1:-1)+f*Math.cos(t*.68+f*10));
      opacity.setX(i,.28*(1-f));
    }
    pos.needsUpdate=opacity.needsUpdate=true;
  });
}

// Tileable bark. Two layers of displaced cell seams define the ridges;
// smaller scales carry the fibrous grain and islands of lichen.
function barkMaterial(T) {
  const size=512, mask=size-1
  const raw=new Uint8Array(size*size*4), norm=new Uint8Array(raw.length)
  const relief=new Float32Array(size*size)
  const random=new Float32Array(size*size)
  let state=181793
  for(let i=0;i<random.length;i++){
    state=(Math.imul(state,1664525)+1013904223)>>>0
    random[i]=state/4294967296
  }
  function noise(u,v,s,t) {
    const x=u*s,y=v*t,i=Math.floor(x),j=Math.floor(y)
    const a=x-i,b=y-j
    const p=a*a*(3-2*a),q=b*b*(3-2*b)
    const l=i&(s-1),r=i+1&(s-1),lo=(j&(t-1))<<9,hi=(j+1&(t-1))<<9
    return (1-q)*((1-p)*random[lo+l]+p*random[lo+r])+q*((1-p)*random[hi+l]+p*random[hi+r])
  }
  function unit(n){return Math.min(1,Math.max(0,n))}
  function plate(u,v,s,t) {
    const x=u*s,y=v*t,i=Math.floor(x),j=Math.floor(y)
    let nearest=10,second=10
    for(let a=j-1;a<=j+1;a++){
      const row=(a&(t-1))<<9
      for(let b=i-1;b<=i+1;b++){
        const k=row+(b&(s-1)), dx=x-b-random[k],dy=y-a-random[k+159]
        const d=dx*dx+dy*dy
        if(d<nearest){second=nearest;nearest=d}
        else if(d<second)second=d
      }
    }
    return second-nearest
  }
  for(let y=0,k=0;y<size;y++)for(let x=0;x<size;x++,k++){
    const u=x/size,v=y/size,fuzz=random[k]-.5
    const broad=noise(u,v,4,8),ridge=noise(u,v,16,16)
    const flake=noise(u,v,64,64),grain=noise(u,v,128,32)
    const dx=u+.049*broad+.024*ridge+.009*flake+.004*grain+.002*fuzz
    const dy=v+.042*ridge+.025*flake+.009*grain+.002*fuzz
    const seam=plate(dx,dy,16,4)
    const chips=plate(dx+.006*flake,dy,32,16)
    const groove=unit(1-seam*5),chip=unit(1-chips*9)
    const fibers=noise(dx,dy,256,64)
    const scar=noise(dx,dy,32,8)
    const patina=noise(u+.006*fuzz,v,32,64)
    const moss=unit(4*(broad*.63+ridge*.26+patina*.38+.23*flake+fuzz*.16-.96))
    const lichen=unit(12*(patina*.67+flake*.15+scar*.32+fuzz*.15-.898))
    const z=.24*scar+.11*flake+.17*grain+.18*fibers+.16*fuzz-.49*groove-.19*chip
    relief[k]=z+.08*lichen
    const h=68+121*z+27*lichen
    const p=k*4
    raw[p]=Math.max(8,h-30*moss-6*lichen)
    raw[p+1]=Math.max(6,h*.88+2+12*lichen+3*moss)
    raw[p+2]=Math.max(5,h*.76+4+12*lichen-25*moss)
    raw[p+3]=255
  }
  for(let y=0,k=0;y<size;y++)for(let x=0;x<size;x++,k++){
    const dx=(relief[(y<<9)+(x-1&mask)]-relief[(y<<9)+(x+1&mask)])*2.75
    const dy=(relief[((y-1&mask)<<9)+x]-relief[((y+1&mask)<<9)+x])*1.58
    const amp=127/Math.sqrt(1+dx*dx+dy*dy)
    const p=k*4
    norm[p]=128+dx*amp;norm[p+1]=128+dy*amp;norm[p+2]=128+amp;norm[p+3]=255
  }
  function tex(bytes,space){
    const t=new T.DataTexture(bytes,size,size)
    t.colorSpace=space
    t.wrapS=t.wrapT=T.RepeatWrapping
    t.generateMipmaps=true
    t.minFilter=T.LinearMipMapLinearFilter
    t.magFilter=T.LinearFilter
    t.anisotropy=4
    t.needsUpdate=true
    return t
  }
  return new T.MeshStandardMaterial({
    map:tex(raw,T.SRGBColorSpace),normalMap:tex(norm,T.NoColorSpace),roughness:.95
  })
}

// Highland bentgrass, rough meadow grasses and the understorey. Each stand
// has its own sweep, degree of yellowing, height and mix of companion herbs.
function woodlandCover({T,group,batch,put,foliage,canvasMap,roadDistance,trailDistance,floorAt,height}) {
  let seed=539214
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const range=(a,b)=>a+(b-a)*rand(), tau=2*Math.PI
  const hsl=(h,s,l)=>'hsl('+h+' '+s+'% '+l+'%)'
  function stroke(c,x,y,X,Y,width,color){
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y)
    c.strokeStyle=color;c.lineWidth=width;c.stroke()
  }
  function ellipse(c,x,y,a,b,angle,col) {
    c.beginPath();c.ellipse(x,y,a,b,angle,0,tau);c.fillStyle=col;c.fill()
  }
  function leaf(c,x,y,angle,s,w,hue,light) {
    c.save();c.translate(x,y);c.rotate(angle)
    for(let i=-1;i<=1;i+=2){
      c.fillStyle=hsl(hue,range(29,48),light+(i<0?7:-5))
      c.beginPath();c.moveTo(0,0)
      c.bezierCurveTo(.16*s,w*i,.53*s,w*i*1.47,s,-w*.36)
      c.quadraticCurveTo(.43*s,w*.09,0,0);c.fill()
    }
    stroke(c,0,0,s*.79,-w*.21,Math.max(.48,w*.075),hsl(hue-16,46,light+14))
    c.restore()
  }
  function grass(seedHeads) {
    return canvasMap(512,384,c=>{
      c.lineCap='round'
      const count=seedHeads?110:245
      for(let j=0;j<count;j++){
        const b=range(-1,1), u=256+b*range(45,182), d=range(-61,61)+b*62
        const rise=range(.33,.97)*(1-.53*Math.abs(b))*(seedHeads?275:362)
        const x=Math.min(505,Math.max(7,u+d)),y=383-rise
        const width=range(2.3,7.7)
        const hue=(seedHeads?range(41,72):range(55,97)),light=range(-5,11)
        const grad=c.createLinearGradient(u,384,x,y)
        grad.addColorStop(0,hsl(hue-9,28,11+light*.3))
        grad.addColorStop(.26,hsl(hue+5,35,29+light))
        grad.addColorStop(.77,hsl(hue,43,48+light))
        grad.addColorStop(1,hsl(hue-7,48,65+light))
        const bend=u+d*.16+range(-12,12),k=384-rise*range(.7,1.13)
        c.beginPath();c.moveTo(u-width*.5,391)
        c.quadraticCurveTo(bend-width*.37,k,x,y)
        c.quadraticCurveTo(bend+width*.43,k+3,u+width*.5,391)
        c.fillStyle=grad;c.fill()
        if(j%5===0) {
          c.beginPath();c.moveTo(u,387);c.quadraticCurveTo(bend,k,x,y)
          c.strokeStyle='#c4c28655';c.lineWidth=1;c.stroke()
        }
      }
      if(!seedHeads)return
      for(let j=0;j<12;j++){
        const x=range(144,368),dx=range(-89,76),y=range(29,165),start=224+rand()*62
        c.beginPath();c.moveTo(start,384)
        c.quadraticCurveTo(x-dx,184,x,y)
        c.lineWidth=2.3;c.strokeStyle='#af994d';c.stroke()
        for(let k=0;k<19;k++){
          const t=k/19, f=(1-t)*.29, q=1-f
          const u=q*q*x+2*q*f*(x-dx)+f*f*start, v=q*q*y+2*q*f*184+f*f*384
          const side=k%2?1:-1
          const X=u+(side*range(6,15)+dx*.08)*(1-.58*t),Y=v-range(5,13)
          stroke(c,u,v,X,Y,1.2,'#c5ae65')
          ellipse(c,X,Y,2.2,6,side*.54+dx*.003,hsl(range(36,56),53,range(56,84)))
        }
      }
    })
  }
  function flowers(heather){
    return canvasMap(384,512,c=>{
      c.lineCap='round'
      for(let j=0;j<11;j++){
        const x=range(31,351),y=range(43,222),u=range(155,229)
        const tilt=Math.atan2(515-y,x-u)
        stroke(c,u,519,x,y,3.2,'#788e40')
        for(let k=0;k<24;k++) {
          const t=range(.1,.8), s=(k%2?1:-1)
          leaf(c,u+(x-u)*t,515+(y-515)*t,s*range(.47,1.4)-tilt,
            (1.3-t)*range(19,46),range(3,9),range(73,122),range(27,53))
        }
        if(heather) {
          for(let k=0;k<52;k++){
            const t=k/52,d=86*t
            const X=x+(u-x)*t*.29+range(-11,11)*(.45+t),Y=y+d
            ellipse(c,X,Y,3+t*2,6,range(-1.4,1.4),hsl(range(281,344),range(34,61),range(54,82)-18*t))
            ellipse(c,X-1,Y-2,1.7,2,0,'#efc6de')
          }
        } else {
          for(let k=0;k<36;k++){
            const a=tau*rand(),d=Math.sqrt(rand())*range(12,28)
            const X=x+Math.cos(a)*d,Y=y+Math.sin(a)*d*.5
            stroke(c,x+(u-x)*.063,y+(515-y)*.063,X,Y,1.15,'#98a763')
            ellipse(c,X,Y,range(2,5),range(2,4),a,hsl(range(38,66),range(27,69),range(72,99)))
          }
        }
      }
    })
  }
  function bush(){
    return canvasMap(640,512,c=>{
      c.lineCap='round'
      for(let j=0;j<21;j++){
        const x=range(58,582),h=range(172,445)*(1-Math.abs(x-320)*.001)
        const start=range(263,377)
        stroke(c,start,516,x,512-h,range(3,7),'#54402a')
        const hue=range(65,117),angle=Math.atan2(-h,x-start)
        for(let k=0;k<17;k++) {
          const s=k%2?1:-1,t=range(.17,1)
          const u=start+(x-start)*t,y=512-t*h
          const a=angle+s*range(.32,1.54),len=range(20,82)
          const X=u+Math.cos(a)*len,Y=y+Math.sin(a)*len
          stroke(c,u,y,X,Y,2,'#675c36')
          for(let n=0;n<6;n++){
            const p=(n+1)/6
            leaf(c,u+(X-u)*p,y+(Y-y)*p,a+range(-1.61,1.61),range(16,39),range(6,14),hue+range(-14,13),range(14,30)+t*20)
          }
          if(t>.76 && rand()<.18){
            for(let n=0;n<6;n++){
              const q=X+range(-8,8),r=Y+range(-6,6)
              ellipse(c,q,r,4.1,4.5,a,'#b63f27')
              ellipse(c,q-1,r-1.8,1.6,1.4,a,'#ec966c')
            }
          }
        }
      }
    })
  }
  const plane=new T.PlaneGeometry(1,1).translate(0,.5,0)
  function cluster(map,cast=false){
    map.anisotropy=2
    const b=batch(plane,foliage(map,.32),cast)
    b.woodland=true
    return b
  }
  const field=cluster(grass(false)),oats=cluster(grass(true)),shrub=cluster(bush(),true)
  const yarrow=cluster(flowers(false)),heath=cluster(flowers(true))
  const aoMap=canvasMap(96,96,c=>{
    const g=c.createRadialGradient(48,48,0,48,48,48)
    g.addColorStop(0,'#100b04c9');g.addColorStop(.36,'#130f0761');g.addColorStop(1,'#18160700')
    c.fillStyle=g;c.fillRect(0,0,96,96)
  })
  const ao=batch(new T.PlaneGeometry(1,1).rotateX(-Math.PI*.5),
    new T.MeshBasicMaterial({map:aoMap,transparent:true,opacity:.69,depthWrite:false}),false)
  ao.woodland=true
  function shade(x,y,z,w) {
    const pitch=Math.atan(floorAt(x,z-.5)-floorAt(x,z+.5))
    const roll=Math.atan(floorAt(x+.5,z)-floorAt(x-.5,z))
    put(ao,x,y+.023,z,w,1,w,0xffffff,0,pitch,roll)
  }
  const tone=new T.Color()
  const patch=(x,z)=>Math.sin(x*.38+z*.26)*Math.cos(z*.66-x*.52)
    +Math.sin(x*1.22-z*.97)*.38+Math.cos(z*2.34+x*1.73)*.13
  let faces=0
  function stand(b,x,z,w,h,tint,count,shadow){
    if(faces+2*(count+Number(shadow))>87600)return
    const y=floorAt(x,z),a=rand()*tau
    for(let j=0;j<count;j++){
      put(b,x,y-h*.088,z,w,h*range(.87,1.12),w,tint,a+j*2.39,range(-.37,.29),range(-.13,.13))
      faces+=2
    }
    if(shadow){shade(x,y,z,w*1.37);faces+=2}
  }
  function clear(x,z){
    return Math.hypot(x+146.5,z+138.25)>4.91 && Math.hypot(x+141.3,z+143.45)>3.7 &&
      !(x>-141.2 && x<-128.8 && z>-132.3 && z<-123.8) &&
      !(Math.abs(x+146.5)<1.75 && z>-135 && z<-122)
  }
  // Lay in uneven drifts. Protect the cottage, garden, and walking trail.
  for(let i=0;i<1300;i++){
    const hut=i<680
    const x=hut?range(-170,-116):range(-185,-133)
    const z=hut?range(-163,-114):range(-282,-151)
    const d=Math.min(roadDistance(x,z),trailDistance(x,z))
    if(d<2.1 || !clear(x,z) || !hut && d>9.3)continue
    const p=patch(x,z)
    if(p>.65 && d>3.1) {
      const r=range(.62,1.7)
      stand(shrub,x,z,r*1.24,r,tone.setRGB(range(.58,1.14),range(.72,1.07),.78),4,true)
    }else if(p<-.18) {
      const flower=rand()>.46?heath:yarrow
      for(let n=0;n<4;n++){
        const X=x+range(-.5,.5),Z=z+range(-.5,.5),h=range(.23,.57)
        if(clear(X,Z))stand(flower,X,Z,h*.81,h,0xfff5ea,2,n===0)
      }
    }
  }
  for(let i=0;i<145;i++){
    const x=range(-152,-137),z=range(-146,-133)
    if(!clear(x,z) || roadDistance(x,z)<2.3)continue
    const r=range(.51,1.05)
    stand(rand()<.68?shrub:heath,x,z,r*1.2,r,0xf5e6bd,4,true)
  }
  seed=125069
  const edge=[[-163,-151],[-164,-168],[-160,-185],[-171,-199],[-167,-227],[-147,-242],[-152,-265],[-174,-279],[-198,-312]]
  for(let i=0;i<23500;i++){
    const hut=i%2===0
    let x,z
    if(hut) {
      const theta=rand()*tau,r=range(5,29)
      x=-145+Math.cos(theta)*r;z=-139+Math.sin(theta)*r
    }else {
      const k=rand()*(edge.length-1), j=Math.floor(k)
      const [a,b]=edge[j],[c,d]=edge[j+1]
      const off=(rand()<.5?-1:1)*range(1.25,6.7),length=Math.hypot(c-a,d-b)
      x=a+(c-a)*(k-j)+off*(d-b)/length
      z=b+(d-b)*(k-j)-off*(c-a)/length
    }
    if(!clear(x,z))continue
    const d=Math.min(roadDistance(x,z),trailDistance(x,z))
    if(d<range(1.03,1.76))continue
    const p=patch(x,z)
    const s=range(.69,1.28)*(1+.3*p)*Math.min(1,d*.55)
    const heads=p>.21&&rand()<.29
    const h=s*(heads?range(.29,.62):range(.17,.47))
    const width=s*range(.48,.99)
    const light=range(.57,1.25)
    tone.setRGB(light*(hut?1.07:.74),light,light*range(.72,.97))
    stand(heads?oats:field,x,z,width,h,tone,2,rand()<.17)
    if(faces>87590)break
  }
}
