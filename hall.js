import {liveGlass} from './windows.js'
// Great Hall. Coordinates below are local to the centre of the nave.
export function build(ctx) {
  const {scene,THREE:T,rect,materials,updates}=ctx
  const hall = new T.Group()
  hall.name = 'The Great Hall'
  hall.position.set(22,40,17)
  scene.add(hall)
  let seed = 128728
  function rnd() {seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296}
  const {stone,trim,roof,dark} = materials
  // Local falloff about the hanging braziers. Only the adjacent wall and
  // corbel materials pay for this light, regardless of the number of bays.
  const fireTime={value:0}
  const assemblyMode=ctx.hallAssembly={value:0}
  const grainData=new Uint8Array(256*256)
  let weatherSeed=9873
  for(let j=0;j<grainData.length;j++){
    weatherSeed=(Math.imul(weatherSeed,1664525)+1013904223)>>>0
    grainData[j]=weatherSeed>>>24
  }
  const ageing=new T.DataTexture(grainData,256,256,T.RedFormat)
  ageing.wrapS=ageing.wrapT=T.RepeatWrapping
  ageing.minFilter=T.LinearMipmapLinearFilter;ageing.magFilter=T.LinearFilter
  ageing.generateMipmaps=true;ageing.needsUpdate=true
  // Each bracket has a different number of surviving tapers. The same
  // irregular sequence drives the smoke, corbel light and floor reflection.
  const basketHeat=[.16,1.07,0,.51,1.62,.08,.29, .76,0,.14,1.24,.22,.035,1.52]
  const fireEnergy=(x,row)=>`(float[14](${basketHeat.map(n=>n.toFixed(3)).join(',')})[int(${row}+3.)+(${x}>0.?7:0)])`
  // Five possible places for tapers per section. Use the actual flame
  // positions for the falloff on wood and cutlery, including empty places.
  const lights=new Float32Array(12*5*4)
  const tableLights=new T.DataTexture(lights,5,12,T.RGBAFormat,T.FloatType)
  tableLights.needsUpdate=true
  function byFire(m,metal=false){
    m.customProgramCacheKey=()=>metal?'griffin-v1':'sconce-v1'
    m.onBeforeCompile=shader=>{
      shader.uniforms.fireTime=fireTime
      shader.uniforms.assemblyMode=assemblyMode
      shader.uniforms.ageing={value:ageing}
      shader.fragmentShader='uniform float fireTime,assemblyMode; uniform sampler2D ageing;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 pw=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition-vec3(22.,40.,17.);
        float row=clamp(floor(pw.z/6.15+.5),-3.,3.);
        vec3 nf=transpose(mat3(viewMatrix))*normal;
        float phase=2.8*row+sign(pw.x)*1.12;
        float flicker=1.+.073*cos(8.1*fireTime+phase)+.047*sin(fireTime*4.7-phase);
        vec3 bulb=vec3(8.75*sign(pw.x),3.99,row*6.15)-pw;
        vec3 lamp=normalize(bulb);
        float r2=dot(bulb,bulb);
        float griffinRadiance=max(dot(nf,lamp),0.)*(1.-smoothstep(4.,13.,r2))/(.49+r2);
        float patinated=.53*texture2D(ageing,(pw.zy+pw.x*vec2(.63,-.31))*.037).r
          +.32*texture2D(ageing,(pw.xy+pw.z*vec2(.42,.18))*.19).r
          +.15*texture2D(ageing,(pw.xz+pw.y*vec2(.53,.41))*.61).r;
        float vigour=mix(${fireEnergy('pw.x','row')},.79+.29*sin(phase),assemblyMode);
        vec3 warmth=mix(vec3(1.,.309,.054),vec3(1.,.427,.125),assemblyMode)*flicker*vigour;
        ${metal?`
          vec3 eyeDirection=normalize(vViewPosition);
          vec3 bounce=normalize(bulb+vec3(-sign(pw.x),.21,0.));
          float edge=pow(1.-clamp(dot(normal,eyeDirection),0.,1.),3.);
          float hot=pow(max(0.,dot(normalize(eyeDirection+mat3(viewMatrix)*bounce),normal)),13.);
          float pit=smoothstep(.4,.74,patinated);
          vec3 reflected=transpose(mat3(viewMatrix))*reflect(-eyeDirection,normal);
          float windowEdge=smoothstep(.02,.32,reflected.y)*(1.-smoothstep(.41,.6,reflected.y));
          float rimLight=windowEdge*max(-reflected.x*sign(pw.x),0.);
          outgoingLight+=warmth*(diffuseColor.rgb*griffinRadiance*15.+.55*hot/(r2+.45))
                        +vec3(.103,.152,.176)*(edge*.46+max(nf.y,0.)*.26+.89*rimLight);
          outgoingLight*=mix(vec3(1.11,1.05,.98),vec3(.26,.49,.41),pit);
        `:`
          outgoingLight+=diffuseColor.rgb*warmth*griffinRadiance*8.6;
          vec2 stainUV=vec2(pw.z+.21*pw.x,pw.y);
          float smear=.48*texture2D(ageing,stainUV*vec2(.016,.003)).r
            +.36*texture2D(ageing,stainUV*.0053).r+.16*texture2D(ageing,stainUV*.079).r;
          float soot=exp(-pow(abs(bulb.z+.23*sin(pw.y*2.4))*(1.81-smear),2.));
          soot*=smoothstep(3.7,6.,pw.y)*(1.-smoothstep(7.5,12.,pw.y));
          float veil=smoothstep(.32,.78,smear);
          outgoingLight*=1.-(.21*veil+soot*(.29+.47*veil))*step(abs(pw.x),11.32);
        `}
        #include <opaque_fragment>
      `)
    }
    return m
  }
  const naveStone=byFire(stone.clone()),naveTrim=byFire(trim.clone())
  // Water runs down the edges of the buttresses where the lead gutters
  // overflow. The stains follow the whole assembly, not individual blocks.
  function exposed(m){
    const prior=m.onBeforeCompile,oldKey=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>oldKey+'-great-hall-rain-v2'
    m.onBeforeCompile=function(shader,renderer){
      prior.call(this,shader,renderer)
      shader.uniforms.stormMap={value:ageing}
      shader.fragmentShader='uniform sampler2D stormMap;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 stormP=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition-vec3(22.,40.,17.);
        float stormSide=max(abs(stormP.x)-11.52,abs(stormP.z)-24.55);
        if(stormSide>0. || stormP.y>23.){
          float course=stormP.x+stormP.z;
          vec2 wallPlane=vec2(course,stormP.y);
          float facePatch=texture2D(stormMap,wallPlane*.00268).r;
          float seep=texture2D(stormMap,wallPlane*vec2(.0245,.0011)+vec2(facePatch*.002,0.)).r;
          float crust=texture2D(stormMap,wallPlane*.066).r;
          float pore=texture2D(stormMap,wallPlane*.29).r;
          float drops=texture2D(stormMap,wallPlane*vec2(.118,.0048)).r;
          float cascade=smoothstep(.476,.777,.26*facePatch+.55*seep+.19*drops);
          float algae=smoothstep(.55,.79,.51*facePatch+.27*crust+.22*pore);
          float ageBand=1.-smoothstep(.051,1.3,mod(4.55-stormP.y+facePatch*.137,4.5));
          float basalDamp=1.-smoothstep(.22,2.26,stormP.y-.86*facePatch);
          float capSoot=smoothstep(28.46,32.59,stormP.y+seep*.9);
          vec3 patinaColor=mix(vec3(1.),vec3(.52,.67,.39),algae);
          float eroded=(1.-.56*cascade)*(1.-.34*ageBand)*(1.-.42*basalDamp)*(1.-.72*capSoot);
          diffuseColor.rgb*=patinaColor*eroded*(.92+.17*pore);
        }
      `)
    }
    return m
  }
  exposed(naveStone)
  const pier=exposed(stone.clone()),cornice=exposed(trim.clone())
  const masonry=[stone,trim,roof,dark,naveStone,naveTrim,pier,cornice]
  const solid=(color,props={})=>new T.MeshStandardMaterial({color,...props})
  const timber=solid(0x56504b,{roughness:.72}), oak=solid(0x93897a,{roughness:.54}), gold=solid(0xdeb976,{metalness:.62,roughness:.29, emissive:0x201407})
  // Both the suspended haze and the solid furnishings use the same light
  // projection through the west lancets. Coordinates are in metres.
  const lancetProjection=`
    float travel=hallP.x+11.04;
    vec2 pane=hallP.zy+travel*vec2(-.48,.73);
    float bay=floor(pane.x/6.21)+4.;
    float across=pane.x-(bay-3.5)*6.21;
    float peak=14.84-1.96*abs(across)-.23*across*across;
    float aperture=(1.-smoothstep(1.50,1.91,abs(across)))
      *smoothstep(4.,4.56,pane.y)*(1.-smoothstep(peak-.34,peak+.12,pane.y));
    // Dense stonework shadows most of the lower glazing. Different bays
    // have an open sightline to different sections of the evening sky.
    vec3 transmission=1.-smoothstep(vec3(.08),vec3(.8),abs(vec3(bay)-vec3(1.,3.,5.)));
    float openness=dot(transmission,vec3(1.47,.18,.061))+.022;
    float h=pane.y+dot(transmission,vec3(-.16,.86,-1.44));
    float soft=travel*.011;
    float upper=1.-smoothstep(.15,1.33+soft,abs(h-11.78));
    float strip=1.-smoothstep(.08,.61+soft,abs(h-9.84));
    float lace=1.-smoothstep(.015,.25+soft,abs(h-8.88));
    float collar=1.-smoothstep(.04,.48+soft,abs(h-6.36));
    float lead=abs(fract(across/.93+.5)-.5);
    float pattern=.138+.67*upper+.34*strip+.37*lace+.22*collar;
    float hallBeam=aperture*openness*pattern*(.43+.57*smoothstep(.012,.16,lead));
  `
  ctx.hallLight=`
    // Depth-limited intersection with the nave, so every table, rafter and
    // mullion cuts the scattering integral at its actual position.
    vec3 eyeHall=eye-vec3(22.,40.,17.);
    if(abs(eyeHall.z)<86. && abs(eyeHall.x)<24. && abs(eyeHall.y)<34.){
      vec3 localMin=vec3(-11.04,.055,-24.03);
      vec3 localMax=vec3(11.04,14.86,24.03);
      vec3 invD=1./(dir+vec3(.0000001));
      vec3 cornerA=(localMin-eyeHall)*invD;
      vec3 cornerB=(localMax-eyeHall)*invD;
      vec3 low=min(cornerA,cornerB),high=max(cornerA,cornerB);
      float entry=max(0.,max(low.x,max(low.y,low.z)));
      float leave=min(range,min(high.x,min(high.y,high.z)));
      if(leave>entry){
        float ds=(leave-entry)/44.;
        float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
        vec3 hallP=eyeHall+dir*(entry+ds*(.16+.68*dither));
        float integrated=0.,embers=0.,air=0.;
        for(int k=0;k<44;k++){
          ${lancetProjection}
          float drift=texture2D(grain,(hallP.xy+hallP.z*vec2(.27,.37))*.00166+vec2(.00119*sin(phase*.2026834),0.)).r;
          integrated+=hallBeam*(.39+drift*1.16)*(1.-.67*smoothstep(4.,20.,travel));
          air+=.25+.67*drift;
          // Light caught in wisps rising above each bronze fire basket.
          if(abs(hallP.x)>6. && hallP.y<9.){
            float fireRow=clamp(floor(hallP.z/6.15+.5),-3.,3.);
            vec3 fireD=vec3(abs(hallP.x)-8.75,hallP.y-4.,hallP.z-fireRow*6.15);
            fireD.y*=fireD.y > 0. ? .56 : 1.25;
            float density=1./(.44+dot(fireD,fireD));
            embers+=density*density*drift*mix(${fireEnergy('hallP.x','fireRow')},.85,assembly);
          }
          hallP+=dir*ds;
        }
        float facing=max(0.,dot(dir,normalize(vec3(-1.,.73,-.48))));
        float lightVolume=integrated*ds*(.032+.035*facing*facing);
        scatter+=vec3(.42,.73,.86)*(min(.54,lightVolume)*(1.-.84*assembly)+air*ds*mix(.00068,.00046,assembly))
                +vec3(1.,.43,.105)*min(.22,embers*ds*mix(.041,.064,assembly));
      }
    }
  `
  // Use the same projection for the pattern of lead and silver light on the
  // tabletops and flagstones. Nearby candles illuminate a small pool each.
  function litInHall(m) {
    const previous=m.onBeforeCompile
    m.customProgramCacheKey=()=>m===gold?'hall-brass-v3':'hall-relief-v3'
    m.onBeforeCompile=function(shader,renderer){
      previous.call(this,shader,renderer)
      shader.uniforms.ageing={value:ageing}
      shader.uniforms.tableLights={value:tableLights}
      shader.uniforms.fireTime=fireTime
      shader.uniforms.assemblyMode=assemblyMode
      shader.fragmentShader='uniform sampler2D ageing,tableLights; uniform float fireTime,assemblyMode;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 hallP=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition-vec3(22.,40.,17.);
        if(abs(hallP.x)<11.05 && abs(hallP.z)<24.6 && hallP.y<25.){
          ${lancetProjection}
          vec3 nHall=transpose(mat3(viewMatrix))*normal;
          vec3 source=normalize(vec3(-1.,.73,-.48));
          float lambert=max(0.,dot(nHall,source));
          float width=abs(hallP.x);
          float bench=width<5.6?3.35:7.85;
          float lantern=0.;
          if(assemblyMode<.5 && hallP.y<3. && abs(width-bench)<2.22){
            int section=int(clamp(floor((hallP.z+10.06)/11.46+.5),0.,2.));
            int column=hallP.x<0.?(width<5.6?1:0):(width<5.6?2:3);
            for(int i=0;i<5;i++){
              vec4 lit=texelFetch(tableLights,ivec2(i,3*column+section),0);
              vec3 delta=lit.xyz-hallP;
              float d2=dot(delta,delta);
              lantern+=lit.w*max(.0,dot(nHall,delta))*inversesqrt(.002+d2)
                       *(1.-smoothstep(.78,3.72,d2))/(.14+d2);
            }
            lantern*=.96+.067*sin(7.9*fireTime+hallP.z*2.72+hallP.x);
          }
          float shade=mix(.21,1.,smoothstep(.63,1.06,abs(width-bench)));
          float ground=mix(shade,1.,max(assemblyMode,smoothstep(.14,.74,hallP.y)));
          vec3 key=hallBeam*lambert*vec3(1.13,1.97,2.28)*(1.-.75*assemblyMode);
          vec3 warm=vec3(1.,.385,.075)*lantern;
          float bounced=smoothstep(.0,1.,nHall.y)*(.35+.65*smoothstep(0.,4.,hallP.y));
          outgoingLight=outgoingLight*mix(.64,.87,smoothstep(.04,1.02,hallP.y))
             +diffuseColor.rgb*(key+warm+bounced*vec3(.031,.062,.093));
          outgoingLight*=ground;
          vec2 grainUV=hallP.xz+hallP.y*vec2(.26,.83);
          float rubbed=texture2D(ageing,grainUV*.017).r;
          float nick=texture2D(ageing,grainUV*vec2(.54,.073)).r;
          float patina=texture2D(ageing,grainUV*.0044).r;
          float scratch=smoothstep(.698,.873,.55*nick+.29*rubbed+.16*patina);
          outgoingLight*=1.04-.46*smoothstep(.48,.77,.21*nick+.42*rubbed+.37*patina);
          // Broken, grazing reflections across worn slabs and oak. The
          // window intersection is in hall space, so it follows the eye.
          if(hallP.y<.93 && nHall.y>.7){
            vec3 reflected=transpose(mat3(viewMatrix))*reflect(-normalize(vViewPosition),normal);
            float side=sign(reflected.x);
            float span=(11.02-side*hallP.x)/max(abs(reflected.x),.001);
            vec2 p=hallP.zy+span*reflected.zy;
            float bayIndex=floor(p.x/6.21);
            float centre=abs(p.x-(bayIndex+.5)*6.21);
            float peakHeight=14.84-1.96*centre-.23*centre*centre;
            float gleam=(1.-smoothstep(1.02,2.44,centre))*smoothstep(3.45,5.1,p.y)
                *(1.-smoothstep(peakHeight-.84,peakHeight+.45,p.y))*step(abs(p.x),24.);
            float mullion=abs(fract(p.x/.93+.5)-.5);
            vec3 reflectedLight=vec3(.046,.083,.096)*gleam*(.32+.68*smoothstep(.02,.19,mullion));
            float fireY=hallP.y+(8.75-side*hallP.x)*reflected.y/max(abs(reflected.x),.001);
            float fireZ=hallP.z+(8.75-side*hallP.x)*reflected.z/max(abs(reflected.x),.001);
            float fireRow=clamp(floor(fireZ/6.15+.5),-3.,3.);
            vec2 fireRay=vec2(fireZ-6.15*fireRow,.37*(fireY-4.));
            reflectedLight+=vec3(.24,.094,.019)*exp(-dot(fireRay,fireRay)*1.9)*${fireEnergy('side','fireRow')};
            outgoingLight+=reflectedLight*(1.-.86*assemblyMode)*(.12+.88*smoothstep(.23,.71,rubbed*.41+nick*.26+patina*.33))
                           *mix(.18,1.,smoothstep(.07,.69,abs(reflected.x)))*ground;
            if(assemblyMode>.5 && hallP.y<.08){
              vec2 aisle=hallP.xz;
              float crossPool=exp(-.24*pow(abs(aisle.y+1.65+.136*aisle.x),2.));
              float moonlight=exp(-.31*pow(abs(aisle.y+13.3+.195*aisle.x),2.));
              float plate=clamp((aisle.x+11.)*.039,.04,.89);
              float light=.15+(.95-plate)*(.67*crossPool+.49*moonlight);
              outgoingLight=.67*outgoingLight+vec3(.086,.105,.123)*light*(.59+.74*patina);
            }
          }
          if(hallP.y>.4 && hallP.y<.935){
            float lip=abs(abs(width-bench)-1.21);
            float scuffed=smoothstep(.138,.19,lip)*(1.-smoothstep(.208,.23,lip));
            outgoingLight+=vec3(.147,.12,.081)*(scratch*.7+scuffed*.42*rubbed);
          }
        }
        #include <opaque_fragment>
      `)
    }
    return m
  }
  // In the polished metal, approximate the long rows of windows reflected
  // between the foot of the chalice and its lip.
  gold.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray = transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition), normal), viewMatrix);
      vec2 uvHall = ray.zy/(abs(ray.x)+0.001);
      float along = abs(fract(uvHall.x * 1.94 + .5)-.5);
      float sideWindow = (1.-smoothstep(.23,.33,along))*smoothstep(.17,.32,uvHall.y)*(1.-smoothstep(1.,1.23,uvHall.y));
      float tableLight = pow(max(0., 1.-abs(ray.y-.24)), 16.);
      outgoingLight += vec3(1.,.77,.47)*(sideWindow*.39+.26*tableLight)*smoothstep(.0,.24,abs(ray.x));
      #include <opaque_fragment>
    `)
  }
  for(const m of [gold,timber,oak])litInHall(m)
  const lead=solid(0x292024)
  const cube=new T.BoxGeometry(), tube=new T.CylinderGeometry(1,1,1,10), spike=new T.ConeGeometry(1,1,8), plane=new T.PlaneGeometry()
  const batches=new Map(), dummy=new T.Object3D()
  function item(g,m,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,order='YXZ') {
    const key=g.uuid+m.uuid
    let b=batches.get(key)
    if(!b) {b={g,m,matrices:[]}; batches.set(key,b)}
    dummy.position.set(x,y,z)
    dummy.scale.set(sx,sy,sz)
    dummy.rotation.set(rx,ry,rz,order)
    dummy.updateMatrix()
    b.matrices.push(dummy.matrix.clone())
  }
  const box=(...args)=>item(cube,...args)
  const cyl=(m,x,y,z,r,h)=>item(tube,m,x,y,z,r,h,r)
  const beam=(m,x,y,X,Y,z,d,w=d)=>box(m,(x+X)/2,(y+Y)/2,z,d,Math.hypot(X-x,Y-y)+.045,w,0,0,Math.atan2(x-X,Y-y))
  const rail=(m,z,y,Z,Y,x,d,w=d)=>box(m,x,(y+Y)/2,(z+Z)/2,w,Math.hypot(Z-z,Y-y)+.04,d,Math.atan2(Z-z,Y-y))
  const block=(x,z,w,d)=>rect(x+22,z+17,w,d)
  function canvas(w,h,draw) {
    const c=document.createElement('canvas')
    c.width=w; c.height=h
    draw(c.getContext('2d'),w,h)
    const t=new T.CanvasTexture(c)
    t.colorSpace=T.SRGBColorSpace
    t.anisotropy=4
    return t
  }
  // A long section of quarter-sawn oak. Bend the annual rings around knots,
  // then break up the fibres with pores and a worn varnish layer.
  const grain=canvas(1024,512,(c,w,h)=>{
    const pix=c.createImageData(w,h),data=pix.data
    const rows=Float32Array.from({length:2048},()=>rnd()-.5)
    const {sin,exp}=Math
    for(let x=0;x<w;x++){
      const bend=3.2*sin(x*.008)+1.2*sin(x*.031)+.5*sin(x*.065)
      const k1=exp(-((x-184)**2)/9330), k2=exp(-((x-812)**2)/3910)
      for(let y=0;y<h;y++){
        const a=y-157,b=y-405
        const A=k1*exp(-a*a/764),B=k2*exp(-b*b/306)
        const t=y+bend*sin(y*.022)+4*sin(y*.073+x*.006)+.63*sin(y*.017-x*.022)+19*A+13*B
        const s=t*.81+sin(.29*t)+1.8*sin(t*.116)
        const value=201+19*sin(t*.28)+11*sin(s*.46)-46*Math.pow(.5+.5*sin(s),7)+46*rows[(t*1.4+512|0)&2047]+27*(rnd()-.5)-93*(A*A+B*B)
        const i=4*(y*w+x)
        data[i]=value;data[i+1]=value;data[i+2]=value-1;data[i+3]=255
      }
    }
    c.putImageData(pix,0,0)
    for(let i=0;i<4000;i++){
      c.fillStyle=rnd()<.75?'#26150130':'#fff7d551'
      c.fillRect(rnd()*w,rnd()*h,rnd()**3*18,.8)
    }
    const grainSeed=seed
    // Broken cup rings, knot checks and fine gouges cut across the fibres.
    for(let k=0;k<17;k++){
      c.save();c.translate(rnd()*w,rnd()*h)
      c.rotate((rnd()-.5)*.31)
      const r=16+rnd()*18
      if(k<6){
        c.strokeStyle='#42291d65';c.lineWidth=2+rnd()*2
        c.beginPath();c.ellipse(0,0,r,r*1.79,0,.7,5.3+rnd());c.stroke()
        c.strokeStyle='#f9dfb544';c.lineWidth=1
        c.beginPath();c.ellipse(1,1,r+3,r*1.79+3,0,.12,3.71);c.stroke()
      } else {
        c.fillStyle='#4c32238b';c.beginPath();c.ellipse(0,0,r*.47,r*.25,0,0,2*Math.PI);c.fill()
        for(let j=1;j<=5;j++){
          c.lineWidth=j===1?3:.74;c.strokeStyle='#38191372'
          c.beginPath();c.ellipse(0,0,r*(.5+j*.09),r*(.25+j*.058),0,0,6.28);c.stroke()
        }
        c.fillStyle='#2a211ade'
        c.beginPath();c.moveTo(-r*2.9,3);c.lineTo(0,-2);c.lineTo(r*2.7,-5)
        c.lineTo(r*.69,2);c.lineTo(0,2.6);c.fill()
      }
      c.restore()
    }
    for(let j=0;j<116;j++){
      const x=rnd()*w,y=rnd()*h
      c.lineWidth=.35+rnd()*.93
      c.strokeStyle=j%2?'#572e1988':'#fff1be92'
      c.beginPath();c.moveTo(x,y);c.lineTo(x+rnd()*49,y+rnd()*26-13);c.stroke()
    }
    seed=grainSeed
  })
  grain.wrapS=grain.wrapT=T.MirroredRepeatWrapping
  for(const m of [timber,oak]){
    m.map=grain;m.bumpMap=grain;m.bumpScale=.044;m.roughnessMap=grain
  }
  const flagstone=canvas(1024,1024,(c,w,h)=>{
    c.fillStyle='#251d19'; c.fillRect(0,0,w,h)
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      c.fillStyle='hsl(38 4% '+(32+rnd()*14)+'%)'
      c.beginPath()
      c.roundRect(i*128+1,j*128+1,126,126,3)
      c.fill()
      c.lineWidth=1.2;c.strokeStyle='#c2beb662';c.stroke()
    }
    for(let i=0;i<40000;i++){
      c.fillStyle=rnd()<.5?'#00000013':'#fff4e711'
      c.fillRect(rnd()*w,rnd()*h,rnd()*4,rnd()*4)
    }
    const originalSeed=seed, pixels=c.getImageData(0,0,w,h), data=pixels.data
    for(let k=0;k<10;k++){
      const n=1<<k, mask=n-1, a=Float32Array.from({length:n*n},()=>rnd()-.5)
      for(let y=0;y<h;y++){
        const q=y*n/h,r=Math.floor(q),t=q-r
        for(let x=0;x<w;x++){
          const p=x*n/w,l=Math.floor(p),u=p-l,L=l+1&mask,R=r+1&mask
          const noise=(1-t)*((1-u)*a[r*n+l]+u*a[r*n+L])+t*((1-u)*a[R*n+l]+u*a[R*n+L])
          const i=(y*w+x)*4, value=noise*(k<4?11:k<8?8:22)
          data[i]+=value;data[i+1]+=value;data[i+2]+=value
        }
      }
    }
    c.putImageData(pixels,0,0)
    seed=originalSeed
  })
  flagstone.wrapS=flagstone.wrapT=T.RepeatWrapping
  flagstone.repeat.set(4,8)
  item(plane,litInHall(solid(0xd6d6d7,{map:flagstone,bumpMap:flagstone,bumpScale:.087,roughness:.6})),0,.034,0,24,50,1,-Math.PI/2)
  const panel=new T.Shape()
  panel.moveTo(-.5,0);panel.lineTo(.5,0);panel.lineTo(.5,.60)
  panel.quadraticCurveTo(.50,.84,0,1);panel.quadraticCurveTo(-.50,.84,-.5,.60)
  panel.closePath()
  const lancet=new T.ShapeGeometry(panel,10)
  for(let i=0;i<lancet.attributes.uv.count;i++)lancet.attributes.uv.setX(i,lancet.attributes.uv.getX(i)+.5)
  const glassMap=canvas(768,2048,(c,w,h)=>{
    c.scale(2,2);w*=.5;h*=.5
    c.fillStyle='#302129';c.fillRect(0,0,w,h)
    for(let j=0;j<28;j++)for(let i=0;i<13;i++){
      const x=i*32+(j%2)*16, y=j*40
      c.fillStyle=['#835148','#b68655','#91abbd','#ddd5a4','#8d7860','#d3c29d','#eaba81'][Math.floor(rnd()*7)]
      c.beginPath();c.moveTo(x,y-38);c.lineTo(x+15,y);c.lineTo(x,y+38);c.lineTo(x-15,y);c.fill()
    }
    for(let i=0;i<4;i++){
      let x=48+i*96
      c.strokeStyle='#261922'; c.lineWidth=10
      c.beginPath();c.moveTo(x-46,h);c.lineTo(x-46,440);c.quadraticCurveTo(x-46,360,x,303);c.quadraticCurveTo(x+46,360,x+46,440);c.lineTo(x+46,h);c.stroke()
      for(let j=0;j<3;j++){
        let y=500+j*205
        c.fillStyle=['#813227','#194961','#955428','#175049'][i]
        c.beginPath();c.ellipse(x,y,33,66,0,0,Math.PI*2);c.fill();c.stroke()
        c.save();c.translate(x,y);c.scale(1,1.97)
        c.lineWidth=1.35;c.strokeStyle='#ebc17f'
        for(let n=0;n<8;n++){
          c.rotate(Math.PI*.25)
          c.beginPath();c.ellipse(0,-15,5.7,12,0,0,Math.PI*2);c.stroke()
        }
        c.beginPath();c.arc(0,0,29,0,Math.PI*2);c.stroke()
        c.fillStyle='#ebc17f';c.beginPath();c.arc(0,0,7,0,Math.PI*2);c.fill();c.restore()
      }
    }
    for(const [x,y,r] of [[192,158,86],[90,272,54],[294,272,54]]){
      for(let i=0;i<10;i++){
        c.save();c.translate(x,y);c.rotate(i*Math.PI/5)
        c.lineWidth=6;c.fillStyle=i%2?'#9c3826':'#2f6578'
        c.beginPath();c.ellipse(r*.54,0,r*.47,r*.175,0,0,Math.PI*2);c.fill();c.stroke();c.restore()
      }
      c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.lineWidth=9;c.stroke()
    }
    c.fillStyle='#312326'
    for(let i=1;i<6;i++)c.fillRect(0,367+i*104,w,6)
    const patina=c.createRadialGradient(192,507,31,192,507,560)
    patina.addColorStop(0,'#7aa8ff0f');patina.addColorStop(.64,'#2b151629');patina.addColorStop(1,'#231623aa')
    c.fillStyle=patina;c.fillRect(0,0,w,h)
    for(let i=0;i<30000;i++){
      c.fillStyle=i%2?'#21181033':'#fff6e82e'
      c.fillRect(rnd()*w,rnd()*h,rnd()*2,rnd()*4)
    }
  })
  const stained=new T.MeshBasicMaterial({map:glassMap,color:new T.Color(1.66,1.54,1.55),side:T.DoubleSide})
  const silverGlass=stained.clone(),northGlass=stained.clone(),darkGlass=stained.clone()
  silverGlass.color.setRGB(.91,1.41,2.28)
  northGlass.color.setRGB(.49,.56,.74)
  darkGlass.color.setRGB(.22,.30,.46)
  for(const pane of [silverGlass,northGlass,darkGlass])liveGlass(pane,'hall',{stained:true})
  function windowAt(x,y,z,w,h,side,sign) {
    const ry=side?Math.PI/2:0
    const at=(m,dx,dy,a,b,d)=>box(m,x+(side?0:dx),y+dy,z+(side?dx:0),a,b,d,0,ry)
    item(lancet,lead,x,y-.23,z,w+.44,h+.62,1,0,ry)
    let panelGlass=stained
    if(side && sign*x<0) {
      const bay=Math.round(z/6.21+3.5)
      panelGlass=x<0&&bay===1?silverGlass:x<0&&bay===3?northGlass:darkGlass
    } else if(!side && sign*z<0)panelGlass=northGlass
    item(lancet,panelGlass,x+(side?.054*sign:0),y,z+(side?0:.054*sign),w,h,1,0,ry)
    at(trim,0,-.16,w+.9,.23,.61)
    for(const s of [-1,1]){
      at(trim,s*(w/2+.13),.30*h,.19,.60*h,.31)
      let a=w/2+.13,b=.60*h
      for(let k=1;k<=9;k++){
        const t=k/9,u=(w/2+.13)*(1-t*t),v=.6*h+(.48*t-.08*t*t)*h+.22*t
        if(side)rail(trim,z+s*a,y+b,z+s*u,y+v,x,.20,.31)
        else beam(trim,x+s*a,y+b,x+s*u,y+v,z,.2,.31)
        a=u;b=v
      }
    }
    for(let i=-1;i<=1;i++)at(trim,w*i/4,.326*h,.102,.652*h,.23)
    at(trim,0,.65*h,w,.13,.26)
  }
  const pitch=Math.atan(13/12)
  const gable=new T.Shape()
  gable.moveTo(-12,0);gable.lineTo(12,0);gable.lineTo(0,13);gable.closePath()
  const pediment=new T.ExtrudeGeometry(gable,{depth:.82,bevelEnabled:false})
  for(let s of [-1,1]){
    box(naveStone,s*11.55,8.5,0,.9,17,50)
    block(s*11.55,0,.96,50)
    box(cornice,s*11.95,16.77,0,.94,.63,50.7)
    box(cornice,s*11.95,1.08,0,.85,2.16,50)
    for(let i=0;i<8;i++){
      let z=(i-3.5)*6.21
      for(const f of [-1,1])windowAt(s*(11.55+.517*f),4,z,3.72,10.84,true,f*s)
    }
    for(let i=0;i<=8;i++){
      let z=(i-4)*6.15
      box(pier,s*12.39,7.32,z,1.06,14.64,1.02)
      box(cornice,s*12.46,2.25,z,1.34,4.5,1.35)
      for(let y of [4.55,9,14.53])box(cornice,s*12.44,y,z,1.36,.28,1.32)
      box(cornice,s*12.44,15.63,z,.68,2.2,.72)
      item(spike,roof,s*12.44,18.76,z,.68,4.3,.68)
      cyl(gold,s*12.44,20.96,z,.065,.9)
      box(naveTrim,s*10.92,8.1,z,.58,16.2,.84)
      for(let y of [1,9.2,12.15])box(trim,s*10.92,y,z,.88,.42,1.23)
    }
    item(pediment,pier,0,17,s===1?24.18:-25,1,1,1)
    box(roof,s*6.11,23.60,0,18.42,.36,51.25,0,0,-s*pitch)
    for(let j=-1;j<=1;j+=2)beam(trim,0,30.44,s*12.5,16.87,25.32*j,.45,.68)
    box(pier,s*7.61,8.5,24.55,8.78,17,.9)
    block(s*7.61,24.55,8.78,.96)
    for(let f of [-1,1]){
      windowAt(s*7.22,4,24.55+f*.512,4.2,11,false,f)
      windowAt(s*7.28,4,-24.55+f*.512,3.57,11,false,f)
    }
    box(timber,3.13*s,4,22.87,.41,8,3.2)
    block(3.13*s,22.87,.41,3.2)
    for(let y of [.6,2,6,7.4])box(gold,3.13*s,y,22.87,.49,.13,3.2)
  }
  box(pier,0,8.5,-24.55,24,17,.9)
  block(0,-24.55,24,.92)
  box(pier,0,12.5,24.55,6.45,9,.90)
  for(let f of [-1,1]){
    windowAt(0,3.5,-24.55+.512*f,8.8,19,false,f)
    windowAt(0,10.1,24.55+.512*f,5.84,12.5,false,f)
    for(let s of [-1,1]){
      box(trim,s*3.34,4,24.55+.5*f,.51,8,.71)
      beam(trim,s*3.34,8,0,9.77,24.55+.5*f,.55,.7)
    }
  }
  box(trim,0,30.2,0,.5,.48,51.7)
  for(let i=-16;i<=16;i++)item(spike,lead,0,30.93,1.56*i,.22,1.14,.22)

  // Engaged buttress towers, crocketed gables, iron-strapped doors.
  for (const s of [-1,1]) {
    for (const z of [-24.84,24.84]) {
      for(const edge of [false,true]) {
        const x=s*(edge?11.49:4.39),h=edge?20:24,r=edge?1.22:.82
        cyl(pier,x,h*.5,z,r,h)
        block(x,z,r*2,r*2)
        for(const y of [.46,.78,3.35,8.76,15.54,h-2.64,h-.44,h])cyl(cornice,x,y,z,r*1.21,.285)
        for(let j=0;j<8;j++){
          const a=j*Math.PI/4
          box(dark,x+r*Math.sin(a),h-1.55,z+r*Math.cos(a),r*.28,1.42,.18,0,a)
        }
        item(spike,roof,x,h+3.15,z,r*1.35,6.4,r*1.35)
        cyl(gold,x,h+6.61,z,.06,1.91)
        cyl(gold,x,h+7.36,z,.14,.22)
      }
      for(let j=1;j<15;j++){
        const d=j*.75
        item(spike,trim,s*d,31.03-1.083*d,z*1.018,.24,.96,.24)
      }
    }
    for(let i=0;i<8;i++) {
      box(oak,3.13*s,4,21.55+.38*i,.436,7.84,.326)
      for(const y of [.62,2,6,7.4])cyl(gold,2.87*s,y,21.55+.38*i,.053,.089)
    }
    for(const i of [0,1,2]){
      const x=s*(3.23+i*.197)
      cyl(trim,x,3.7,25.31,.141,7.4)
      cyl(trim,x,7.4,25.31,.211,.26)
      for(let j=0;j<9;j++){
        const px=t=>x*Math.cos(t/9*Math.PI*.5)
        const py=t=>7.4+(2.26+i*.24)*Math.sin(t/9*Math.PI*.5)
        beam(trim,px(j),py(j),px(j+1),py(j+1),25.31,.18,.25)
      }
    }
  }
  // Octagonal roof lantern and pinnacles above the dais.
  cyl(stone,0,31.54,-13.2,2.5,4.06)
  for(let j=0;j<10;j++){
    const a=(j+.5)*Math.PI/5
    const u=Math.sin(a),v=Math.cos(a)
    item(lancet,stained,u*2.407,30.61,-13.2+v*2.407,.94,2.28,1,0,a)
    cyl(trim,Math.sin(a+.314)*2.5,31.7,-13.2+Math.cos(a+.314)*2.5,.159,3.96)
  }
  for(const y of [30.4,33.29,33.72])cyl(trim,0,y,-13.2,2.86,.24)
  item(spike,roof,0,38.19,-13.2,3.26,9.15,3.26)
  cyl(gold,0,42.53,-13.2,.106,3.34)
  // The ridge line has coupled gabled vents, cut into the steep tiles.
  for(const s of [-1,1])for(let i=-3;i<=3;i++){
    const z=i*6.29,x=s*8.41
    box(timber,s*9.39,21.36,z,.16,2.83,1.73)
    item(pediment,timber,s*9.4,22.69,z,.084,.083,.088,0,s*Math.PI/2)
    item(lancet,trim,s*9.48,20.64,z,1.34,2.02,1,0,Math.PI/2)
    item(lancet,i%2?dark:stained,s*9.53,20.78,z,1.04,1.7,1,0,Math.PI/2)
    box(trim,s*9.55,21.61,z,.13,1.69,.084)
    box(trim,s*9.51,20.52,z,.36,.23,1.71)
    for(let f of [-1,1]){
      item(pediment,timber,s*8.38,21.67,z+f*.81,.12,.094,.084,0,0,s*-.815)
      rail(trim,z,23.86,z+f*1.14,22.59,s*9.67,.17,.21)
      box(roof,s*8.19,23.19,z+f*.56,3.07,.19,1.66,f*.83)
    }
    item(spike,gold,s*9.63,24.12,z,.105,.82,.105)
  }
  const roofDetail=new T.Group()
  hall.add(roofDetail)
  // Lapped edges follow the shared 20 by 25 staggered slate atlas.
  {
    const state=seed,c=Math.cos(pitch),s=Math.sin(pitch),tile=1/.191/20,step=1/.191/25
    const X=(v,h=0)=>6.11+(9.21-v)*c+(.18+h)*s
    const Y=(v,h=0)=>23.60-(9.21-v)*s+(.18+h)*c
    const slate=roof.clone()
    slate.vertexColors=true;slate.color.setHex(0x586f85);slate.roughness=.79
    const flashing=exposed(solid(0x6f7b7b,{roughness:.54,metalness:.32}))
    const seam=exposed(solid(0x475352,{roughness:.69,metalness:.22}))
    const moss=solid(0x788043),clump=new T.DodecahedronGeometry(1,0)
    for(const f of [-1,1]){
      const count=88*198*6
      const xyz=new Float32Array(count*3),color=new Float32Array(count*3),uv=new Float32Array(count*2),idx=new Uint32Array(count*2)
      let j=0,k=0
      function point(u,v,h,a){
        const l=3*j
        xyz[l]=f*X(v,h);xyz[l+1]=Y(v,h);xyz[l+2]=u
        uv[j*2]=u;uv[j*2+1]=v
        color[l]=color[l+1]=color[l+2]=a
        j++
      }
      function tri(a,b,d){
        idx[k++]=a;idx[k++]=f===1?d:b;idx[k++]=f===1?b:d
      }
      for(let row=0;row<88;row++){
        const v=row*step
        for(let col=-99;col<99;col++){
          const z=(col+(row%25%2)*.5)*tile
          const l=Math.max(z+.001,-25.605),r=Math.min(z+tile-.001,25.605)
          if(r-l<.02)continue
          const lift=.022+rnd()*.01+(rnd()<.047?rnd()*.047:0)
          const warp=(rnd()-.5)*.012,left=v+warp+(rnd()<.08?rnd()*.064:0)
          const soot=Math.max(0,1-Math.abs(Math.abs(z)-15.725)/2.19)*Math.min(1,v/11)
          const run=Math.max(0,Math.sin(z*4.39)+.42*Math.sin(1.74*z)-.52)
          const tone=(.624+rnd()*.547)*(1-.72*soot)*(1-.51*run)
          const a=j
          point(l,left,lift+warp,tone);point(r,v-warp,lift-warp,tone)
          point(r,v+step+.005,.003,tone*.87);point(l,v+step+.005,.003,tone*.87)
          point(l,left,-.002,.16);point(r,v-warp,-.002,.16)
          tri(a,a+1,a+2);tri(a,a+2,a+3);tri(a+4,a+5,a+1);tri(a+4,a+1,a)
        }
      }
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.BufferAttribute(xyz.subarray(0,j*3),3))
      geo.setAttribute('uv',new T.BufferAttribute(uv.subarray(0,j*2),2))
      geo.setAttribute('color',new T.BufferAttribute(color.subarray(0,j*3),3))
      geo.setIndex(new T.BufferAttribute(idx.subarray(0,k),1));geo.computeVertexNormals()
      const skin=new T.Mesh(geo,slate)
      skin.receiveShadow=true;roofDetail.add(skin)
      function patch(m,v,z,w,d,h=.065,b=.034){
        box(m,f*X(v,h),Y(v,h),z,w,b,d,0,0,-f*pitch)
      }
      for(let i=-15;i<=15;i++){
        patch(rnd()<.36?flashing:seam,18.153,i*1.655,.49,1.65)
        patch(flashing,18.15,i*1.655+.818,.492,.054,.108,.071)
      }
      for(let i=-3;i<=3;i++){
        const z=i*6.29
        patch(seam,4.395,z,.484,2.17)
        for(const t of [-1,1]){
          patch(seam,6.36,z+t*.965,4.157,.289)
          patch(flashing,6.36,z+t*1.083,4.151,.037,.102,.041)
        }
      }
      for(let i=0;i<9;i++){
        const z=(rnd()-.5)*47,v=2+rnd()*15
        if(v>4&&v<9)continue
        const w=step*(3+Math.floor(rnd()*4)),d=tile*(1+Math.floor(rnd()*3))
        patch(rnd()<.5?seam:flashing,v,z,w,d)
        for(let t of [-1,1])patch(flashing,v,z+t*d*.474,w,.027,.096,.042)
      }
      for(let z of [-15.725,15.725]){
        const u=4.21,v=(X(0)-u)/c,x=f*u,top=31.46+.39*f+.51*Math.sign(z)
        patch(seam,v,z,2.781,2.947,.079,.12)
        patch(flashing,v-1.27,z,.215,2.959,.136,.091)
        for(let i=-2;i<=2;i++){
          const off=.283*i,y=Y(v,0)-off*13/12-.17
          box(pier,x+f*off,(y+top)*.5,z,.283,top-y,2.242)
        }
        for(let h of [27.106,top-1.226,top-.427,top-.03])box(cornice,x,h,z,1.714,.244,2.536)
        for(let i=-1;i<=1;i++){
          const p=z+i*.644
          cyl(pier,x,top+.419,p,.226,.739)
          cyl(cornice,x,top+.784,p,.274,.173)
          cyl(lead,x,top+.873,p,.214,.022)
        }
      }
      box(seam,f*12.538,16.914,0,.226,.171,50.71)
      box(flashing,f*12.654,17.014,0,.047,.123,50.75)
      for(let i=-4;i<=4;i++){
        const z=6.15*i
        if(i%2){
          const x=f*12.219
          cyl(seam,x,8.527,z+.831,.089,16.804)
          beam(seam,x,16.732,f*12.529,16.931,z+.831,.179)
          for(let h=.42;h<16.58;h+=2.47)cyl(flashing,x,h,z+.831,.118,.103)
        }
        for(let h of [4.706,9.162,14.68]){
          if(rnd()<.37)continue
          const side=rnd()<.5?1:-1
          for(let a=0;a<9;a++)item(clump,moss,f*(12.814+rnd()*.246),h+.026*rnd(),z+side*(.2+rnd()*.39),.043+rnd()*.11,.021+rnd()*.056,.04+rnd()*.107,0,rnd()*6.28)
        }
      }
    }
    seed=state
  }
  const inside=new T.Group(),banquet=new T.Group(),assembly=new T.Group()
  banquet.name='Great Hall · dinner service'
  assembly.name='Great Hall · night assembly'
  assembly.visible=false
  inside.add(banquet,assembly)
  hall.add(inside)
  let outsideComplete=false
  function flush(parent=inside){
    for(const {g,m,matrices} of batches.values()){
      let mesh
      const wood=m===oak||m===timber
      if(((masonry.includes(m)||wood)&&g===cube)||(masonry.includes(m)&&(g===tube||g===spike))){
        // Bake stone blocks so the courses keep the same scale at every size.
        const geo=new T.BufferGeometry()
        const pos=[],norm=[],uv=[],indices=[]
        const raw=g.attributes,p=new T.Vector3(),n=new T.Vector3(),size=new T.Vector3()
        for(const matrix of matrices){
          const count=pos.length/3
          size.setFromMatrixScale(matrix)
          for(let i=0;i<raw.position.count;i++){
            p.fromBufferAttribute(raw.position,i).applyMatrix4(matrix)
            n.fromBufferAttribute(raw.normal,i)
            const u=raw.uv.getX(i),v=raw.uv.getY(i)
            if(g===tube||g===spike) {
              if(n.y)uv.push(u*size.x*2,v*size.z*2)
              else uv.push(u*2*Math.PI*size.x,v*size.y)
              if(g===spike&&Math.abs(n.y)<.999){
                uv[uv.length-2]=u*2*Math.PI*size.x*.74
                uv[uv.length-1]=v*Math.hypot(size.x,size.y)
              }
            }
            else if(wood) {
              const width=n.x?size.z:size.x, height=n.y?size.z:size.y
              const bias=matrix.elements[12]*.31+matrix.elements[13]*.49+matrix.elements[14]*.21
              if(width>height)uv.push(u*width*.33+bias,v*height*1.21+bias)
              else uv.push(v*height*.33+bias,u*width*1.21+bias)
            }
            else if(m===roof&&n.y){
              if(size.z>30)uv.push(p.z,(p.y-16.955)/Math.sin(pitch))
              else uv.push(p.x,(p.y-22.48)/Math.sin(.83))
            }
            else uv.push(u*(n.x?size.z:size.x),v*(n.y?size.z:size.y))
            // Correct inverse transpose for the highly stretched conical spires.
            n.divide(size).divide(size).transformDirection(matrix)
            pos.push(p.x,p.y,p.z);norm.push(n.x,n.y,n.z)
          }
          for(const k of g.index.array)indices.push(count+k)
        }
        geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
        geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
        geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
        geo.setIndex(indices)
        mesh=new T.Mesh(geo,m)
      } else {
        mesh=new T.InstancedMesh(g,m,matrices.length)
        matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix))
      }
      mesh.castShadow=!outsideComplete&&!m.isMeshBasicMaterial
      mesh.receiveShadow=true
      if(outsideComplete)parent.add(mesh)
      else hall.add(mesh)
    }
    batches.clear()
  }
  flush()
  outsideComplete=true

  const skyMap=canvas(1024,2048,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,0)
    g.addColorStop(0,'#152232');g.addColorStop(.34,'#243851');g.addColorStop(.75,'#10182f');g.addColorStop(1,'#0d1529')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    c.globalCompositeOperation='lighter'
    for(let i=0;i<450;i++){
      const x=rnd()*w,y=rnd()*h,r=22+rnd()*167
      const f=c.createRadialGradient(x,y,0,x,y,r)
      f.addColorStop(0,i%2?'#45698820':'#94467818');f.addColorStop(1,'#10101900')
      c.fillStyle=f;c.fillRect(x-r,y-r,r*2,r*2)
    }
    for(let i=0;i<2600;i++){
      const x=rnd()*w,y=rnd()*h,r=.22+Math.pow(rnd(),8)*1.52
      c.fillStyle=i%2?'#ffdb98':'#c7e7ff'
      c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()
      if(r>1.5) {
        c.fillStyle='#f4ebc863'; c.fillRect(x-.43,y-7,.86,14);c.fillRect(x-5,y-.43,10,.86)
      }
    }
  })
  const sky=new T.MeshBasicMaterial({map:skyMap,side:T.DoubleSide})
  for(let s of [-1,1]){
    // Tilt the lining about the long axis of the hall.
    item(plane,sky,5.90*s,23.07,0,17.45,49,1,Math.PI/2,0,-s*pitch,'ZXY')
    for(let j=1;j<=5;j++)box(timber,s*1.9*j,29.29-j*2.058,0,.28,.33,49,0,0,-s*pitch)
    for(const y of [1.95,2.21,3.26,3.53,15.8,16.18])box(timber,11.01*s,y,0,.37,.21,49)
    box(timber,s*11.02,1.71,0,.25,3.42,48.3)
    for(let i=-34;i<=34;i++)box(oak,s*10.87,1.71,i*.7,.1,3.42,.06)
  }
  for(let k=-4;k<=4;k++){
    const z=k*6.012
    box(timber,0,21.61,z,14.8,.46,.48)
    box(oak,0,21.42,z,14.86,.09,.55)
    box(timber,0,25.02,z,.49,8.42,.51)
    item(spike,gold,0,20.51,z,.20,.83,.20,Math.PI)
    for(let s of [-1,1]){
      beam(timber,s*11.54,16.52,0,29.29,z,.64,.64)
      box(timber,s*10.63,13.27,z,.46,8.14,.49)
      box(timber,s*8.75,16.17,z,4.74,.52,.57)
      box(oak,s*8.75,15.87,z,4.79,.11,.63)
      box(timber,s*6.68,18.76,z,.49,7.6,.49)
      beam(timber,s*6.71,16.52,s*3.5,21.52,z,.32,.4)
      beam(timber,s*6.68,16.11,s*10.6,12.14,z,.29,.4)
      beam(timber,s*6.34,21.67,0,27.26,z,.36,.47)
      for(let j=1;j<=7;j++){
        box(timber,s*j*.815,25.15-j*.44,z,.124,7.02-j*.88,.24)
        box(timber,s*(6.68+j*.47),18.83-j*.25,z,.15,5.13-j*.5,.24)
      }
      // Sweep the curved braces of the paired hammerbeams.
      for(let layer=0;layer<2;layer++){
        const p=layer?6.7:10.59,q=layer?16:10.2
        for(let i=0;i<10;i++){
          const x=t=>s*(p-(layer?5.85:3.94)*(1-Math.cos(t*Math.PI/20)))
          const y=t=>q+5.60*Math.sin(t*Math.PI/20)
          beam(timber,x(i),y(i),x(i+1),y(i+1),z,.38,.51)
          beam(oak,x(i),y(i)-.18,x(i+1),y(i+1)-.18,z,.056,.52)
        }
      }
      for(let y of [15.18,15.53,16.52,21.31])box(gold,s*6.68,y,z,.61,.102,.6)
      item(spike,timber,6.68*s,14.73,z,.43,1.06,.43,Math.PI)
    }
  }
  flush()
  const shadows=canvas(64,64,(c,w,h)=>{
    const g=c.createRadialGradient(32,32,0,32,32,32)
    g.addColorStop(0,'#000000');g.addColorStop(.66,'#000000b8');g.addColorStop(1,'#00000000')
    c.fillStyle=g;c.fillRect(0,0,w,h)
  })
  const shade=new T.MeshBasicMaterial({map:shadows,transparent:true,opacity:.67,depthWrite:false})
  const linen=litInHall(solid(0xc1bcac,{roughness:.38}))
  const fruitSkin=canvas(128,128,(c,w,h)=>{
    const blush=c.createLinearGradient(0,0,0,h)
    blush.addColorStop(0,'#ffea98');blush.addColorStop(.29,'#fff9db');blush.addColorStop(.86,'#ba7651');blush.addColorStop(1,'#682f13')
    c.fillStyle=blush;c.fillRect(0,0,w,h)
    for(let i=0;i<300;i++){
      c.fillStyle=rnd()<.5?'#ffe5ba55':'#7e2d1148'
      c.fillRect(rnd()*w,rnd()*h,.8,.8+rnd()*1.2)
    }
  })
  const food=[0xb9281d,0x94ad3f,0xe2912e].map(color=>solid(color,{roughness:.29,map:fruitSkin}))
  const lathe=(n,profile)=>new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),n)
  const fruit=lathe(9,[[0,-.68],[.43,-.78],[.77,-.57],[.99,.04],[.92,.54],[.65,.86],[.36,.86],[0,.57]])
  const stem=new T.CylinderGeometry(.004,.006,.061,4,1,true)
  const goblet=lathe(11,[[0,0],[.066,.001],[.064,.012],[.014,.031],[.012,.103],[.036,.118],[.061,.152],[.072,.222],[.064,.222],[.052,.157],[0,.133]])
  const plate=lathe(14,[[.02,.001],[.144,.001],[.2,.036],[.201,.043],[.18,.04],[.14,.011],[0,.011]])
  // Turn a well into each candle top. Vary the burn along the lip and
  // give the ivory wax a thin, amber, translucent edge around the wick.
  const wax=lathe(9,[[0,0],[.94,0],[1,.035],[.954,.83],[.98,.983],[.84,1],[0,.959]])
  const waxPosition=wax.attributes.position,softness=[]
  for(let i=0;i<waxPosition.count;i++){
    const x=waxPosition.getX(i),z=waxPosition.getZ(i),y=waxPosition.getY(i)
    const warp=(.023*Math.sin(5*x+3*z)+.012*Math.cos(4*z-2*x))*Math.pow(y,8)
    waxPosition.setY(i,y+warp)
    softness.push(Math.pow(y,13))
  }
  wax.setAttribute('melt',new T.Float32BufferAttribute(softness,1))
  wax.computeVertexNormals()
  const drip=lathe(4,[[.11,0],[1,.093],[.61,.7],[1,1]])
  const warmLip=drip.attributes.position
  drip.setAttribute('melt',new T.Float32BufferAttribute(Array.from({length:warmLip.count},
    (_,i)=>.67*Math.pow(warmLip.getY(i),4)),1))
  const ivory=solid(0xfde8c4,{emissive:0x6a4d34,roughness:.53})
  ivory.onBeforeCompile=s=>{
    s.vertexShader='attribute float melt; varying float heated;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      heated=melt;
    `)
    s.fragmentShader='varying float heated;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=vec3(1.7,.65,.139)*heated;
      #include <opaque_fragment>
    `)
  }
  const flame=new T.MeshBasicMaterial({color:new T.Color(10.,3.9,.76),vertexColors:true})
  const tip=lathe(7,[[0,0],[.8,.045],[1,.27],[.63,.64],[.02,1]])
  const flameColor=[]
  for(let i=0;i<tip.attributes.position.count;i++){
    const y=tip.attributes.position.getY(i)
    const heat=.15+Math.min(1,y*4.5)
    flameColor.push(heat,heat*(1.34-.77*y),.66+.33*Math.cos(4*y))
  }
  tip.setAttribute('color',new T.Float32BufferAttribute(flameColor,3))
  const flares=[],wicks=[]
  let mealSeed=28452
  function serve(){mealSeed=(Math.imul(mealSeed,1664525)+1013904223)>>>0;return mealSeed/4294967296}
  function candle(x,y,z,h,r){
    const a=serve()*6.283
    item(wax,ivory,x,y,z,r,h,r,0,a)
    for(let i=0;i<(y>5?1:3);i++){
      const phase=a+i*2.13,drop=.072+serve()*.392,d=r*(.11+serve()*.13)
      item(drip,ivory,x+Math.sin(phase)*r*.975,y+h*(.993-drop),z+Math.cos(phase)*r*.975,d,h*drop,d,0,a)
    }
    const length=r*(2.5+rnd()*.74)
    wicks.push(length)
    flares.push([x,y+h+length*.31,z,serve()])
  }
  const rolls=lathe(12,[[0,0],[.064,0],[.078,.013],[.083,.036],[.075,.064],[.047,.079],[0,.084]])
  const crust=litInHall(solid(0xc08e48,{roughness:.87,map:fruitSkin,bumpMap:fruitSkin,bumpScale:.016}))
  const pewter=litInHall(solid(0x8b8575,{metalness:.46,roughness:.42}))
  const pitcher=lathe(17,[[0,0],[.091,.001],[.103,.015],[.086,.027],[.104,.057],[.116,.126],[.106,.189],
    [.064,.239],[.047,.313],[.059,.336],[.071,.343],[.072,.357],[.061,.358],[.042,.312],[.044,.275],[0,.23]])
  const ear=new T.TorusGeometry(1,.123,5,13)
  const cordial=solid(0x441712,{roughness:.13})
  function feast(x,z){
    for(let s of [-1,1]){
      const a=x+(.427+rnd()*.136)*s
      z+=rnd()*.197-.0985
      const gobX=x+(.307+rnd()*.159)*s,gobZ=z+(.337+serve()*.126)*s
      if(serve()<.139)continue
      item(plate,gold,a,.916,z,1,1,1)
      cyl(linen,a,.931,z,.14,.01)
      item(plane,shade,a,.921,z,.49,.47,1,-Math.PI/2)
      if(serve()<.42){
        const px=a+(serve()-.5)*.08,pz=z+(serve()-.5)*.082
        item(plane,shade,px,.937,pz,.25,.195,1,-Math.PI/2)
        item(rolls,crust,px,.937,pz,1.25,.81+serve()*.27,.79,0,serve()*3.14)
      }
      if(serve()>.09){
        item(goblet,gold,gobX,.916,gobZ,1,1,1)
        item(plane,shade,gobX,.922,gobZ,.162,.173,1,-Math.PI/2)
        if(serve()>.36)cyl(cordial,gobX,1.101+serve()*.02,gobZ,.061,.003)
      }
      box(gold,a,.93,z+s*.254,.307,.012,.025,0,.39*(rnd()-.5))
      if(serve()<.87){
        box(gold,a+.075*s,.927,z-s*.25,.185,.013,.019)
        box(gold,a-.057*s,.929,z-s*.25,.082,.014,.048)
      }
    }
  }
  const cloths=[0x1d6555,0x932531,0x223f7d,0xd48619].map(c=>litInHall(solid(c,{roughness:.94})))
  // Long pieces were sawn from different parts of the tree. Each one has
  // its own taper, twist and cambers. Cut away the arris at bruised edges,
  // exposing a bright chipped face against the weathered heartwood.
  const oakDeck=litInHall(solid(0xa7977e,{
    map:grain,bumpMap:grain,bumpScale:.061,roughnessMap:grain,roughness:.59,vertexColors:true
  }))
  const seatMesh={p:[],uv:[],rgb:[],idx:[]}
  let joinerySeed=72531
  const saw=()=>((joinerySeed=Math.imul(joinerySeed,1664525)+1013904223>>>0)/4294967296)
  function plank(x,y,z,w,h,l,isSeat=false){
    const {p,uv,rgb,idx}=seatMesh
    const phase=saw()*6.28,tone=.691+.311*saw(),sap=saw()*.25
    const taper=(saw()-.5)*(isSeat?.029:.006),curl=(saw()-.5)*.014
    const defects=[]
    const stations=[-l*.5,-l*.5+.024,l*.5-.024,l*.5]
    const N=isSeat?39:21
    for(let j=1;j<N;j++)stations.push((j/N-.5)*l)
    for(let j=0;j<(isSeat?9:4);j++){
      const along=(saw()-.5)*(l-.285),span=.023+saw()*.091
      const side=saw()<.5?-1:1
      defects.push({along,span,side,depth:.008+saw()*.038})
      stations.push(along-span,along-span*.08,along+span*.223,along+span)
    }
    stations.sort((a,b)=>a-b)
    let old=0
    const offset=p.length/3
    for(let j=0;j<stations.length;j++){
      const v=stations[j],ratio=v/l,theta=phase+v*.82
      const end=j===0||j===stations.length-1
      const lead=end?.008+saw()*.017:0
      const warp=isSeat?.008*Math.sin(theta)+.003*Math.sin(v*2.39):.0014*Math.sin(theta)
      const sag=isSeat?.004*Math.cos(v*2.64+phase)-.004:.0007*Math.cos(theta)
      const radius=w*.5+taper*ratio-.48*lead
      let left=0,right=0
      for(const d of defects){
        const hit=d.depth*Math.max(0,1-Math.abs((v-d.along)/d.span))
        if(d.side<0)left+=hit
        else right+=hit
      }
      const r=radius-right*.46,lft=-radius+left*.49
      const bevel=isSeat?.014:.008
      const L=bevel+left*.67,R=bevel+right*.69
      const profile=[
        [lft+.009,-h+.002,.47],[r-.013,-h,.48],
        [r,-h+.012,.72],[r,-R,.74],[r-.37*R,-.38*R,1.23+right*6],
        [r-R*.986,-.001,1.1+right*4],[0,0,.97],[lft+L,-.001,1.14+left*4],
        [lft+.39*L,-.4*L,1.29+left*6],[lft,-L,.729],[lft,-h+.014,.72]
      ]
      const count=profile.length,start=p.length/3
      for(let t=0;t<count;t++){
        const [a,b,light]=profile[t],q=a/radius
        const wear=(isSeat?.006:.002)*q*Math.sin(theta+ratio*2.35)
        const top=Math.max(-h,b+sag+wear+curl*q*ratio*.31-(end?.007:0))
        const dusk=.82+.19*Math.cos(phase+v*.8)+saw()*.104
        const burnish=tone*light*dusk
        p.push(x+a+warp,y+top,z+v+q*lead*(end?Math.sign(v):0))
        uv.push(v*.327+phase,(a+b*.81)*1.16+phase*.61)
        rgb.push(burnish*(1+sap*.28),burnish,burnish*(.94-sap*.21))
        if(j){
          const u=(t+1)%count
          idx.push(old+t,old+u,start+u,old+t,start+u,start+t)
        }
      }
      if(end)for(let t=1;t<count-1;t++){
        if(j===0)idx.push(offset,offset+t+1,offset+t)
        else idx.push(start,start+t,start+t+1)
      }
      old=start
    }
  }
  // One end has been set for supper. Toward the doorway, some of the
  // places are still empty, while the last of a group of candles gutters.
  const seating=[
    [1,1,0,0,1],[1,2,1,0,0],[0,0,1,1,0],
    [0,1,1,1,0],[1,0,0,1,2],[3,1,0,0,1],
    [1,3,0,0,1],[0,0,1,0,1],[1,1,2,1,0],
    [0,1,0,1,1],[0,1,1,2,0],[1,0,0,0,3]
  ]
  for(let i=0;i<4;i++){
    const x=[-7.85,-3.35,3.35,7.85][i]
    for(let k=0;k<3;k++){
      const z=-10.06+k*11.46+.31*(serve()-.5)
      box(timber,x,.81,z,1.49,.14,10.41)
      for(let a=-2;a<=2;a++)plank(x+.316*a,.916,z,.311,.054,10.427+.029*saw())
      box(oak,x,.846,z,1.558,.03,10.407)
      box(oak,x,.767,z,1.532,.034,10.39)
      box(cloths[i],x,.91,z,.451,.028,10.53)
      const benches={}
      for(const s of [-1,1]){
        const seat=x+(1.056+.278*serve())*s
        const shift=(serve()-.5)*.437
        benches[s]={seat,shift}
        box(timber,seat,.462,z+shift,.344,.063,10.306)
        plank(seat,.58,z+shift+.038*(saw()-.5),.415,.106,10.372+saw()*.073,true)
        box(timber,seat,.216,z+shift,.069,.091,9.89)
        box(timber,x+.735*s,.72,z,.058,.058,10.33)
        box(gold,x+.199*s,.926,z,.024,.006,10.53)
        box(cloths[i],x,.618,z+5.247*s,.45,.613,.04)
      }
      block((benches[1].seat+benches[-1].seat)/2,z,benches[1].seat-benches[-1].seat+.43,10.66)
      if(ctx.obstacles?.length)ctx.obstacles.at(-1).banquet=true
      for(let j=-2;j<=2;j++){
        let zz=z+2.38*j
        item(plane,shade,x,.047,zz,4.38,5,1,-Math.PI/2)
        box(timber,x,.39,zz,.86,.785,.17)
        box(oak,x,.104,zz,1.16,.132,.224)
        for(let s of [-1,1]){
          const {seat,shift}=benches[s]
          const joint=zz+shift+.068*(saw()-.5),bias=(saw()-.5)*.105
          for(const dir of [-1,1]){
            beam(timber,seat+.064*dir,.43,seat+.117*dir,.1,joint,.085,.113)
            box(oak,seat+.114*dir,.099,joint,.135,.101,.182,0,bias)
          }
          box(oak,seat,.433,joint,.341,.073,.173,0,bias)
          box(timber,seat,.162,joint,.286,.052,.163,0,bias)
          // Bracing is peg-jointed just below the seat, and slightly skewed.
          if(j<2)rail(timber,joint,.196,joint+.311,.453,seat,.071,.069)
          if(j>-2)rail(timber,joint,.196,joint-.311,.453,seat,.071,.069)
          for(let t of [-1,1])box(oak,seat+t*.142,.41,joint,.038,.041,.062,0,bias)
          for(const t of [-1,1]){
            cyl(lead,seat+(.123+.012*saw())*t,.572,joint,.013,.018)
            if(s>0)cyl(lead,x+.73*t,.915,zz,.013,.009)
          }
        }
      }
      for(let j=-4;j<=4;j++){
        let zz=z+j*1.12+.21*(serve()-.5)
        feast(x,zz)
        if(j%2===0){
          const index=j/2+2,section=i*3+k,count=seating[section][index]
          if(!count)continue
          const cx=x+(serve()-.5)*.141,cz=zz+(serve()-.5)*.43
          const h=.133+serve()*.381+(count>1?.112:0)
          const power=(.41+serve()*.32)*(1+(count-1)*.78)
          lights.set([cx,1.037+h,cz,power],(section*5+index)*4)
          for(let n=0;n<count;n++){
            const tx=cx+(n?(serve()-.5)*.098:0)
            const tz=cz+([0,.223,-.216][n])
            cyl(gold,tx,.956,tz,.084,.07)
            candle(tx,.991,tz,n?h*(.29+.48*serve()):h,.026+serve()*.018)
          }
        }else if(serve()<.34){
          const pz=zz+(serve()-.5)*.33
          item(plane,shade,x,.929,pz,.35,.37,1,-Math.PI/2)
          item(pitcher,pewter,x,.927,pz,1,1,1)
          item(ear,pewter,x,1.143,pz+.124,.062,.086,.061,0,Math.PI/2)
          cyl(gold,x,1.218,pz,.055,.009)
          cyl(gold,x,1.061,pz,.116,.013)
        }else{
          cyl(gold,x,1.054,zz,.035,.265)
          cyl(gold,x,.951,zz,.128,.061)
          item(plate,gold,x,1.18,zz,1.14,1.76,1.14)
          const shift=rnd()*Math.PI*2
          const pieces=serve()<.54?6:2+Math.floor(serve()*4)
          for(let a=0;a<pieces;a++){
            const angle=1.257*a+shift,d=a===5?.015:.128
            const fx=x+d*Math.sin(angle),fy=a===5?1.373:1.268,fz=zz+d*Math.cos(angle)
            const r=.067+rnd()*.016,v=r*(.93+rnd()*.25),tilt=(rnd()-.5)*.54
            item(fruit,food[Math.floor(rnd()*3)],fx,fy,fz,r,v,r,0,angle,tilt)
            item(stem,timber,fx-v*Math.sin(tilt)*Math.cos(angle),fy+v*.91,fz+v*Math.sin(tilt)*Math.sin(angle),1,1,1,0,angle,tilt)
          }
        }
      }
    }
  }
  const dressed=new T.BufferGeometry()
  for(const [key,list,size] of [['position',seatMesh.p,3],['uv',seatMesh.uv,2],['color',seatMesh.rgb,3]]){
    dressed.setAttribute(key,new T.Float32BufferAttribute(list,size))
  }
  dressed.setIndex(seatMesh.idx);dressed.computeVertexNormals()
  const tops=new T.Mesh(dressed,oakDeck)
  tops.name='Hand-hewn oak · great tables and bench seats'
  tops.receiveShadow=true
  banquet.add(tops)
  flush(banquet)
  // The professors' high table and carved chairs.
  block(0,-20.89,20.1,6.35)
  for(let i=0;i<3;i++)box(trim,0,.09+i*.177,-21-i*.27,20.1-i*.48,.18,6.5-i*.54)
  flush()
  box(timber,0,1.04,-20.11,16,.98,1.24)
  box(oak,0,1.53,-20.11,16.2,.098,1.36)
  for(let j=-5;j<=5;j++){
    const x=j*1.41+.14*(serve()-.5),h=j===0?2.93:2.06
    const back=-21.55+.57*(serve()-.5)
    box(timber,x,h/2+.6,back,.89,h,.2)
    box(cloths[1],x,h/2+.76,back+.13,.67,h-.55,.1)
    box(gold,x,.999,-19.47,1.34,.051,.07)
    item(goblet,gold,x,1.58,-20.1+.61*(serve()-.5),1.29,1.29,1.29)
    if(j!==-2&&j!==-1&&j!==3)candle(x+.52,1.58,-20+.6*(serve()-.5),.194+.63*serve(),.045)
    for(let s of [-1,1])item(spike,gold,x+.393*s,h+.71,back,.11,.52,.11)
  }
  const drape=new T.PlaneGeometry(1,1,30,7)
  const vertices=drape.attributes.position
  for(let i=0;i<vertices.count;i++){
    const x=vertices.getX(i),v=.5-vertices.getY(i)
    vertices.setZ(i,(.061*Math.sin(32*x+1.2*v)+.035*Math.sin(18*x+v*2.6))*(1-.3*v))
    vertices.setX(i,x+.034*v*v)
    vertices.setY(i,.5-v-.009*v*Math.sin(32*x))
  }
  drape.computeVertexNormals()
  for(let i=0;i<4;i++){
    const pennant=canvas(256,640,(c,w,h)=>{
      c.fillStyle='#'+cloths[i].color.getHexString()
      c.beginPath();c.moveTo(0,0);c.lineTo(w,0);c.lineTo(w,510);c.lineTo(128,h);c.lineTo(0,510);c.fill()
      for(let m of [10,18]){
        c.lineWidth=m===10?6:2
        c.strokeStyle='#f4c368';c.beginPath();c.moveTo(m,0);c.lineTo(m,500);c.lineTo(128,h-m*1.75);c.lineTo(w-m,500);c.lineTo(w-m,0);c.stroke()
      }
      c.translate(128,336)
      c.fillStyle='#f2ca77'
      for(let k=0;k<8;k++){
        c.rotate(Math.PI/4);c.beginPath();c.moveTo(0,-104);c.lineTo(-11,-74);c.lineTo(0,-61);c.lineTo(11,-74);c.fill()
      }
      c.beginPath();c.arc(0,0,54,0,Math.PI*2);c.stroke()
      c.font='bold 77px serif'; c.textAlign='center'; c.fillText('SGRH'[i],0,26)
      c.setTransform(1,0,0,1,0,0)
      c.globalCompositeOperation='source-atop'
      for(let j=0;j<w;j++){
        c.fillStyle='rgba(12,5,3,'+(.19+.15*Math.sin(j*.14)+.04*Math.cos(j*.21))+')'
        c.fillRect(j,0,1,h)
      }
    })
    const silk=solid(0xffffff,{map:pennant,alphaTest:.46,side:T.DoubleSide})
    for(let k=0;k<3;k++){
      const x=(i<2?-1:1)*(k===0?Math.abs(i-1.5)*3.1:8.62),z=k===0?-17.82:((i%2)*6+12*(k-1)-12)
      const y=k===0?13.3:11.14
      box(gold,x,y+3,z,2.72,.064,.064)
      for(let f of [-1,1]){
        const drop=k===0?5.24:2.02
        cyl(gold,x+f*.94,y+3+drop*.5,z,.032,drop)
      }
      item(drape,silk,x,y,z,2.42,6,1)
    }
  }
  // Floating tapers drift together in the rising air. Leave voids between
  // knots of light to expose the far dark rafters and the bright west ray.
  const floating=[]
  for(const [cx,cy,cz,rx,ry,rz,n] of [
    [4.7,7,-12,3.68,3.32,5.19,31],[-4.8,11,-5,3.19,3.5,8,23],
    [.69,10,4,4.6,4.17,5.8,26],[-3.46,6.91,11,2.85,3.1,5.28,21],
    [5.69,12.4,16,2.64,2.08,4.41,12],[0,10,.7,8,4.85,20.1,47]
  ]){
    for(let j=0;j<n;j++){
      const roll=()=>rnd()+rnd()-1
      const x=cx+roll()*rx,z=cz+roll()*rz,y=cy+roll()*ry
      if(floating.some(([a,b,c])=>Math.abs(b-y)<.94&&Math.hypot(x-a,z-c)<.42))continue
      floating.push([x,y,z])
      candle(x,y,z,.152+rnd()*.56,.026+serve()*.024)
    }
  }
  flush(banquet)
  // Cast bronze griffins. Build one mould facing along +X and repeat it
  // on the seven intermediate supports of each wall. All the chain links,
  // flight feathers, talons and chased metalwork share one instanced draw.
  {
    const bronze=byFire(solid(0xffffff,{vertexColors:true,metalness:.53,roughness:.38}),true)
    const xyz=[],rgb=[],indices=[],p=new T.Vector3(),tint=new T.Color()
    const iron=0x373639,verdigris=0x43514e,rim=0x8d6d40,edge=0x5c5348
    function piece(g,c,x,y,z,w,h,d,q){
      const start=xyz.length/3
      tint.setHex(c)
      for(let j=0;j<g.attributes.position.count;j++){
        p.fromBufferAttribute(g.attributes.position,j)
        p.set(p.x*w,p.y*h,p.z*d)
        if(q)p.applyQuaternion(q)
        xyz.push(x+p.x,y+p.y,z+p.z);rgb.push(tint.r,tint.g,tint.b)
      }
      if(g.index)for(const k of g.index.array)indices.push(start+k)
      else for(let k=0;k<g.attributes.position.count;k++)indices.push(start+k)
    }
    const up=new T.Vector3(0,1,0),v=new T.Vector3(),q=new T.Quaternion()
    const ball=new T.SphereGeometry(1,9,6),ring=new T.TorusGeometry(1,.21,4,7)
    const link=new T.TorusGeometry(1,.225,3,6)
    const taper=new T.CylinderGeometry(.22,1,1,6)
    function limb(c,a,b,w,d=w,g=taper){
      v.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
      const length=v.length()
      q.setFromUnitVectors(up,v.normalize())
      piece(g,c,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,w,length,d,q)
    }
    // Stone corbel, with a double stepped lip and a bronze rosette.
    piece(cube,edge,.18,4.34,0,.72,.43,.84)
    for(const [y,w,h,d,c] of [[4.04,.68,.18,.68,iron],[4.18,.91,.12,.91,rim],
      [4.4,1.05,.11,1.06,edge],[4.52,1.16,.16,1.19,iron],[4.63,1.22,.056,1.21,rim]])
      piece(cube,c,.24,y,0,w,h,d)
    limb(iron,[.29,4.02,0],[.16,3.7,0],.27)
    piece(ball,rim,.564,4.286,0,.061,.12,.12)
    // Curving breast, swept neck, brow, long hooked bill.
    piece(ball,iron,.47,5.16,0,.56,.73,.51)
    limb(verdigris,[.698,5.07,0],[1.21,5.91,0],.409,.38,tube)
    piece(ball,iron,1.24,5.85,0,.502,.355,.30)
    limb(edge,[1.48,5.83,0],[1.95,5.72,0],.183,.202)
    limb(iron,[1.82,5.776,0],[1.918,5.53,0],.095)
    limb(iron,[1.45,5.66,0],[1.87,5.595,0],.113,.143)
    for(let f of [-1,1]){
      piece(ball,rim,1.49,5.92,f*.246,.077,.057,.046)
      piece(ball,iron,1.51,5.927,f*.284,.031,.035,.022)
      limb(edge,[1.59,5.947,f*.199],[1.047,6.203,f*.302],.085,.055)
      limb(iron,[1.05,6.02,f*.157],[.66,6.54,f*.301],.14)
      for(let j=0;j<4;j++){
        limb(j%2?iron:verdigris,[1.33-.076*j,5.83-.11*j,f*.229],[.72-.04*j,5.69-.15*j,f*.34],.114,.074)
      }
      // Each wing has a raised leading edge and overlapping, fluted vanes.
      const root=[.79,5.22,f*.286],elbow=[.78,6.11,f*.74],tip=[.168,7.98,f*1.49]
      limb(verdigris,root,elbow,.186,.16,tube)
      limb(edge,elbow,tip,.146,.121)
      for(let i=0;i<10;i++){
        const k=i/9
        const a=[.736-.16*k,6.08-.91*k,f*(.742-.25*k)]
        const b=[.125-.04*k,7.89-2.37*k,f*(1.54-.51*k*k)]
        limb(i%2?iron:verdigris,a,b,.182,.13)
        limb(edge,[a[0]+.122,a[1],a[2]+.078*f],[b[0]+.036,b[1],b[2]],.035,.028)
        if(i<7)limb(iron,[a[0]+.02,a[1]-.095,a[2]],[.22,6.75-.21*i,f*(1.17-.03*i)],.127,.115)
      }
      limb(iron,[.49,5.37,f*.32],[.875,4.702,f*.34],.17)
      piece(ball,verdigris,.812,4.72,f*.36,.165,.09,.14)
      for(let i=-1;i<=1;i++)limb(edge,[.836,4.745,f*.36+i*.072],[1.,4.545,f*.36+i*.072],.052)
    }
    // Working suspension: one jump ring, three linked chains, and a dished pan.
    const bx=1.877,by=3.447
    piece(ring,rim,bx,5.49,0,.129,.149,.119)
    const bowl=lathe(22,[[0,-.328],[.162,-.303],[.355,-.254],[.536,-.138],[.602,-.026],[.599,.056],[.542,.056],[.517,-.021],[.411,-.128],[0,-.179]])
    piece(bowl,iron,bx,by,0,1,1,1)
    piece(tube,rim,bx,by+.047,0,.612,.038,.612)
    piece(tube,edge,bx,by-.046,0,.587,.023,.587)
    piece(tube,iron,bx,by+.074,0,.562,.025,.562)
    piece(ball,rim,bx,by-.345,0,.078,.106,.078)
    for(let j=0;j<3;j++){
      const angle=j*Math.PI*2/3+.345,dx=.57*Math.cos(angle),dz=.57*Math.sin(angle)
      const delta=new T.Vector3(dx,by+.066-5.385,dz)
      const align=new T.Quaternion().setFromUnitVectors(up,delta.clone().normalize())
      for(let i=0;i<17;i++){
        const f=(i+.5)/17
        q.copy(align).multiply(new T.Quaternion().setFromAxisAngle(up,angle+i*Math.PI/2))
        piece(link,i%4?edge:rim,bx+dx*f,5.385+delta.y*f,dz*f,.041,.079,.055,q)
      }
      piece(ball,rim,bx+dx,by+.059,dz,.069,.069,.069)
    }
    const model=new T.BufferGeometry()
    model.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    model.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    model.setIndex(indices);model.computeVertexNormals()
    for(const s of [-1,1])for(let k=-3;k<=3;k++)
      item(model,bronze,s*10.63,0,6.15*k,1,1,1,0,s>0?Math.PI:0)
    flush()
    for(const s of [-1,1])for(let k=-3;k<=3;k++){
      const z=6.15*k,x=s*(10.63-bx)
      const energy=basketHeat[k+3+(s>0?7:0)]
      if(!energy)continue
      const count=Math.round(energy*3.47)
      candle(x,by+.08,z,.187+.236*energy+rnd()*.112,.051+energy*.028)
      for(let j=0;j<count;j++){
        const a=j*Math.PI*2/count+.37+.27*serve(),d=.223+.062*serve()
        candle(x+Math.sin(a)*d,by+.08,z+Math.cos(a)*d,.127+rnd()*.27,.044+.021*serve())
      }
    }
  }
  const flareMap=canvas(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    for(const [d,a] of [[0,.97],[.05,.62],[.11,.34],[.25,.108],[.55,.032],[1,0]])g.addColorStop(d,'rgba(255,154,57,'+a+')')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  const flareMat=new T.MeshBasicMaterial({map:flareMap,color:new T.Color(1.24,.82,.55),transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
  const sparks=new T.InstancedMesh(plane,flareMat,flares.length)
  const tongues=new T.InstancedMesh(tip,flame,flares.length)
  sparks.frustumCulled=false
  tongues.frustumCulled=false
  banquet.add(sparks,tongues)
  // Inlaid slate and ochre limestone frame the central walk.
  const band=canvas(128,512,(c,w,h)=>{
    c.fillStyle='#322b2a';c.fillRect(0,0,w,h)
    for(let x of [8,18,108,118]){
      c.fillStyle='#bf945a';c.fillRect(x,0,3,h)
    }
    for(let i=0;i<4;i++){
      c.save();c.translate(64,64+i*128)
      c.fillStyle='#a7774b'
      c.beginPath();c.moveTo(0,-53);c.lineTo(35,0);c.lineTo(0,53);c.lineTo(-35,0);c.fill()
      c.fillStyle='#53423c';c.rotate(Math.PI*.25);c.fillRect(-19,-19,38,38)
      c.fillStyle='#d6bda4';c.fillRect(-12,-12,24,24)
      c.restore()
      c.fillStyle='#140e0a';c.fillRect(0,128*i,w,2)
    }
    for(let k=0;k<13000;k++){
      c.fillStyle=rnd()<.5?'#27191257':'#e6dec334'
      c.fillRect(rnd()*w,rnd()*h,1+rnd()*2,1+rnd()*2)
    }
  })
  band.wrapT=T.RepeatWrapping
  band.repeat.y=32
  const mosaic=litInHall(solid(0xbebbb4,{map:band,bumpMap:band,bumpScale:.025,roughness:.52}))
  for(const s of [-1,1])item(plane,mosaic,s*1.49,.042,3.53,.332,42.93,1,-Math.PI/2)
  flush(banquet)

  // The cleared dais is framed by the old west organ and a black oak
  // screen. The open space behind the staff silhouettes them against the
  // same high window and the live grounds beyond it.
  box(timber,0,1.79,-23.78,19.4,2.53,.31)
  for(const y of [.72,2.78,3.04])box(oak,0,y,-23.53,19.56,.107,.224)
  for(let j=-14;j<=14;j++){
    box(timber,j*.66,1.74,-23.546,.103,2.18,.153)
    box(oak,j*.66,2.758,-23.546,.158,.121,.176)
  }
  const tin=solid(0x7c7569,{metalness:.38,roughness:.34})
  for(const side of [-1,1]){
    const x=7.45*side
    box(timber,x,3.21,-23.18,3.56,5.39,.592)
    for(let i=-7;i<=7;i++){
      const length=1.22+.133*Math.abs(i)+.45*Math.cos(.8*i)
      const xx=x+.194*i
      cyl(tin,xx,3.21+length*.5,-22.764,.081,length)
      cyl(lead,xx,3.61,-22.764,.084,.14)
      cyl(tin,xx,3.505,-22.764,.091,.042)
      cyl(tin,xx,3.20+length,-22.764,.089,.041)
    }
    for(let f of [-1,1]){
      box(oak,x+f*1.562,3.23,-22.691,.137,5.5,.321)
      item(spike,timber,x+f*1.562,6.36,-22.691,.143,.87,.143)
    }
    for(const y of [2.88,3.13,5.87,6.])box(timber,x,y,-22.718,3.56,.132,.568)
  }
  // Real chains and cast bowls carry a bank of coals. The rising flames
  // are individual volumes, animated in local space at different rates.
  const coal=solid(0x301816,{emissive:0x6d2709,roughness:.8})
  const clinker=new T.IcosahedronGeometry(1)
  const fireShape=lathe(7,[[0,0],[.5,.025],[.97,.18],[.87,.31],[.83,.42],[.51,.65],[.25,.83],[.018,1]])
  const fire=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{seconds:fireTime,noiseField:{value:ageing}},
    vertexShader:`
      uniform float seconds;
      varying vec3 fuel;
      varying float offset;
      void main(){
        vec3 p=position;
        offset=dot(instanceMatrix[3].xyz,vec3(19.7,2.4,4.63));
        float f=seconds*6.1+offset;
        float h=p.y;
        float heat=.93+.19*sin(f)+.1*cos(f*1.67+.45*offset);
        p.xz*=1.+.21*sin(13.*h-f*2.);
        p.x+=h*(.49*sin(h*8.-f)+.42*sin(h*3.-f*.69)+.36);
        p.z+=h*.47*cos(h*6.1-f*1.38);
        p.y*=heat;
        fuel=position;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform float seconds;
      uniform sampler2D noiseField;
      varying vec3 fuel;
      varying float offset;
      void main(){
        float h=fuel.y;
        vec2 uv=vec2(fuel.x+.81*fuel.z+offset,5.31*h-4.7*seconds);
        float tip=texture2D(noiseField,uv*.01).r;
        float t=smoothstep(.18,.94,h+.31*(tip-.48));
        vec3 c=mix(vec3(5.4,3.78,1.38),vec3(1.9,.49,.079),t);
        gl_FragColor=vec4(c,(1.-t)*(.41+.52*tip));
      }`
  })
  for(const s of [-1,1])for(let k=-3;k<=3;k++){
    const x=8.753*s,z=6.15*k
    for(let j=0;j<24;j++){
      const a=j*2.39996,r=.455*Math.sqrt(j/24)
      const dx=x+r*Math.sin(a),dz=z+r*Math.cos(a)
      item(clinker,coal,dx,3.547+.043*serve(),dz,.104,.054,.114,0,a)
      if(j>15)continue
      const w=.055+.105*serve(),h=(1.38-1.43*r)*(.5+.53*serve())
      item(fireShape,fire,dx,3.55,dz,w,h,w,0,a)
    }
  }
  flush(assembly)
  const motes=new T.BufferGeometry()
  const dustPositions=[]
  for(let i=0;i<840;i++)dustPositions.push((rnd()-.5)*20,1+rnd()*15,(rnd()-.5)*44)
  motes.setAttribute('position',new T.Float32BufferAttribute(dustPositions,3))
  const dust=new T.Points(motes,new T.PointsMaterial({map:flareMap,size:.093,color:0xffd59f,opacity:.58,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  inside.add(dust)
  const pools=[-19.79,8.44,-.14].map((z,i)=>{
    let light=new T.PointLight([0xffb16a,0xffa456,0xffc283][i],29,[9.6,7.9,9.36][i],1.89)
    light.position.set([2.01,-3.35,8.73][i],[3.14,2.56,4.31][i],z);hall.add(light)
    return light
  })
  const supper=pools.map(l=>[l.position.clone(),l.color.clone(),l.distance])
  const vigilLights=[
    [new T.Vector3(.32,5.17,-22.56),new T.Color(0xbdd6ef),12.4],
    [new T.Vector3(-8.11,4.09,.13),new T.Color(0xffb45f),7.7],
    [new T.Vector3(8.48,4.08,-12.25),new T.Color(0xffb66a),8.26]
  ]
  const northTint=northGlass.color.clone(),sideTint=darkGlass.color.clone()
  updates.push((t,dt,camera)=>{
    fireTime.value=t
    const p=camera.position
    const vigil=!!ctx.assembly||(ctx.vigilTime!=null&&Math.abs(p.x-22)<11.05&&Math.abs(p.z-17)<24.07&&p.y>40&&p.y<60)
    if(assembly.visible!==vigil){
      assembly.visible=vigil
      assemblyMode.value=+vigil
      banquet.visible=!vigil
      if(vigil){
        northGlass.color.setRGB(1.17,1.41,1.62)
        darkGlass.color.setRGB(.139,.188,.24)
      }else{
        northGlass.color.copy(northTint)
        darkGlass.color.copy(sideTint)
      }
      pools.forEach((l,i)=>{
        const [position,color,distance]=(vigil?vigilLights:supper)[i]
        l.color.copy(color)
        l.position.copy(position)
        l.distance=distance
        l.intensity=[27,11,18][i]
      })
    }
    roofDetail.visible=p.y>54&&p.y<184&&Math.hypot(p.x-22,p.z-17)<154
    inside.visible=Math.abs(p.x-22)<26&&p.y<75&&p.z>-12&&p.z<105
    if(!inside.visible)return
    dust.position.set(Math.sin(t*.13)*.46,Math.sin(t*.29)*.31,Math.sin(t*.22)*.43)
    if(vigil){
      pools[0].intensity=48
      pools[1].intensity=13.6+1.24*Math.sin(7.7*t)
      pools[2].intensity=17.8+1.86*Math.sin(6.31*t)
      return
    }
    flares.forEach(([x,y,z,heat],i)=>{
      dummy.quaternion.copy(camera.quaternion)
      dummy.position.set(x,y,z)
      const flicker=(.93+.09*Math.cos(t*9.67+i*53)+.073*Math.cos(t*6.2+i))
      const d=(y>5?1.41:1.09)*flicker*(.61+.56*heat)
      dummy.scale.set(d,d,1)
      dummy.updateMatrix();sparks.setMatrixAt(i,dummy.matrix)
      const length=wicks[i],r=length*.198
      dummy.position.y-=length*.31
      dummy.rotation.set(.115*Math.cos(t*8+i),0,.17*Math.sin(t*6.31+z)+.06*Math.sin(t*7+i))
      dummy.scale.set(r,length*flicker,r)
      dummy.updateMatrix();tongues.setMatrixAt(i,dummy.matrix)
    })
    sparks.instanceMatrix.needsUpdate=true
    tongues.instanceMatrix.needsUpdate=true
    pools.forEach((l,i)=>l.intensity=[27,11,18][i]*(1+.044*Math.cos(t*(4+i)+i)))
  })

  flush()
}
