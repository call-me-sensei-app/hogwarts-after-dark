import {liveGlass} from './windows.js'

// The horologium. All dimensions use the chamber's local metre grid.
export function build(ctx){
  const {scene,THREE:T,rect,circle,updates,materials}=ctx
  const {sin,cos,PI,sqrt,atan2,hypot}=Math,H=PI/2,TAU=2*PI
  const room=new T.Group()
  room.name='Horologium · clock tower'
  scene.add(room)
  let seed=1553
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const mat=(color,opt={})=>new T.MeshStandardMaterial({color,...opt})
  const unlit=(color,opt={})=>new T.MeshBasicMaterial({color,...opt})
  function paint(w,h,draw){
    const c=document.createElement('canvas')
    c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
    const tex=new T.CanvasTexture(c)
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
    return tex
  }
  function surface(plank){
    const tex=paint(768,768,(c,w,h)=>{
      c.fillStyle='#211f1e';c.fillRect(0,0,w,h)
      if(plank){
        c.fillStyle='#cec6ac';c.fillRect(0,0,w,h)
        for(let i=0;i<2300;i++){
          const y=rnd()*h,x=rnd()*w,r=rnd()*89
          c.strokeStyle=rnd()<.72?'#2f170943':'#ffebcc8b'
          c.lineWidth=rnd()**2*3+.24;c.beginPath();c.moveTo(x,y)
          c.bezierCurveTo(x+r,y+6*sin(y),x+r*2,y-6*sin(y),x+r*4,y+2);c.stroke()
        }
      }else{
        for(let j=0;j<8;j++)for(let i=0;i<8;i++){
          const x=i*96,y=j*96
          c.fillStyle='hsl(31 7% '+(32+rnd()*18)+'%)'
          c.beginPath();c.roundRect(x+1,y+1,94,94,2+rnd()*4);c.fill()
          c.strokeStyle='#f1e1c76a';c.stroke()
          c.fillStyle='#1b1a1a';c.save();c.translate(x,y);c.rotate(PI/4)
          c.fillRect(-8,-8,16,16);c.restore()
        }
      }
      for(let j=0;j<63000;j++){
        c.fillStyle=j%2?'#352b2263':'#cfbca232'
        c.fillRect(rnd()*w,rnd()*h,rnd()*(plank?13:3),rnd()*2.45)
      }
    })
    tex.wrapS=tex.wrapT=T.MirroredRepeatWrapping
    tex.repeat.set(plank?.34:.17,plank?1.1:.17)
    return tex
  }
  const grain=surface(true),slab=surface(false)
  const walnut=mat(0x66513f,{map:grain,bumpMap:grain,bumpScale:.037,roughness:.55})
  const ebony=mat(0x423a34,{map:grain,bumpMap:grain,bumpScale:.035,roughness:.69})
  const foot=mat(0xb1b8c0,{map:slab,bumpMap:slab,bumpScale:.12,roughness:.46})
  const ashlar=materials.stone.clone(),chalk=materials.trim.clone()
  ashlar.color.setHex(0x928e83);chalk.color.setHex(0xb5aa90)
  const dark=mat(0x1f2224),velvet=mat(0x611f24),linen=mat(0xc7b080)
  const wick={value:1}
  // Burnished edges reflect the clock dial and opposing slit windows. Oxide,
  // grime and machining scratches remain fixed to the individual castings.
  const grainField=new Uint8Array(256*256)
  for(let i=0;i<grainField.length;i++)grainField[i]=rnd()*256
  const grit=new T.DataTexture(grainField,256,256,T.RedFormat)
  grit.wrapS=grit.wrapT=T.RepeatWrapping;grit.generateMipmaps=true
  grit.magFilter=T.LinearFilter;grit.minFilter=T.LinearMipmapLinearFilter;grit.needsUpdate=true
  const foundry=mat(0xffffff,{vertexColors:true,metalness:.61,roughness:.36,side:T.DoubleSide})
  foundry.customProgramCacheKey=()=> 'horology-oiled-castings'
  foundry.onBeforeCompile=s=>{
    s.uniforms.gritClock={value:grit}
    s.uniforms.wick=wick
    s.vertexShader='varying vec3 horoP,workPos;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nhoroP=position;workPos=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader='varying vec3 horoP,workPos;uniform sampler2D gritClock;uniform float wick;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      vec2 agedUV=horoP.xy+horoP.z*vec2(.67,.93);
      float speck=texture2D(gritClock,agedUV*.52).x;
      float crust=texture2D(gritClock,agedUV*.0068).x;
      float oxide=texture2D(gritClock,agedUV*.038).x*.35+crust*.49+.16*speck;
      float rubbed=texture2D(gritClock,agedUV*vec2(.042,1.74)).x;
      float verdigris=smoothstep(.54,.76,oxide);
      float gouge=smoothstep(.67,.83,texture2D(gritClock,(agedUV+vec2(.18,-.03))*vec2(.026,.47)).r);
      float oil=1.-smoothstep(.18,.4,oxide);
      roughnessFactor=clamp(.26+.43*verdigris+.16*(1.-rubbed)-.14*oil-.09*gouge,.16,.82);
      diffuseColor.rgb*=mix(vec3(.88),vec3(.18,.54,.50),verdigris);
      diffuseColor.rgb*=1.-.45*oil;
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      // Peened pits and tangential tool marks travel with each wheel.
      normal=normalize(normal+.155*(speck-.5)*vec3(.54,-.76,.23)+.12*(gouge-.25)*vec3(-.2,1.,.23));
    `).replace('#include <opaque_fragment>',`
      vec3 sight=normalize(vViewPosition);
      vec3 reflected=transpose(mat3(viewMatrix))*reflect(-sight,normal);
      float edgeShine=pow(1.-clamp(dot(normal,sight),0.,1.),2.4);
      float panes=smoothstep(.67,.96,abs(reflected.x))*(.23+.75*smoothstep(.034,.115,abs(fract(reflected.z*7.)-.5)));
      panes*=mix(.26,1.,smoothstep(-.75,.84,reflected.x));
      vec3 toLamp=vec3(-3.54,2.11,-2.66)-workPos;
      float pool=5./(1.+dot(toLamp,toLamp));
      float candle=pow(clamp(dot(normalize(toLamp),reflected),0.,1.),13.);
      float skim=exp(-abs(workPos.x+workPos.y*.65-5.18)*.94);
      vec3 alloy=diffuseColor.rgb;
      outgoingLight*=.46+.34*speck+.46*rubbed;
      outgoingLight+=alloy*(vec3(.62,.81,1.)*(panes+.06+skim*(.22+.7*edgeShine))+edgeShine*.27)*(.49+speck*.62);
      outgoingLight+=vec3(.99,.44,.123)*wick*pool*(alloy*(.39+.68*edgeShine)+vec3(.16,.12,.08)*candle);
      outgoingLight+=vec3(.018,.036,.034)*verdigris*(.24+speck)+vec3(.063,.046,.035)*gouge*(.36+edgeShine);
      #include <opaque_fragment>
    `)
  }
  const gold=0xd6a354,bronze=0x8c572e,iron=0x45443c,brass=0xb58039,steel=0x9b998b
  const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry(),tube=new T.CylinderGeometry(1,1,1,12)
  const cylinder=new T.CylinderGeometry(1,1,1,40),sphere=new T.SphereGeometry(1,18,12)
  const rings=new Map(),batches=new Map(),tmp=new T.Object3D(),p=new T.Vector3(),n=new T.Vector3(),tint=new T.Color()
  let parent=room
  function piece(g,material,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    const m=typeof material==='number'?foundry:material,key=parent.id+'-'+m.uuid
    if(!batches.has(key))batches.set(key,{group:parent,m,xyz:[],norm:[],uv:[],rgb:[],idx:[]})
    const {xyz,norm,uv,rgb,idx}=batches.get(key),start=xyz.length/3
    const a=g.attributes,wood=m===walnut||m===ebony
    tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,ry,rz,'YXZ');tmp.updateMatrix()
    if(m===foundry)tint.setHex(material)
    for(let i=0;i<a.position.count;i++){
      p.fromBufferAttribute(a.position,i).applyMatrix4(tmp.matrix)
      n.fromBufferAttribute(a.normal,i)
      const u=a.uv.getX(i),v=a.uv.getY(i)
      if(g===cube){
        const A=n.x?d:w,B=n.y?d:h
        if(wood&&B>A)uv.push(v*B+x+.372*z,u*A+y)
        else uv.push(u*A,v*B)
      }else uv.push(u,v)
      n.divide(tmp.scale).normalize().applyQuaternion(tmp.quaternion)
      xyz.push(p.x,p.y,p.z);norm.push(n.x,n.y,n.z)
      if(m===foundry)rgb.push(tint.r,tint.g,tint.b)
    }
    if(g.index)for(const i of g.index.array)idx.push(start+i)
    else for(let i=0;i<a.position.count;i++)idx.push(start+i)
  }
  const box=(...args)=>piece(cube,...args)
  const post=(m,x,y,z,r,h)=>piece(tube,m,x,y,z,r,h,r)
  const hub=(m,x,y,z,r,d)=>piece(r>.34?cylinder:tube,m,x,y,z,r,d,r,H)
  const orb=(m,x,y,z,r)=>piece(sphere,m,x,y,z,r,r,r)
  function hoop(m,x,y,z,r,b,ry=0){
    const N=r>.72?68:r>.23?32:12,key=N+':'+b/r
    if(!rings.has(key))rings.set(key,new T.TorusGeometry(1,b/r,6,N))
    piece(rings.get(key),m,x,y,z,r,r,r,0,ry)
  }
  const beam=(m,x,y,u,v,z,w,d=w)=>box(m,(x+u)/2,(y+v)/2,z,w,hypot(u-x,v-y)+.009,d,0,0,atan2(x-u,v-y))
  const rail=(m,z,y,u,v,x,w,d=w)=>box(m,x,(y+v)/2,(z+u)/2,w,hypot(u-z,v-y)+.009,d,atan2(u-z,v-y))
  const pivot=(name,x,y,z)=>{
    const group=new T.Group();group.name=name;group.position.set(x,y,z);room.add(group);return group
  }
  const motion=[]
  // Warm, leaded stained glass. The iron chapter rings, rims and moving
  // hands are physical geometry just inside the backlit glass.
  const lens=paint(2048,2048,(c,w,h)=>{
    c.translate(w/2,h/2)
    const r=w/2
    const grad=c.createRadialGradient(-194,-217,8,0,0,r)
    grad.addColorStop(0,'#fff1be');grad.addColorStop(.45,'#c4d4db');grad.addColorStop(.74,'#60879f')
    grad.addColorStop(.769,'#c99f64');grad.addColorStop(.85,'#fce6ad');grad.addColorStop(1,'#cab081')
    c.fillStyle=grad;c.fillRect(-r,-r,w,h)
    for(let i=0;i<60;i++){
      c.fillStyle=['#fce9c617','#26262e29','#20374950','#232b3023','#9f87441f','#19202715'][Math.floor(rnd()*6)]
      c.beginPath();c.moveTo(0,0);c.arc(0,0,r*.753,0,TAU/60);c.fill()
      c.fillStyle='#241c18';c.fillRect(-1.5,-r*.77,3,r*.77)
      c.fillRect(-4,-r*.98,8,i%5?28:52)
      if(i%5===0){
        c.fillStyle='#261e1a';c.font='bold 124px Georgia,serif';c.textAlign='center';c.textBaseline='middle'
        c.fillText(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][i/5],0,-876)
        c.strokeStyle='#3c352e';c.lineWidth=9
        c.beginPath();c.ellipse(0,-478,84,257,0,0,TAU);c.stroke()
        c.beginPath();c.ellipse(0,-478,69,229,0,0,TAU);c.lineWidth=3;c.stroke()
        c.beginPath();c.arc(0,-638,43,0,TAU);c.fillStyle=i%10?'#27647d':'#9f552a';c.fill();c.stroke()
      }
      c.rotate(TAU/60)
    }
    for(const r of [134,186,279,460,687,768,788,950,968,996]){
      c.strokeStyle='#453128';c.lineWidth=6;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke()
    }
    for(let i=0;i<55000;i++){
      c.fillStyle=i%2?'#2e140e21':'#fce2b237';c.fillRect(rnd()*w-r,rnd()*h-r,1+rnd()*5,1+rnd()*6)
    }
    // Dirt collects under each lead ring, then runs down the face. Work in
    // the plane of the glass, keeping the changing world visible through it.
    c.save()
    for(const radius of [279,460,687,768,950,996]){
      for(let i=0;i<175;i++){
        const a=rnd()*TAU,x=sin(a)*radius,y=cos(a)*radius,fall=rnd()**3*168+7
        const wet=c.createLinearGradient(x,y,x,y+fall)
        wet.addColorStop(0,'#211d1687');wet.addColorStop(.32,'#35291b40');wet.addColorStop(1,'#7f705400')
        c.strokeStyle=wet
        c.lineWidth=.4+6*rnd()**3
        c.beginPath();c.moveTo(x,y)
        c.bezierCurveTo(x+3*rnd(),y+fall*.22,x-4*rnd(),y+fall*.48,x+1,y+fall)
        c.stroke()
      }
    }
    for(let i=0;i<8;i++){
      const a=rnd()*TAU
      let x=sin(a)*780,y=cos(a)*780
      for(let j=0;j<18;j++){
        const xn=x-16*sin(a)+(rnd()-.5)*29,yn=y-16*cos(a)+(rnd()-.5)*28
        c.strokeStyle='#231c15bf';c.lineWidth=1.85-.084*j
        c.beginPath();c.moveTo(x,y);c.lineTo(xn,yn);c.stroke()
        if(j%4===2){c.beginPath();c.moveTo(xn,yn);c.lineTo(xn+27*(rnd()-.5),yn+rnd()*32);c.stroke()}
        x=xn;y=yn
      }
    }
    // Iron salts have fanned down from one failing joint. The neighbouring
    // section was repaired with hand-cut glass of a different thickness.
    for(const [x,y,rad,color] of [[-462,-360,322,'#5a381977'],[-140,505,278,'#483a2066'],[320,173,215,'#2f534447']]){
      const rust=c.createRadialGradient(x,y,0,x,y,rad)
      rust.addColorStop(0,color);rust.addColorStop(1,'#603d1300')
      c.fillStyle=rust;c.fillRect(x-rad,y-rad,rad*2,rad*2)
    }
    c.restore()
  })
  const dial=liveGlass(unlit(new T.Color(1.74,1.44,1.09),{map:lens}),'suite',{stained:true})
  const transmit=dial.onBeforeCompile
  dial.customProgramCacheKey=()=> 'clock-tower-live-glass'
  dial.onBeforeCompile=(s,renderer)=>{
    transmit(s,renderer)
    s.uniforms.gritClock={value:grit}
    s.fragmentShader='uniform sampler2D gritClock;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 clockUV=2.*vMapUv-1.;
      float fleck=texture2D(gritClock,clockUV*.82).r;
      float misty=texture2D(gritClock,clockUV*.032).r;
      float mottle=texture2D(gritClock,clockUV*.011).r;
      float age=.24*fleck+.31*misty+.45*mottle;
      float shade=smoothstep(-.85,.81,clockUV.x+.48*clockUV.y+.17*(age-.5));
      vec2 q=(clockUV-vec2(.36,.13))*vec2(1.,1.49);
      float spill=exp(-7.*dot(q,q));
      vec3 transmittance=mix(vec3(.29,.25,.19),vec3(.86,.95,1.08),shade);
      transmittance+=vec3(.68,.95,1.1)*spill;
      float rim=1.-.55*smoothstep(.81,1.02,length(clockUV)+.13*(age-.45));
      diffuseColor.rgb*=rim*transmittance*(.63+.75*age);
    `)
  }
  const cy=8.44
  box(foot,0,-.199,0,17,.328,17)
  box(ebony,0,17.22,0,16.58,.5,16.58)
  for(const f of [-1,1]){
    box(ashlar,8.23*f,8.47,0,.51,17.5,16.41)
    box(ashlar,0,8.47,8.23*f,16.42,17.5,.51)
    for(const h of [.31,3.62,14.06,15.02]){
      box(chalk,7.936*f,h,0,.32,.269,16)
      box(chalk,0,h,7.936*f,16,.269,.32)
    }
  }
  hub(iron,0,cy,-7.624,6.36,.31)
  piece(new T.CircleGeometry(6,144),dial,0,cy,-7.45,1,1,1)
  for(const [r,b,m] of [[6.29,.143,bronze],[6.14,.09,gold],[5.97,.076,iron],[5.63,.037,brass],[4.53,.113,bronze],[4.41,.052,gold],[3.98,.042,iron],[1.11,.072,brass]])hoop(m,0,cy,-7.324,r,b)
  for(let i=0;i<60;i++){
    const a=TAU*i/60,u=sin(a),v=cos(a)
    hub(i%5?brass:gold,u*6.284,cy+v*6.284,-7.18,i%5?.059:.12,.097)
    if(i%5)continue
    box(iron,2.72*u,cy+2.72*v,-7.413,.064,3.48,.061,0,0,-a)
    box(gold,4.46*u,cy+4.46*v,-7.201,.21,.21,.051,0,0,-a+PI/4)
  }
  for(let k=0;k<2;k++){
    const len=k?4.96:3.68,w=k?.115:.204
    parent=pivot(k?'Minute arbor':'Hour arbor',0,cy,-7.162+k*.168)
    box(iron,0,len*.408,0,w,len*1.184,.124)
    box(gold,0,len*.372,.076,w*.32,len*1.12,.027)
    hoop(brass,0,len*.728,0,w*1.92,.044)
    piece(new T.ConeGeometry(w,1,8),iron,0,len-.188,0,1,.672,1)
    box(iron,0,-.89,0,w*1.97,w*1.97,.09,0,0,PI/4)
    const hand=parent
    motion.push(t=>{hand.rotation.z=(k?-1.087:1.012)-t*TAU/(k?3600:43200)})
  }
  parent=room
  hub(bronze,0,cy,-6.863,.492,.22)
  orb(gold,0,cy,-6.687,.303)
  // Mechanism
  // A common pitch keeps adjacent teeth engaged. The lower train's angular
  // velocities follow tooth count, with alternating direction of rotation.
  const pitch=.049
  function wheel(x,y,z,N,rpm,offset=0,angle=0){
    const r=N*pitch,thick=.123+r*.061
    const wheel=pivot('Great wheel · '+N+' teeth',x,y,z)
    wheel.rotation.y=angle
    parent=new T.Group();wheel.add(parent)
    const part=parent
    motion.push(t=>{part.rotation.z=offset+t*rpm*TAU/60})
    const shape=new T.Shape()
    for(let i=0;i<N;i++){
      for(const [k,v] of [[-.5,-.095],[-.278,-.095],[-.159,.083],[.159,.083],[.278,-.095]]){
        const a=(i+k)*TAU/N
        shape[i===0&&k===-.5?'moveTo':'lineTo']((r+v)*cos(a),(r+v)*sin(a))
      }
    }
    shape.closePath()
    const hole=new T.Path()
    hole.absarc(0,0,r*.811,0,TAU,true)
    shape.holes.push(hole)
    const blank=new T.ExtrudeGeometry(shape,{depth:thick,bevelThickness:.017,bevelSize:.012,bevelSegments:1,curveSegments:36})
    piece(blank,N%4===0?brass:steel,0,0,-thick/2,1,1,1)
    for(const sign of [-1,1]){
      hoop(gold,0,0,sign*(.014+thick/2),r*.837,.022)
      hoop(bronze,0,0,sign*(.014+thick/2),r*.894,.026)
    }
    const arms=N>34?8:6
    for(let k=0;k<arms;k++){
      const a=TAU*k/arms,u=sin(a),v=cos(a)
      box(bronze,.49*r*u,.49*r*v,0,r*.088,.702*r,.87*thick,0,0,-a)
      box(gold,.49*r*u,.49*r*v,thick*.447,r*.029,.702*r,.034,0,0,-a)
      for(const sign of [-1,1]){
        const b=a+sign*.154
        beam(iron,r*.56*u,r*.56*v,r*.844*sin(b),r*.844*cos(b),0,r*.04,thick*.78)
      }
      hub(iron,u*r*.863,v*r*.863,thick*.59,r*.023,.056)
      hub(brass,u*r*.863,v*r*.863,thick*.644,r*.012,.061)
    }
    hub(bronze,0,0,0,.227*r,thick*1.39)
    hub(gold,0,0,thick*.721,.203*r,.054)
    hub(iron,0,0,thick*.9,.153*r,thick*.59)
    hub(brass,0,0,thick*1.25,.093*r,.093)
    for(let i=0;i<8;i++)hub(steel,.174*r*cos(i*PI/4),.174*r*sin(i*PI/4),.763*thick,.016*r,.074)
    parent=wheel
    hub(iron,0,0,-.674,.114*r,1.446)
    parent=room
  }
  const teeth=[56,22,34,26]
  let x=-4.21
  for(let k=0;k<4;k++){
    const N=teeth[k],r=N*pitch
    wheel(x,3.56,-4.216,N,(k%2?-1:1)*1.65*56/N,k%2?PI/N:0)
    box(ebony,x,2.118,-5.502,.382,4.411,.386)
    for(const y of [.164,3.54,4.238])box(brass,x,y,-5.502,.483,.19,.459)
    rect(x,-5.502,.441,.441)
    if(3.56-r<2.07)rect(x,-4.216,r*2+.22,.683)
    if(k<3)x+=r+pitch*teeth[k+1]
  }
  box(ebony,.08,3.544,-5.726,13.72,.383,.327)
  box(walnut,.08,.21,-5.53,13.37,.36,.411)
  rect(0,-5.52,13.437,.381)
  for(let s of [-1,1]){
    const x=s*6.691
    box(ebony,x,8.41,-2.123,.523,16.88,.498)
    box(ebony,x,8.41,-5.479,.523,16.88,.498)
    rect(x,-2.123,.55,.54)
    rect(x,-5.479,.55,.54)
    for(let y of [.31,4.35,7.87,11.67,14.144]) {
      box(bronze,x,y,-2.123,.662,.189,.637)
      box(bronze,x,y,-5.479,.662,.189,.637)
    }
    for(let y of [4.72,9.557,11.92]){
      box(ebony,x,y,-3.793,.549,.34,3.776)
      rail(walnut,-5.42,y-1.026,-4.198,y,x,.274)
      rail(walnut,-2.12,y-1.026,-3.342,y,x,.274)
    }
    wheel(x*.897,7.547,-3.518,33,s*2.711,.24)
    wheel(x*.897,10.144,-3.518,20,-s*2.711*33/20,-.24*33/20+PI/20)
    wheel(s*6.12,3.14,1.864,51,-s*1.28,0,-s*H)
    wheel(s*6.12,6.815,1.864,24,s*1.28*51/24,PI/24,-s*H)
    rect(s*6.12,1.864,.945,5.072)
    for(const y of [3.14,6.815]){
      box(ebony,s*7.46,y,1.864,.56,.564,5.76)
      box(brass,s*7.29,y,1.864,.651,.839,.83)
    }
    beam(ebony,s*6.691,8.997,s*3.66,11.43,-2.123,.38)
    // Winding chains and suspended brass counterweights.
    const link=new T.TorusGeometry(1,.222,3,7)
    const weight=pivot('Going weight',s*4.46,0,-1.017)
    parent=weight
    const level=s===1?6.53:4.29
    const L=.926
    post(brass,0,level,0,.31,2*L)
    for(const y of [-.92,-.73,.73,.92])post(bronze,0,level+y,0,.349,.09)
    for(let i=0;i<12;i++)post(gold,.312*cos(i*PI/6),level,.312*sin(i*PI/6),.016,1.41)
    orb(bronze,0,level-L-.022,0,.148)
    for(let i=0;i<63;i++)piece(link,iron,0,level+L+i*.138,0,.078,.108,.078,0,(i%2)*H+.31)
    motion.push(t=>{weight.position.y=s*.324*sin(t*.116)})
    parent=room
    box(ebony,s*4.46,13.644,-1.462,.229,.31,2.12)
    hub(brass,s*4.46,13.809,-1.017,.323,.22)
  }
  // The pendulum has a 9.6 m effective length. Use the small-angle period
  // with the first amplitude correction rather than an arbitrary timer.
  box(ebony,0,11.643,-2.12,13.344,.443,.56)
  box(brass,0,11.643,-1.83,13.344,.056,.051)
  box(ebony,0,14.124,-2.121,.383,4.871,.482)
  for(const s of [-1,1])beam(bronze,0,11.6,3.31*s,14.514,-2.12,.138)
  const pend=pivot('Regulator',0,11.472,-1.865)
  parent=pend
  const length=9.6,arc=.211
  for(const k of [-1,0,1])post(k?gold:iron,k*.123,-4.82,0,k?.033:.061,9.62)
  for(let j=0;j<6;j++)box(brass,0,-.63-1.523*j,0,.391,.107,.21)
  hub(bronze,0,0,0,.489,.439)
  hub(gold,0,0,.221,.381,.086)
  hub(iron,0,0,.318,.174,.121)
  piece(sphere,brass,0,-length,0,1.03,1.03,.288)
  for(const f of [-1,1]){
    hoop(gold,0,-length,f*.067,1.031,.059)
    hoop(bronze,0,-length,f*.182,.833,.039)
    hoop(gold,0,-length,f*.242,.621,.025)
    for(let j=0;j<16;j++){
      const a=j*PI/8,b=j%2?.423:.563
      box(j%2?bronze:gold,b*sin(a),-length+b*cos(a),f*.257,.047,b,.047,0,0,-a)
    }
    hub(iron,0,-length,f*.301,.303,.121)
    hub(gold,0,-length,f*.381,.209,.067)
  }
  post(brass,0,-length-1.135,0,.083,.31)
  post(iron,0,-length-1.251,0,.133,.082)
  motion.push(t=>{pend.rotation.z=arc*sin(t*sqrt(9.81/length)/(1+arc*arc/16)+1.28)})
  parent=room
  rect(0,-1.864,6.613,.813)
  // Interior
  const lanterns=[]
  const smoke=paint(128,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h)
    g.addColorStop(0,'#352212');g.addColorStop(.23,'#c5905d');g.addColorStop(.71,'#ffe9bf');g.addColorStop(1,'#594127')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    for(let i=0;i<1800;i++){
      c.fillStyle='#3a302734';c.fillRect(w*rnd(),h*rnd()**2,2.25*rnd(),24*rnd())
    }
  })
  const embers=[0,.18,.61,1.15].map((level,i)=>i?
    unlit(new T.Color(5.1*level,2.56*level,.94*level),{map:smoke}):mat(0x33342e,{map:smoke,roughness:.31}))
  function lantern(x,y,z,s=1,fire=2){
    box(embers[fire],x,y,z,.338*s,.553*s,.338*s)
    for(let i of [-1,1])for(let j of [-1,1])box(iron,x+i*.173*s,y,z+j*.173*s,.047*s,.614*s,.047*s)
    box(bronze,x,y-.314*s,z,.464*s,.098*s,.464*s)
    box(brass,x,y+.321*s,z,.503*s,.101*s,.503*s)
    piece(new T.ConeGeometry(.431,.296,4),iron,x,y+.503*s,z,s,s,s,0,PI/4)
    hoop(brass,x,y+.689*s,z,.103*s,.022*s)
    if(fire)lanterns.push([x,y,z,s*[0,.48,.79,1.04][fire]])
  }
  // A work lamp hangs ahead of the large wheel, leaving enough clearance
  // between the casting, pendulum and suspended chain.
  lantern(-3.54,2.11,-2.66,.82,3)
  post(iron,-3.54,7.052,-2.66,.022,8.77)
  for(let i=0;i<22;i++)hoop(bronze,-3.54,2.742+.10*i,-2.66,.061,.012,(i%2)*H)
  box(brass,-3.54,11.533,-2.462,.27,.413,.677)
  const floorShade=paint(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'#000000ee');g.addColorStop(.52,'#000000b0');g.addColorStop(1,'#00000000')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  const softShadow=unlit(0xffffff,{map:floorShade,transparent:true,depthWrite:false})
  function shadow(x,z,w,d){piece(plane,softShadow,x,-.021,z,w,d,1,-H)}
  shadow(0,-4.22,16.2,6.15)
  shadow(0,-1.84,6.31,2.47)
  const mist=paint(128,128,c=>{
    const grad=c.createRadialGradient(64,64,0,64,64,64)
    for(const [r,a] of [[0,1],[.069,.78],[.201,.39],[.43,.114],[.83,.016],[1,0]])grad.addColorStop(r,'rgba(255,137,34,'+a+')')
    c.fillStyle=grad;c.fillRect(0,0,128,128)
  })
  const lancet=paint(256,1024,(c,w,h)=>{
    c.fillStyle='#201d24';c.fillRect(0,0,w,h)
    for(let i=0;i<28;i++)for(let j=0;j<9;j++){
      c.fillStyle=['#b7bec8','#b1c9d9','#b8b191','#d0dbe3','#83969e'][Math.floor(rnd()*5)]
      const x=32*j+16*(i%2),y=i*39
      c.beginPath();c.moveTo(x,y-37);c.lineTo(x+15,y);c.lineTo(x,y+37);c.lineTo(x-15,y);c.fill()
    }
    c.fillStyle='#261e19'
    for(let i=0;i<7;i++)c.fillRect(0,156*i,w,7)
    c.fillRect(120,0,16,h)
  })
  const moons=liveGlass(unlit(new T.Color(.56,.94,1.63),{map:lancet}),'suite',{stained:true})
  const slit=new T.Shape()
  slit.moveTo(-.5,0);slit.lineTo(.5,0);slit.lineTo(.5,.82)
  slit.quadraticCurveTo(.5,.94,0,1);slit.quadraticCurveTo(-.5,.94,-.5,.82);slit.closePath()
  const slitPanel=new T.ShapeGeometry(slit,12)
  for(let j=0;j<slitPanel.attributes.uv.count;j++)slitPanel.attributes.uv.setX(j,slitPanel.attributes.uv.getX(j)+.5)
  for(let s of [-1,1]){
    for(let z of [-6.72,-2.19,2.24,6.72]){
      box(chalk,s*7.726,8.383,z,.436,16.75,.71)
      for(let y of [.47,4.31,9.69,12.13,12.52])box(chalk,s*7.649,y,z,.66,.29,.99)
      box(ebony,s*6.13,12.274,z,3.87,.419,.559)
      box(ebony,s*4.464,13.572,z,.361,3.397,.408)
      beam(walnut,7.71*s,9.099,4.43*s,12.23,z,.293)
      beam(ebony,4.45*s,12.1,.04*s,16.58,z,.374)
      beam(bronze,4.41*s,12.085,.02*s,15.77,z,.089)
      for(let k=0;k<3;k++)box(brass,s*4.46,12.035+k*.344,z,.49,.08,.48)
      if(s===1)box(ebony,0,15.01,z,15.781,.449,.622)
    }
    for(let z of [-4.472,.072,4.431]){
      piece(slitPanel,dark,7.783*s,4.412,z,2.097,7.33,1,0,-s*H)
      piece(slitPanel,moons,7.743*s,4.535,z,1.746,7.061,1,0,-s*H)
      for(let f of [-1,1]){
        box(chalk,7.601*s,7.289,z+f*1.041,.346,5.81,.18)
        rail(chalk,z+f*1.041,10.163,z+f*.738,11.234,7.601*s,.346,.174)
        rail(chalk,z+f*.738,11.234,z,11.83,7.601*s,.346,.174)
      }
      box(chalk,s*7.667,4.337,z,.542,.264,2.489)
      box(ebony,s*7.533,7.644,z,.194,.151,2.117)
    }
    for(let y of [14.333,16.532])box(ebony,s*3.813,y,0,.472,.539,16)
    for(let x of [1.51,5.474]){
      const z=7.614
      box(ebony,x*s,6.678,z,.444,13.3,.472)
      box(chalk,x*s,.419,z,.72,.841,.72)
      for(let y of [1.53,4.57,7.863,11.817])box(bronze,x*s,y,z,.548,.17,.578)
    }
    box(walnut,s*3.569,1.614,7.84,3.754,3.386,.26)
    for(let j=0;j<8;j++)box(ebony,s*(1.87+.463*j),1.671,7.67,.056,3.39,.068)
    for(let y of [.348,2.31,3.348])box(ebony,s*3.596,y,7.594,3.811,.118,.164)
    box(iron,s*2.47,1.891,7.237,.113,.104,.87)
    lantern(s*2.47,2.298,6.897,1,s<0?1:3)
    shadow(s*6.43,1.881,3.184,8.87)
    shadow(s*1.57,3.74,1.861,8.137)
  }
  // Split oak door with hammered straps, bosses and pull rings.
  box(dark,0,1.862,7.707,2.833,3.783,.326)
  for(let s of [-1,1]){
    for(let i=0;i<5;i++)box(walnut,s*(.133+i*.265),1.759,7.474,.255,3.562,.146)
    for(let y of [.335,1.176,2.783,3.371]){
      box(iron,s*.776,y,7.369,1.129,.134,.076)
      box(brass,s*.248,y,7.331,.112,.112,.032,0,0,PI/4)
      for(let k=0;k<4;k++)hub(brass,s*(.39+k*.271),y,7.307,.028,.041)
    }
    box(bronze,s*.222,1.516,7.343,.19,.36,.105)
    hoop(gold,s*.222,1.396,7.232,.13,.021)
    orb(brass,s*.222,1.541,7.219,.059)
    beam(chalk,s*1.756,3.61,0,5.314,7.559,.316,.436)
    box(chalk,s*1.677,1.886,7.469,.312,3.774,.454)
  }
  for(let k=-7;k<=7;k++)box(ebony,k*.207,3.676+(7-Math.abs(k))*.098,7.627,.204,.203+(7-Math.abs(k))*.196,.25)
  box(chalk,0,3.75,7.482,3.35,.23,.444)
  rect(0,7.86,15.89,.681)
  // Timber service walk, its projecting crossway and the safety rail in
  // front of the 2.1 m regulator. Feet use a single level across the room.
  for(let i=0;i<22;i++){
    const z=1.241+.268*i
    box(i%11?walnut:ebony,0,-.041+rnd()*.009,z,2.709,.126,.261)
    for(let s of [-1,1])post(iron,1.184*s,.034,z,.023,.021)
  }
  for(let i=0;i<35;i++){
    const x=(i-17)*.277
    box(i%8?walnut:ebony,x,-.04,.044,.271,.132,2.073)
    for(let z of [-.789,.91])post(iron,x,.033,z,.023,.023)
  }
  for(let s of [-1,1]){
    box(ebony,s*1.389,.021,4.041,.115,.157,5.912)
    for(let k=0;k<5;k++){
      let z=1.22+k*1.246
      post(iron,s*1.389,.538,z,.05,1.066)
      for(let y of [.126,.874,1.042])post(brass,s*1.389,y,z,.093,.084)
      if(k===0||k===4){
        post(bronze,s*1.389,1.064,z,.18,.098)
        lantern(s*1.389,1.407,z,.826,k===0?(s<0?2:0):(s<0?0:1))
      }
    }
    for(let y of [.437,.948])box(bronze,s*1.389,y,3.704,.065,.063,4.992)
    rect(1.389*s,3.704,.136,5.112)
  }
  for(let j=-4;j<=4;j++){
    post(iron,j*.813,.483,-.98,.047,.966)
    orb(gold,j*.813,.993,-.98,.074)
    post(brass,j*.813,.161,-.98,.094,.313)
  }
  box(brass,0,.966,-.98,6.623,.075,.087)
  box(bronze,0,.467,-.98,6.607,.048,.072)
  rect(0,-.98,6.65,.148)
  // Repair bench, clockmaker's folio and spare wheels.
  box(walnut,-4.99,.901,5.886,3.527,.189,1.369)
  box(ebony,-4.99,.776,5.886,3.407,.16,1.251)
  for(let s of [-1,1])for(let j of [-1,1]){
    box(ebony,-4.99+s*1.495,.414,5.886+j*.474,.163,.828,.164)
  }
  rect(-4.99,5.886,3.537,1.378);shadow(-4.99,5.886,5.026,2.768)
  lantern(-6.273,1.31,6.111,.885)
  for(let i=0;i<5;i++){
    const a=i*.21,y=1.036+.114*i
    for(let f of [-1,1])box(i%2?velvet:ebony,-3.796,y+.043*f,6.003,.643,.023,.524,0,a)
    box(linen,-3.796,y,6.003,.616,.072,.519,0,a)
  }
  const plan=paint(512,384,(c,w,h)=>{
    c.fillStyle='#cfb893';c.fillRect(0,0,w,h);c.strokeStyle='#614931'
    c.lineWidth=3;c.strokeRect(13,13,486,358)
    for(const [x,y,r] of [[171,175,127],[362,160,65],[295,289,41],[423,286,67]]){
      for(const f of [1,.86,.67,.14]){
        c.beginPath();c.arc(x,y,f*r,0,TAU);c.stroke()
      }
      for(let i=0;i<60;i++){
        c.save();c.translate(x,y);c.rotate(i*PI/30)
        c.beginPath();c.moveTo(0,i%5?r*.87:r*.14);c.lineTo(0,r);c.stroke();c.restore()
      }
    }
  })
  piece(plane,mat(0xffffff,{map:plan}),-5.07,.998,5.847,1.314,.984,1,-H,.121)
  for(let k=0;k<5;k++){
    const x=4.48+(k%3)*.971,y=.438+(k>2?.896:0),z=6.655
    box(walnut,x,y,z,.946,.884,1.065)
    for(let s of [-1,1])box(iron,x+s*.338,y,z,.069,.914,1.104)
    box(brass,x,y,z-.553,.111,.161,.055)
  }
  rect(5.418,6.655,2.939,1.123)
  hoop(bronze,6.411,1.051,5.907,1.044,.084)
  for(let k=0;k<4;k++)box(brass,6.411,1.051,5.907,.067,2.053,.08,0,0,k*PI/4)
  hub(iron,6.411,1.051,5.907,.22,.241)
  rect(6.411,5.914,2.09,.244)
  // Warm task lighting beneath the cold spill from the main dial.
  const glow=unlit(0xffffff,{map:mist,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const glints=new T.InstancedMesh(plane,glow,lanterns.length)
  glints.frustumCulled=false;room.add(glints)
  const dust=new T.BufferGeometry(),specks=[]
  for(let i=0;i<3100;i++)specks.push((rnd()-.5)*15,.22+15*rnd(),(rnd()-.5)*14)
  dust.setAttribute('position',new T.Float32BufferAttribute(specks,3))
  const air=new T.Points(dust,new T.PointsMaterial({color:0xffe1ae,size:.06,transparent:true,map:mist,depthWrite:false,blending:T.AdditiveBlending}))
  room.add(air)
  function source(color,x,y,z,level,d){
    const lamp=new T.PointLight(color,level,d,1.86);lamp.position.set(x,y,z);room.add(lamp);return lamp
  }
  source(0x98ccff,2.461,9.341,-6.55,139,15.1)
  const warm=source(0xffae50,-3.54,2.18,-2.45,32,8.8)
  source(0xffc485,2.452,2.374,6.63,14.4,6.8)
  source(0xffb361,-1.389,1.52,1.31,9.6,6.25)
  for(const {group,m,xyz,norm,uv,rgb,idx} of batches.values()){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    if(rgb.length)g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.setIndex(idx)
    const mesh=new T.Mesh(g,m)
    mesh.receiveShadow=false;mesh.castShadow=false;group.add(mesh)
  }
  updates.push((time,dt,camera)=>{
    if(!scene.visible)return
    for(const step of motion)step(time)
    wick.value=1+.066*sin(time*3.77)+.03*sin(time*11.24)+.018*cos(time*14.661)
    warm.intensity=32*wick.value
    embers[3].color.setRGB(5.81*wick.value,2.92*wick.value,.91*wick.value)
    air.position.set(.375*sin(time*.264),.182*cos(time*.34),.271*cos(time*.114))
    tmp.quaternion.copy(camera.quaternion)
    lanterns.forEach(([x,y,z,s],i)=>{
      tmp.position.set(x,y,z);tmp.scale.setScalar(s*(3.491+.116*sin(time*4.87+i)))
      tmp.updateMatrix();glints.setMatrixAt(i,tmp.matrix)
    })
    glints.instanceMatrix.needsUpdate=true
  })
}
