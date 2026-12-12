// A shared relief and albedo painting for the stretch between the coach road
// and the station steps. All drawing coordinates are in metres on the ground.
function tracks(T,random) {
  const paper=document.createElement('canvas')
  paper.width=1024;paper.height=5632
  const g=paper.getContext('2d')
  g.scale(64,64);g.translate(8,-306)
  g.fillStyle='#edf5ff';g.fillRect(-8,306,16,88)
  const centre=z=>.44*Math.sin(.136*z)+.6*Math.sin(.068*z+2)
  function line(x,a,b,layers){
    g.beginPath()
    for(let z=a;z<=b;z+=.25)g.lineTo(x(z),z)
    for(const [width,color] of layers){
      g.strokeStyle=color;g.lineWidth=width;g.stroke()
    }
  }
  // Worn crown, then the separate paths of two coaches with different gauges.
  line(centre,306,394,[[6.7,'#7390aa19'],[5.4,'#899ba932'],[4.2,'#78818c37'],[3,'#a5917144']])
  for(let i=0;i<82;i++){
    const a=298+random()*89,b=a+3+random()*25
    const lateral=(random()-.5)*5.75
    line(z=>centre(z)+lateral+.18*Math.sin(.34*z+a),a,b,
      [[.13+random()*.61,i%4?'#584e4310':'#ffffff29']])
  }
  for(const pass of [-1,1])for(const wheel of [-1,1]){
    const x=z=>centre(z)+pass*(.55+.21*Math.sin(z*.19)) + wheel*(.79+pass*.027)
    line(x,306,394,[[.36,'#faffff6b'],[.26,'#8096aa77'],[.17,'#696560a2'],[.105,'#574c42b0']])
    line(z=>x(z)+.102,306,394,[[.056,'#f5faffac']])
    line(z=>x(z)-.043,306,394,[[.031,'#393739ae']])
    for(let k=0;k<970;k++){
      const z=306+random()*88
      g.fillStyle=k%3?'#655a497a':'#fffdeb96'
      g.fillRect(x(z)+.35*(random()-.5),z,.02+random()*.09,.017+random()**3*.24)
    }
  }
  // A sole and separate heel, with packed snow at the rim and in the treads.
  // Draw once above final resolution and mirror it for alternate steps.
  const boot=document.createElement('canvas')
  boot.width=54;boot.height=102
  const b=boot.getContext('2d')
  b.translate(27,51)
  function sole(s,x,y,color) {
    b.save();b.translate(x,y);b.scale(s,s);b.fillStyle=color
    b.beginPath();b.moveTo(2,-37)
    b.bezierCurveTo(18,-37,19,-13,12,-5)
    b.bezierCurveTo(8,2,10,8,7,9)
    b.lineTo(-8,9);b.bezierCurveTo(-13,-2,-24,-36,2,-37)
    b.fill()
    b.beginPath();b.roundRect(-10,12,21,22,[3,3,9,9]);b.fill()
    b.restore()
  }
  sole(1.29,0,0,'#ffffffb5');sole(1.11,1,1,'#687685')
  sole(.96,-1,-1,'#394557');sole(.89,1,2,'#71818b')
  b.lineWidth=3;b.strokeStyle='#b1c4cd'
  for(let y=-26;y<30;y+=8){
    if(y===6)continue
    b.beginPath();b.moveTo(-7,y-3);b.lineTo(0,y+1);b.lineTo(7,y-3);b.stroke()
  }
  function trail(x,z,X,Z,wave){
    const distance=Math.hypot(X-x,Z-z), stride=.51+random()*.29
    const yaw=Math.atan2(X-x,z-Z),cs=Math.cos(yaw),sn=Math.sin(yaw)
    const size=.83+random()*.34,age=.34+.62*random(),phase=random()*6
    for(let r=.1,side=1;r<distance;r+=stride*(.94+random()*.12),side=-side){
      const f=r/distance
      const shimmy=wave*Math.sin(r*.46+phase)*Math.sin(f*Math.PI)
      const offset=side*(.092+random()*.053)+shimmy
      const px=x+sn*r+cs*offset,pz=z-cs*r+sn*offset
      g.save()
      g.translate(px,pz);g.rotate(yaw+side*.12+.12*(random()-.5)+.35*wave*Math.cos(r*.46+phase))
      g.scale(-side*size,size)
      g.globalAlpha=age*(.75+random()*.25)
      g.drawImage(boot,-.102,-.192,.204,.384)
      g.fillStyle='#6d737caa'
      for(let n=0;n<6;n++)g.fillRect((random()-.5)*.2,random()*.34-.11,.019,.014+random()*.018)
      g.restore()
    }
  }
  for(const s of [-1,1]){
    for(let n=0;n<5;n++){
      const x=s*(.64+n*.92)
      if(n%2)trail(x,306,x-.25,394,.63)
      else trail(x+.12,394,x-.31,306,.52)
    }
    for(let i=0;i<8;i++){
      const z=374.83-8.61*i
      const door=z+((2*i+(s===1?1:0))%5===1?0:2.19)
      trail(s*6.65,door,s*3.4,door-3-random()*5,.26)
      trail(-s*(2+random()*3),door+3+random()*5,s*6.4,door+.14,.28)
    }
  }
  // Salt grains, kicked-up flecks of ice, and slush softening old impressions.
  for(let n=0;n<38000;n++){
    const z=306+random()*88,x=centre(z)+(random()-.5)*(n%2?12:5)
    const r=.012+.076*random()**4
    g.fillStyle=n%3?'#ffffff77':'#58595048'
    g.fillRect(x,z,r,r*(.47+random()*1.57))
  }
  const relief=new T.CanvasTexture(paper)
  relief.colorSpace=T.SRGBColorSpace;relief.anisotropy=8
  return relief
}

export function build(ctx){
  const {THREE:T,scene,updates}=ctx
  let seed=72591
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const {sin,cos,abs}=Math
  const map=tracks(T,random)
  const mat=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.039,roughness:.83,vertexColors:true})
  // Accumulate drifts in the gaps between shops. Lower the border of the
  // snowpack into the terrain so no vertical seam is exposed at grazing angles.
  const cols=94,rows=490
  const lane=new T.PlaneGeometry(16,88,cols,rows)
  lane.rotateX(-Math.PI/2);lane.translate(22,31,350)
  const p=lane.attributes.position,colors=new Float32Array(p.count*3),spill=new Float32Array(p.count)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)-22,z=p.getZ(i),a=abs(x)
    const ripple=.005*sin(z*2+x*7)+.006*cos(x*3.9-z*1.7)+.005*random()
    const crest=.56+.25*sin(x*3.2+z*1.56)+.12*sin(x*4-z*3)+.07*cos(x*7+z)
    const side=T.MathUtils.smoothstep(a,3.75,6.3)
    const drift=side*(.092+crest*(.17+.45*(.5-.5*cos((z-374.83)*.73))))
    const border=Math.min(8-a,394-z,z-306)
    const edge=T.MathUtils.smoothstep(border,0,.8+.3*sin(z*2+x))
    p.setY(i,31-.024+edge*(.055+ripple+drift))
    const shade=(.985-.28*side)*(1+ripple*3)
    colors.set([shade,shade,shade],i*3)
    // Read the actual shop lamps and lit bays, including off-centre
    // displays. Bake the falloff once on the 18 cm snow grid.
    for(const light of ctx.streetLights??[]){
      const dz=z-light.z
      if(Math.abs(dz)>light.radius)continue
      const dx=x+22-light.x
      const d=Math.sqrt(dx*dx+dz*dz)
      const strength=1-T.MathUtils.smoothstep(d,0,light.radius)
      spill[i]+=strength*strength*light.power
    }
  }
  lane.setAttribute('spill',new T.BufferAttribute(spill,1))
  lane.setAttribute('color',new T.BufferAttribute(colors,3));lane.computeVertexNormals()
  // On foot follow the banks as well as the road. Read back the same grid,
  // keeping the little ice ripples out of the camera's vertical motion.
  ctx.floors?.push((x,z)=>{
    if(x<=14||x>=30||z<=306||z>=394)return
    const u=(x-14)*cols/16,v=(z-306)*rows/88
    const i=Math.floor(u),j=Math.floor(v),k=j*(cols+1)+i
    const {lerp}=T.MathUtils
    const a=lerp(p.getY(k),p.getY(k+1),u-i)
    const b=lerp(p.getY(k+cols+1),p.getY(k+cols+2),u-i)
    return Math.max(31,lerp(a,b,v-j))
  })
  // Amber shop-window spill and tiny patches of polished ice.
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float spill; varying float amber;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n amber=spill;')
    shader.fragmentShader='varying float amber;\n'+shader.fragmentShader
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(.34,roughnessFactor,smoothstep(.1,.58,diffuseColor.r));
    `).replace('#include <opaque_fragment>',`
      outgoingLight+=diffuseColor.rgb*vec3(1.05,.49,.17)*amber;
      #include <opaque_fragment>
    `)
  }
  const road=new T.Mesh(lane,mat);road.name='High Street · bootprints and coach ruts'
  road.receiveShadow=true;scene.add(road)

  // Two fixed populations: thick flurries in the sheltered street and a
  // lighter curtain over the railway. Motion and shelter tests run on the GPU.
  const seeds=[]
  for(let i=0;i<20000;i++){
    const street=i<11100
    seeds.push((random()-.5)*(street?16:105),random(),street?298+random()*100:383+random()*59)
  }
  const snow=new T.BufferGeometry()
  snow.setAttribute('position',new T.Float32BufferAttribute(seeds,3))
  const uniforms={seconds:{value:0},screenHeight:{value:900},light:{value:1}}
  const crystal=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms,
    vertexShader:`
      uniform float seconds,screenHeight,light;
      varying vec4 tint;
      void main(){
        float id=position.y,phase=id*3469.;
        float size=fract(id*93.12),age=fract(id+seconds*(.026+.045*size));
        float gust=sin(seconds*1.37+position.z*.18+age*2.);
        vec3 p=vec3(position.x,31.+(1.-age)*30.,position.z);
        p.x+=3.8*(age-.5)+.73*gust+.21*sin(phase+seconds*2.56);
        p.z+=.74*cos(seconds*.92+phase)+age*.68;
        float x=abs(p.x);
        float floorY=31.;
        if(p.z>308. && p.z<381. && x>5.52 && x<34.)floorY=56.;
        if(p.z>398.75 && p.z<417.2 && x<25.3)
          floorY=x<4.25?55.5:45.4-.59*abs(p.z-408.);
        if(p.z>414.8 && p.z<424.8 && x<40.)floorY=max(floorY,38.35);
        if(p.z>424.8 && p.z<430.6)floorY=36.6;
        float alpha=smoothstep(floorY+.12,floorY+1.3,p.y)*smoothstep(.0,.09,age);
        p.x+=22.;
        vec4 eye=modelViewMatrix*vec4(p,1.);
        float d=length(eye.xyz);
        alpha*=smoothstep(.28,1.65,d)*(1.-smoothstep(23.,58.,d));
        float diameter=(.008+.027*size*size)*.5*screenHeight*projectionMatrix[1][1]/max(1.,-eye.z);
        gl_PointSize=clamp(diameter,1.5,19.);
        gl_Position=projectionMatrix*eye;
        float amber=smoothstep(2.,6.,x)*(1.-smoothstep(33.,39.,p.y));
        vec3 ice=mix(vec3(.86,1.04,1.36)*light,vec3(2.,1.21,.57),amber);
        tint=vec4(ice,alpha*(.43+.39*size+.11*sin(phase+seconds*4.))*min(1.,diameter*.82));
      }`,
    fragmentShader:`
      varying vec4 tint;
      void main(){
        vec2 uv=gl_PointCoord-.5;
        float glow=1.-smoothstep(.035,.25,dot(uv,uv));
        gl_FragColor=vec4(tint.rgb,tint.a*glow);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const flakes=new T.Points(snow,crystal)
  flakes.name='Hogsmeade · windblown snow';flakes.frustumCulled=false
  scene.add(flakes)
  updates.push((t,dt,camera)=>{
    const p=camera.position
    road.visible=Math.hypot(p.x-22,p.y-31,p.z-350)<165
    flakes.visible=Math.hypot(p.x-22,p.y-42,p.z-370)<151
    if(!flakes.visible)return
    uniforms.seconds.value=t
    uniforms.screenHeight.value=ctx.renderer?.domElement?.height||900
    uniforms.light.value=ctx.atmosphere?.night.value ? .75 : 1.53
  })
}
