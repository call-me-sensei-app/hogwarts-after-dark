// The Hogsmeade arrival, modelled on British railway practice in metres.
// Local origin is the rail head on the locomotive's centreline.
export function build(ctx){
  const {scene,THREE:T,updates,rect}=ctx
  const train=new T.Group(),detail=new T.Group()
  train.position.set(0,31.22,427)
  train.name='Hogsmeade • steam special'
  train.add(detail);scene.add(train)
  // Keep the entire running line clear of walkers during arrivals.
  rect(22,427,158,2.94)
  const {PI,sin,cos}=Math,tau=PI*2
  let seed=331
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const black=0x202229,iron=0x42474d,velvet=0x13141a,pale=0xb9bdc0,steel=0x828887
  const wine=0x751620,red=0xb22225,scarlet=0xd9312a,gold=0xf2bc68,brass=0xc18434,snow=0xdfebef
  const colors=new Map(),shell=new Map(),small=new Map()
  const body=new T.MeshStandardMaterial({vertexColors:true,roughness:.49,metalness:.29})
  const fire=new T.MeshBasicMaterial({color:new T.Color(5.9,2.89,.76)})
  const badges=paint(T,rand)
  // Use world coordinates for tunnel occlusion, moving highlights and
  // platform light. Oil, runs of soot and chipped paint stay on the parts.
  const passage='varying vec3 railWorld;\n'
  for(const m of [body,fire,badges]){
    m.customProgramCacheKey=()=>m===body?'oiled-steel':m===fire?'train-lens':'train-plaque'
    m.onBeforeCompile=shader=>{
      shader.vertexShader=passage+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 railLocal=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          railLocal=instanceMatrix*railLocal;
        #endif
        railWorld=(modelMatrix*railLocal).xyz;
      `)
      shader.fragmentShader=passage+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        if(railWorld.x< -57.06||railWorld.x>101.06)discard;
      `)
      if(m!==body)return
      shader.uniforms.railNoise=ctx.atmosphere.field
      shader.vertexShader='varying vec3 carPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncarPos=position;')
      shader.fragmentShader='varying vec3 carPos; uniform sampler2D railNoise;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 grainUV=carPos.xy+vec2(.87,.53)*carPos.z;
        vec2 fallUV=vec2(carPos.x+carPos.z*.77,carPos.y);
        vec3 oil=texture2D(railNoise,grainUV*.0027).rgb;
        vec3 ash=texture2D(railNoise,grainUV*.0119+.0014*oil.rg).rgb;
        vec3 pock=texture2D(railNoise,grainUV*.051).rgb;
        vec3 grit=texture2D(railNoise,grainUV*.38).rgb;
        vec3 runoff=texture2D(railNoise,fallUV*vec2(.105,.0034)+.00039*ash.rg).rgb;
        float nick=texture2D(railNoise,grainUV*vec2(.014,.47)+.00045*pock.xy).r;
        float stain=smoothstep(.42,.83,.42*oil.g+.23*ash.g+.35*runoff.g);
        float scratch=smoothstep(.63,.91,.48*nick+.27*pock.b+.25*ash.b);
        float varnish=smoothstep(.02,.23,diffuseColor.r-diffuseColor.g);
        float coat=step(.65,diffuseColor.b);
        float under=1.-smoothstep(32.39,33.42,railWorld.y);
        float loss=smoothstep(.66,.84,.26*grit.r+.32*pock.r+.22*runoff.r+.2*ash.r);
        float bloomRust=smoothstep(.52,.84,.35*oil.b+.25*pock.b+.4*ash.g);
        float dirt=clamp(.52*stain+.21*under+.34*bloomRust+.19*ash.r,0.,.95);
        diffuseColor.rgb*=1.28+.31*(grit.r-.5)-dirt-.18*runoff.r;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.064,.032),.36*bloomRust*(1.-coat));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.097,.087,.076),loss*.8*(1.-coat));
        diffuseColor.rgb+=vec3(.116,.113,.09)*scratch*(1.-coat);
      `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(mix(mix(.385,.272,varnish),.87,coat)+.24*dirt-.17*scratch-.06*runoff.r,.18,.96);
      `).replace('#include <opaque_fragment>',`
        vec3 nn=normal*mat3(viewMatrix);
        vec3 toEye=normalize(cameraPosition-railWorld);
        vec3 refl=reflect(-toEye,nn);
        refl.y+=.024*(pock.g-.5)+.037*(ash.g-.5)+.027*(oil.b-.5);
        float broad=smoothstep(-.13,.22,refl.y)*(.4+.6*smoothstep(-.95,.1,refl.z));
        float spec=exp(-26.*abs(refl.y-.29))+.13*exp(-9.*abs(refl.y-.54));
        float wet=(1.-coat)*(1.12-.68*dirt+.19*pock.r);
        float rim=pow(1.-clamp(dot(nn,toEye),0.,1.),3.);
        outgoingLight+=vec3(.52,.72,1.)*(.019*broad+.083*spec+.045*rim)*wet;
        outgoingLight+=diffuseColor.rgb*(.086+.15*varnish)*(.57+.43*nn.y)*wet;
        float side=smoothstep(.15,.68,abs(nn.z));
        float pool=exp(-.21*pow(abs(mod(railWorld.x-1.,6.)-3.),2.)-.22*pow(abs(railWorld.y-34.15),2.));
        vec3 light=vec3(floor((railWorld.x-1.)/6.)*6.+4.,36.1,420.16)-railWorld;
        float gleam=pow(max(dot(refl,normalize(light)),0.),38.);
        outgoingLight+=vec3(1.,.62,.27)*(side*(diffuseColor.rgb*.46+.016)*pool+.52*gleam*wet);
        outgoingLight+=vec3(.53,.7,1.)*(.019+.35*diffuseColor.rgb)*under*side*(1.-dirt*.7);
        outgoingLight+=vec3(.14,.072,.034)*bloomRust*wet*.19;
        outgoingLight*=smoothstep(-57.,-53.4,railWorld.x)*(1.-smoothstep(97.8,101.,railWorld.x));
        #include <opaque_fragment>
      `)
    }
  }
  let lists=shell
  function tri(m,a,b,c,u=[0,0],v=[1,0],w=[1,1]){
    const mat=typeof m==='number'?body:m
    if(!lists.has(mat))lists.set(mat,{p:[],uv:[],color:[]})
    const bucket=lists.get(mat)
    bucket.p.push(...a,...b,...c);bucket.uv.push(...u,...v,...w)
    if(mat===body){
      if(!colors.has(m))colors.set(m,new T.Color(m).toArray())
      const C=colors.get(m);bucket.color.push(...C,...C,...C)
    }
  }
  function quad(m,a,b,c,d){
    tri(m,a,b,c);tri(m,a,c,d,[0,0],[1,1],[0,1])
  }
  function box(m,x,y,z,w,h,d){
    const p=(i,j,k)=>[x+w*i*.5,y+h*j*.5,z+d*k*.5]
    const a=p(-1,-1,1),b=p(1,-1,1),c=p(1,1,1),e=p(-1,1,1)
    const f=p(-1,-1,-1),g=p(1,-1,-1),j=p(1,1,-1),k=p(-1,1,-1)
    quad(m,a,b,c,e);quad(m,b,g,j,c);quad(m,g,f,k,j);quad(m,f,a,e,k)
    quad(m,e,c,j,k);quad(m,f,g,b,a)
  }
  // Revolve a profile about X, Y or Z. The order of the remaining two axes
  // is cyclic to preserve the winding around both ends of each axle.
  function turn(m,axis,x,y,z,profile,n=16,a=0,b=tau){
    const p=(u,r,t)=>{
      const pt=[x,y,z];pt[axis]+=u;pt[(axis+1)%3]+=r*cos(t);pt[(axis+2)%3]+=r*sin(t);return pt
    }
    for(let i=1;i<profile.length;i++){
      const [u,r]=profile[i-1],[v,R]=profile[i]
      for(let j=0;j<n;j++){
        const A=a+(b-a)*j/n,B=a+(b-a)*(j+1)/n
        const q=p(u,r,A),s=p(v,R,B)
        if(r)tri(m,q,p(u,r,B),s)
        if(R)tri(m,q,s,p(v,R,A))
      }
    }
  }
  function drum(m,k,x,y,z,r,d,n=16){
    const t=d*.5
    turn(m,k,x,y,z,[[-t,0],[-t,r],[t,r],[t,0]],n)
  }
  function shaft(m,a,b,r,n=8){
    const u=new T.Vector3(...a),d=new T.Vector3(...b).sub(u).normalize()
    const x=d.clone().cross(Math.abs(d.y)<.98?new T.Vector3(0,1,0):new T.Vector3(1,0,0)).normalize()
    const y=d.clone().cross(x)
    const p=(q,i)=>q.map((v,k)=>v+r*(cos(i*tau/n)*x.getComponent(k)+sin(i*tau/n)*y.getComponent(k)))
    for(let j=0;j<n;j++)quad(m,p(a,j),p(a,j+1),p(b,j+1),p(b,j))
  }
  // Plaques face the viewer on the two flanks and on the smokebox door.
  function sign(tile,x,y,z,w,h,s){
    const p=(i,j)=>[x+(s?s*i:0)*w,y+j*h,z+(s?0:i*w)]
    const a=p(-.5,-.5),b=p(.5,-.5),c=p(.5,.5),d=p(-.5,.5)
    const u=(tile%2)*.5,v=1-(1+Math.floor(tile/2))/4
    const A=[u+.001,v+.001],B=[u+.499,v+.001],C=[u+.499,v+.249],D=[u+.001,v+.249]
    tri(badges,a,b,c,A,B,C);tri(badges,a,c,d,A,C,D)
  }
  const sides=[-1,1]
  // An eight foot firebox, tapered boiler casing and the black smokebox.
  const H=2.49
  box(black,12.96,1.16,0,11.55,.51,1.19)
  box(black,12.92,1.47,0,11.62,.15,2.68)
  box(scarlet,7.19,1.14,0,.24,.51,2.78)
  box(iron,7.24,1.45,0,.33,.087,2.77)
  turn(red,0,0,H,0,[[9.21,0],[9.21,.851],[14.7,1.006],[16.76,1.02],[16.76,0]],64)
  turn(black,0,0,H,0,[[7.61,0],[7.61,.864],[7.7,.92],[9.53,.92],[9.68,.876]],64)
  for(const x of [9.59,10.82,12.34,13.86,15.16,16.38]){
    const r=x===9.59?.932:Math.min(1.02,.86+(x-9.21)*.028)
    drum(wine,0,x,H,0,r+.024,.097,48)
    drum(gold,0,x,H,0,r+.03,.031,48)
  }
  box(red,15.98,2.11,0,1.79,1.41,2.04)
  // Gently domed smokebox, dog clamps, door hinges and brass darts.
  drum(steel,0,7.597,H,0,.855,.062,64)
  turn(black,0,0,H,0,[[7.381,0],[7.413,.43],[7.458,.69],[7.505,.765],[7.535,.842],[7.61,.847]],64)
  drum(iron,0,7.378,H,0,.144,.087,24)
  drum(brass,0,7.319,H,0,.073,.068)
  for(const a of [-2.34,-1.13]){
    const b=[7.27,H+.449*sin(a),.449*cos(a)]
    shaft(steel,[7.27,H,0],b,.032,10);drum(gold,0,...b,.048,.064,10)
  }
  for(const d of [-.25,.25]){
    box(iron,7.448,H+d,-.577,.089,.075,.494)
    drum(steel,1,7.424,H+d,-.782,.054,.18,8)
  }
  shaft(iron,[7.424,H-.34,-.781],[7.424,H+.34,-.781],.027)
  for(let i=0;i<24;i++){
    const a=i*tau/24
    drum(i%3===0?steel:iron,0,7.52,H+.805*sin(a),.805*cos(a),i%3===0?.045:.025,.057,6)
  }
  sign(0,7.339,3.372,0,2.14,.975,0)
  sign(1,7.34,H+.31,0,.71,.257,0)
  sign(1,7.056,1.14,0,.53,.214,0)
  // Chimney and turned safety valve casings.
  turn(black,1,8.33,0,0,[[3.27,.47],[3.43,.39],[3.51,.273],[3.92,.325],[3.99,.379],[4.15,.386],[4.18,.335],[4.12,.292],[3.54,.266]],40)
  drum(brass,1,8.33,4.039,0,.392,.115,40)
  drum(velvet,1,8.33,4.102,0,.325,.014,40)
  turn(red,1,11.45,0,0,[[3.29,.569],[3.53,.404],[3.835,.405],[3.946,.32],[4.016,.119],[4.038,0]],32)
  drum(gold,1,11.45,3.56,0,.415,.043,32)
  turn(brass,1,14.02,0,0,[[3.42,.47],[3.61,.37],[3.71,.32],[3.965,.32],[4.065,.24],[4.072,0]],32)
  for(const s of sides){
    drum(black,1,14.02,4.054,s*.119,.071,.21)
    drum(gold,1,14.02,4.158,s*.119,.082,.055)
    drum(iron,0,6.976,1.141,s*.857,.117,.396)
    drum(black,0,6.739,1.141,s*.857,.225,.107,24)
    drum(steel,0,6.683,1.141,s*.857,.201,.028,24)
    box(black,7.411,1.685,s*1.047,.274,.413,.311)
    drum(brass,0,7.25,1.718,s*1.047,.167,.127,20)
    drum(fire,0,7.171,1.718,s*1.047,.126,.035,20)
    drum(iron,1,7.41,1.925,s*1.047,.132,.093)
    drum(brass,1,7.41,2.009,s*1.047,.062,.098)
    for(let i=0;i<2;i++)box(brass,12.905,1.454+i*.074,s*1.339,11.56,.023,.036)
    for(const [y,z] of [[2.765,1.027],[1.871,1.067]]){
      drum(y>2?brass:iron,0,12.27,y,z*s,.031,9.21,10)
      for(let x=7.95;x<16.85;x+=.88)drum(steel,2,x,y,.83*s,.045,.441,8)
    }
    box(iron,8.45,1.056,s*.999,1.46,.496,.515)
    drum(black,0,9.25,1.03,s*1.065,.334,1.18,24)
    drum(steel,0,8.631,1.03,s*1.065,.308,.097,24)
    drum(wine,0,8.553,1.03,s*1.065,.252,.066,24)
    for(let i=0;i<10;i++)drum(steel,0,8.564,1.03+.274*sin(tau*i/10),s*1.065+.274*cos(tau*i/10),.026,.079,6)
    for(let i=0;i<4;i++)drum(iron,0,7.052,1.029+i*.074,s*1.224,.028,.083,6)
  }
  box(iron,6.907,.972,0,.466,.186,.265)
  for(let i=0;i<9;i++)shaft(black,[6.727+.28*(1.-cos(i*tau/9)),.842+.202*sin(i*tau/9),0],[6.727+.28*(1.-cos((i+1)*tau/9)),.842+.202*sin((i+1)*tau/9),0],.035)
  // The wheels, coupling bars, connecting rods and crossheads use only
  // rigid transformations. One revolution moves the train 2πr metres.
  const axles=new Map(),cranks=[],linkage=[],stroke=.345,rod=3.31
  const drivers=[11.641,13.819,16]
  function wheel(x,r,driver=false){
    if(!axles.has(r))axles.set(r,[])
    axles.get(r).push(x)
    if(!driver)return
    // Fixed splashers, with a rolled brass edge and retaining screws.
    for(const s of sides){
      turn(wine,2,x,r,s*1.006,[[-.328,.939],[-.328,1.026],[.328,1.026],[.328,.939]],32,.49,PI-.49)
      turn(gold,2,x,r,s*1.338,[[-.012,.957],[-.012,.98],[.012,.98],[.012,.957]],32,.59,PI-.59)
      for(let j=0;j<12;j++){
        const a=.59+j*(PI-1.18)/11
        drum(steel,2,x+1.002*cos(a),r+1.002*sin(a),s*1.338,.016,.023,6)
      }
    }
  }
  function casting(name,draw,count){
    const saved=lists
    lists=new Map();draw()
    const {p,color}=lists.get(body)
    lists=saved
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(color,3))
    geometry.computeVertexNormals()
    const mesh=count?new T.InstancedMesh(geometry,body,count):new T.Mesh(geometry,body)
    mesh.name=name
    if(count)mesh.frustumCulled=false
    mesh.castShadow=mesh.receiveShadow=true
    train.add(mesh)
    return mesh
  }
  function makeWheels(){
    for(const [r,stations] of axles){
      const driver=r===.905
      const mesh=casting(driver?'Quartered driving wheels':'Running wheels',()=>{
        drum(iron,2,0,0,0,.095,1.83,12)
        for(const s of sides){
          const z=.722*s,n=driver?20:10
          // Rail flange is on the gauge side of the tyre.
          turn(steel,2,0,0,z,[[-.082,.921*r],[-.082,r],[.082,r],[.082,.921*r]],driver?64:28)
          turn(iron,2,0,0,z-.063*s,[[-.013,r*.93],[-.013,r+.032],[.013,r+.032],[.013,r*.93]],driver?56:24)
          turn(black,2,0,0,z,[[-.084,.817*r],[-.084,.93*r],[.084,.93*r],[.084,.817*r]],driver?56:24)
          drum(black,2,0,0,z,.221*r,.273,20)
          drum(iron,2,0,0,.866*s,.187*r,.055,16)
          drum(steel,2,0,0,.912*s,.103*r,.052,12)
          const quarter=s>0?0:PI/2
          const point=(a,d,w)=>[d*cos(a),d*sin(a),w*s]
          for(let j=0;j<n;j++){
            const a=quarter+tau*j/n
            shaft(iron,point(a,.17*r,.75),point(a,.86*r,.75),driver?.039:.031,7)
            shaft(iron,point(a,.69*r,.75),point(a,.843*r,.75),driver?.051:.042,7)
            if(driver)drum(steel,2,...point(a,.878*r,.814),.012,.022,6)
          }
          if(!driver)continue
          // Cast balance mass opposite the crank pin with riveted cheeks.
          const A=quarter+PI-.98,B=quarter+PI+.98
          turn(black,2,0,0,s*.786,[[-.05,.49],[-.05,.761],[.05,.761],[.05,.49],[-.05,.49]],24,A,B)
          for(let i=0;i<=7;i++){
            const a=A+.1+i*(B-A-.2)/7
            drum(iron,2,...point(a,.704,.839),.024,.032,8)
          }
          shaft(iron,point(quarter,0,.791),point(quarter,stroke,.791),.119,12)
          drum(iron,2,...point(quarter,stroke,.865),.139,.192,24)
          drum(steel,2,...point(quarter,stroke,.988),.089,.161,20)
        }
      },stations.length)
      cranks.push({mesh,r,stations})
    }
  }
  for(const x of [8.055,9.79])wheel(x,.482)
  for(const x of drivers)wheel(x,.905,true)
  for(const s of sides){
    // Both rods have polished flanges either side of a recessed oil-dark web.
    function bar(a,b,z,h){
      const x=(a+b)/2,w=b-a
      box(steel,x,0,z,w,h,.082)
      for(const j of sides)box(pale,x,j*h*.431,z,w-.03,.019,.104)
      box(iron,x,0,z+s*.044,w-.12,h*.446,.014)
      for(const j of [a,b])box(steel,j,0,z,.192,h*1.29,.11)
    }
    const coupled=casting('Forged coupling rods',()=>{
      for(let i=0;i<2;i++)bar(drivers[i],drivers[i+1],1.016*s,.099)
      for(const x of drivers){
        drum(steel,2,x,0,s*1.012,.149,.136,24)
        drum(brass,2,x,0,s*1.083,.112,.048,20)
        drum(iron,2,x,0,s*1.12,.079,.04,8)
        drum(pale,2,x,0,s*1.15,.04,.035,8)
        box(brass,x,.143,s*1.021,.075,.06,.065)
      }
    })
    const main=casting('Connecting rod and big-end bearing',()=>{
      bar(0,rod,s*1.196,.143)
      for(const x of [0,rod]){
        const r=x?.167:.11
        drum(steel,2,x,0,s*1.197,r,.138,28)
        drum(brass,2,x,0,s*1.268,r*.76,.028,24)
        drum(iron,2,x,0,s*1.297,r*.59,.047,8)
        drum(pale,2,x,0,s*1.328,r*.28,.02,8)
      }
      for(const d of sides)drum(steel,1,rod-.154,d*.107,s*1.199,.032,.093,8)
    })
    const shoe=casting('Piston and sliding crosshead',()=>{
      drum(pale,0,-.578,0,1.108*s,.063,1.187,18)
      box(iron,0,0,1.108*s,.361,.212,.159)
      for(const f of sides)box(steel,0,f*.107,1.108*s,.411,.069,.194)
    })
    linkage.push({s,coupled,main,shoe})
    for(const d of sides){
      box(steel,10.542,1.03+d*.17,s*1.108,1.369,.045,.126)
      box(iron,10.526,1.03+d*.207,s*1.101,1.411,.031,.125)
    }
    drum(iron,0,9.893,1.03,s*1.108,.187,.134,20)
    drum(brass,0,9.95,1.03,s*1.108,.102,.114,20)
    for(let i=0;i<4;i++)box(black,18.591,.395+i*.31,s*1.281,.58,.061,.318)
    for(let d of sides)box(iron,18.591+d*.27,.841,s*1.242,.042,1.31,.066)
    sign(0,13.83,1.925,s*1.224,2.42,.935,s)
  }
  const axleMatrix=new T.Matrix4()
  function moveGear(offset){
    for(const {mesh,r,stations} of cranks){
      axleMatrix.makeRotationZ(-offset/r-1.04)
      for(let i=0;i<stations.length;i++){
        axleMatrix.setPosition(stations[i],r,0)
        mesh.setMatrixAt(i,axleMatrix)
      }
      mesh.instanceMatrix.needsUpdate=true
    }
    for(const {s,coupled,main,shoe} of linkage){
      const a=-offset/.905-1.04+(s>0?0:PI/2)
      const dx=cos(a)*stroke,y=.905+sin(a)*stroke
      const travel=Math.sqrt(rod*rod-(y-1.03)**2)
      coupled.position.set(dx,y,0)
      shoe.position.set(drivers[1]+dx-travel,1.03,0)
      main.position.copy(shoe.position)
      main.rotation.z=Math.atan2(y-1.03,travel)
    }
  }
  // Footplate shelter and brass-rimmed spectacle windows.
  box(wine,17.82,2.031,0,2.74,1.128,2.695)
  box(black,17.041,3.245,0,1.277,1.331,2.683)
  box(red,16.526,3.068,0,.211,1.863,2.696)
  box(red,18.156,3.824,0,1.988,.246,2.71)
  for(const s of sides){
    drum(brass,0,16.404,3.42,s*.887,.298,.096,28)
    drum(iron,0,16.328,3.42,s*.887,.255,.085,28)
    sign(2,17.132,2.069,s*1.361,.991,.41,s)
    sign(4,17.065,3.136,s*1.355,.89,.917,s)
    box(brass,17.793,2.543,s*1.356,2.655,.036,.043)
    box(red,19.047,3.11,s*1.274,.169,1.366,.151)
    box(gold,18.924,2.382,s*1.351,.048,1.636,.056)
    for(const x of [16.54,17.574])box(red,x,3.161,s*1.344,.126,1.243,.097)
    box(black,18.563,2.574,s*1.338,.986,.144,.148)
    shaft(brass,[17.84,1.613,s*1.375],[17.84,3.69,s*1.375],.022)
    drum(black,1,15.727,3.605,s*.535,.044,.55)
    drum(brass,1,15.727,3.856,s*.535,.071,.238)
    const t=turn
    t(gold,1,15.15,0,.351*s,[[3.686,.179],[3.705,.176],[3.83,.103],[3.947,.093],[3.996,.012]],16)
  }
  // Gently curved carriage roofs with snow collected along the crown.
  function roof(x,d,h){
    for(const [r,a,b,m] of [[2.6,-.62,.62,black],[2.64,-.49,.49,snow]]){
      turn(m,0,x,h-2.6,0,[[-d/2,2.33],[-d/2,r],[d/2,r],[d/2,2.33]],18,a,b)
    }
    for(const s of sides)box(iron,x,h-.454,s*1.46,d,.077,.093)
  }
  roof(17.744,3.244,4.287)
  box(black,17.8,4.34,0,1.121,.191,1.373)
  box(snow,17.8,4.45,0,1.091,.066,1.363)
  box(black,19.54,1.27,0,1.606,.248,1.726)
  box(wine,22.774,2.007,0,6.163,1.909,2.782)
  box(black,22.774,1.074,0,6.308,.446,2.472)
  for(const x of [20.62,22.771,24.922])wheel(x,.636)
  for(const s of sides){
    for(const y of [1.354,2.831]){
      box(gold,22.774,y,s*1.399,5.921,.028,.041)
      box(velvet,22.774,y-.069,s*1.403,5.932,.049,.033)
    }
    for(const x of [19.819,25.727])box(gold,x,2.082,s*1.399,.031,1.51,.035)
    sign(3,22.774,2.098,s*1.408,2.62,1.227,s)
    box(black,22.774,2.968,s*1.35,6.212,.139,.145)
    box(snow,22.774,3.06,s*1.35,6.212,.063,.142)
    for(const x of [20.62,22.771,24.922]){
      box(iron,x,.751,s*.953,1.412,.118,.167)
      box(black,x,.634,s*.988,.499,.469,.223)
      drum(brass,2,x,.642,s*1.113,.116,.067,8)
    }
  }
  lists=small
  for(let i=0;i<455;i++){
    const x=rand()*5.8-2.9,z=rand()*2.4-1.2
    const y=2.975+.414*Math.max(.0,1-(x/2.95)**2-(z/1.32)**2)+rand()*.073
    const r=.095+rand()*.14
    turn(i%6===0?iron:velvet,1,22.77+x,y,z,[[-.15,0],[-.044,r],[.027,r*.94],[.143,0]],4,0,tau)
  }
  lists=shell
  // Three vestibuled coaches with compartment blinds and clerestory ventilators.
  for(let car=0;car<3;car++){
    const x=34.85+17.29*car
    box(black,x-8.451,2.246,0,.82,2.635,2.04)
    box(iron,x,.931,0,16.93,.313,2.46)
    box(wine,x,2.344,0,16.716,2.41,2.827)
    box(black,x,.589,0,5.66,.694,1.474)
    box(velvet,x,3.616,0,16.764,.25,2.674)
    roof(x,16.948,4.09)
    for(let j=0;j<9;j++){
      const t=x+(j-4)*1.777
      drum(iron,1,t,4.145,0,.138,.191,8)
      drum(snow,1,t,4.247,0,.169,.045,8)
    }
    for(const s of sides){
      for(const y of [1.238,2.067,3.366,3.453])box(gold,x,y,s*1.421,16.655,.024,.022)
      for(let j=0;j<10;j++){
        const t=x+(j-4.5)*1.617
        box(black,t,2.705,s*1.415,1.432,1.159,.05)
        sign(4+~~(rand()*4),t,2.709,s*1.448,1.31,1.051,s)
        box(iron,t,3.015,s*1.46,1.326,.047,.034)
        box(brass,t,3.103,s*1.46,.036,.273,.034)
        box(velvet,t,2.125,s*1.467,1.43,.069,.071)
        if(j===0||j===9||j===5){
          for(const d of sides)box(red,t+d*.769,2.265,s*1.444,.051,2.257,.065)
          box(gold,t-.562,1.904,s*1.47,.192,.043,.046)
          box(black,t,.911,s*1.408,1.546,.095,.287)
          sign(3,t,1.627,s*1.443,.933,.429,s)
        }
      }
      for(const d of sides){
        box(black,x+5.944*d,.659,s*1.038,3.43,.285,.391)
        for(const t of sides){
          const X=x+5.944*d+t*1.082
          if(s===1)wheel(X,.501)
          box(iron,X,.498,s*1.19,.45,.414,.164)
          drum(black,2,X,.498,s*1.29,.144,.186,10)
          drum(iron,2,X,.498,s*1.395,.082,.054,8)
        }
      }
    }
  }
  // Feed pipes, injector valves, hoses and handrail sockets. The pipe
  // elbows follow the taper of the barrel and route around the splashers.
  function bend(m,points,r){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    const path=new T.TubeGeometry(curve,points.length*3,r,9,false)
    const attr=path.attributes.position,idx=path.index.array
    const read=j=>[attr.getX(j),attr.getY(j),attr.getZ(j)]
    for(let j=0;j<idx.length;j+=3)tri(m,read(idx[j]),read(idx[j+1]),read(idx[j+2]))
    path.dispose()
  }
  const copper=0x995337
  for(const s of sides){
    // A hot feedwater line climbs into the top-feed casing.
    const path=[[9.22,1.68,1.18],[9.58,1.69,1.18],[9.92,2.15,1.065],[10.31,2.28,1.035],
      [12.81,2.29,1.112],[13.44,2.34,1.126],[13.76,2.62,1.073],[13.89,3.15,.824],[14.01,3.43,.55],[14.03,3.55,.29]]
    bend(copper,path.map(([x,y,z])=>[x,y,z*s]),.051)
    bend(iron,[[8.12,1.652,s*1.201],[8.51,1.66,s*1.174],[8.98,1.97,s*1.035],[9.13,2.194,s*.823]],.093)
    bend(black,[[10.37,2.275,s*1.044],[10.43,2.04,s*1.111],[10.57,1.7,s*1.292],[10.586,.82,s*1.284],[10.624,.46,s*1.10],[10.827,.26,s*.82]],.029)
    bend(brass,[[16.4,3.25,s*.885],[15.91,3.153,s*.847],[15.83,2.976,s*1.023],[15.596,2.899,s*1.077],[14.296,2.899,s*1.031],[14.232,2.77,s*.953]],.028)
    for(const x of [10.54,11.652,12.618,13.22]){
      const z=1.034+(x-10.3)*.031
      drum(brass,0,x,2.289,s*z,.072,.114,10)
      drum(steel,0,x-.052,2.289,s*z,.075,.026,12)
      drum(black,2,x,2.288,s*(z-.083),.053,.205,10)
    }
    for(let j=0;j<10;j++){
      const x=7.95+.88*j
      drum(iron,0,x,2.765,s*1.027,.049,.066,12)
      drum(steel,2,x,2.765,s*1.031,.047,.084,10)
    }
    for(const x of [7.764,9.37,9.75,14.939,16.226]){
      const r=x<9.5?.92:Math.min(1.024,.851+(x-9.21)*.0283)
      for(let j=0;j<21;j++){
        const a=(j/20-.5)*2.79
        const p=t=>[x,H+(r+t)*sin(a),(r+t)*cos(a)*s]
        shaft(iron,p(-.01),p(.023),.019,7)
        shaft(steel,p(.019),p(.027),.012,6)
      }
    }
    // Boiler band tensioners and individual rivets on the running board.
    for(const x of [9.59,10.82,12.34,13.86,15.16,16.38]){
      const r=x===9.59?.95:Math.min(1.036,.89+(x-9.21)*.028)
      box(black,x,H+.135,r*s,.128,.086,.052)
      drum(steel,2,x,H+.135,(r+.024)*s,.024,.05,6)
    }
    for(let j=0;j<57;j++)drum(iron,2,7.323+.201*j,1.437,s*1.361,.015,.028,6)
    for(let j=0;j<28;j++){
      const x=19.824+.216*j
      for(const y of [1.456,2.726])drum(iron,2,x,y,s*1.396,.019,.031,6)
    }
    // Leaf springs and suspension hangers over the leading bogie.
    for(const x of [8.055,9.79,20.62,22.771,24.922]){
      for(let i=0;i<4;i++)box(iron,x,.688+.036*i,s*.942,1.146-i*.192,.028,.142)
      for(const d of sides){
        box(black,x+.58*d,.959,s*.966,.114,.603,.104)
        drum(steel,2,x+.58*d,.721,s*1.023,.045,.044,8)
      }
    }
    // Worn lamp carrying handles, ribbed buffers and flexible brake pipes.
    bend(iron,[[7.387,1.879,s*.946],[7.387,2.073,s*.938],[7.387,2.123,s*1.044],[7.387,2.073,s*1.16],[7.387,1.884,s*1.14]],.014)
    for(let i=0;i<5;i++)drum(iron,0,6.875+.042*i,1.141,s*.857,.138,.019,16)
    for(let j=0;j<6;j++)drum(steel,0,7.046,1.141+.17*sin(tau*j/6),s*.857+.175*cos(tau*j/6),.03,.079,6)
    const brake=[[7.11,1.39,s*.424],[6.914,1.357,s*.424],[6.84,1.195,s*.444],[6.894,.827,s*.521],[7.095,.571,s*.545],[7.23,.595,s*.513]]
    bend(black,brake,.052)
    drum(brass,0,6.989,1.368,s*.424,.068,.121,12)
    for(let j=0;j<8;j++)drum(iron,1,6.861-j*.003,1.022+j*.02,s*(.482-j*.005),.057,.012,12)
    drum(steel,0,7.129,.562,s*.533,.081,.101,8)
    for(let j=0;j<7;j++)drum(iron,0,7.046,.961,s*(.157+j*.171),.021,.052,6)
  }
  // Reinforced lip and raised dogs around the dished smokebox door.
  turn(iron,0,7.484,H,0,[[-.017,.731],[-.017,.764],[.036,.771],[.036,.735]],64)
  for(let j=0;j<12;j++){
    const a=j*tau/12+.09
    const at=r=>[7.458,H+r*sin(a),r*cos(a)]
    shaft(iron,at(.715),at(.859),.033,8)
    drum(steel,0,...at(.787),.037,.094,6)
  }
  // Short ladder and brake handwheel at the cab entrance.
  for(let j=0;j<3;j++){
    const a=tau*j/3
    shaft(iron,[18.51,2.912,.215],[18.51,2.912+.218*sin(a),.215+.218*cos(a)],.013)
  }
  turn(iron,0,18.51,2.912,.215,[[-.017,.201],[-.017,.232],[.017,.232],[.017,.201]],32)
  drum(steel,0,18.723,2.912,.215,.044,.462,12)
  box(black,18.946,3.036,.215,.086,.91,.132)
  for(const s of sides){
    for(let j=0;j<6;j++){
      const x=16.531+j*.481
      drum(steel,2,x,2.449,s*1.354,.017,.042,8)
      drum(steel,2,x,1.61,s*1.354,.017,.042,8)
    }
    bend(copper,[[17.713,3.429,s*.66],[17.775,3.58,s*.796],[17.836,3.65,s*1.014],[18.67,3.65,s*1.058],[18.778,3.583,s*1.136]],.021)
  }
  makeWheels()
  moveGear(0)
  // Two detail levels preserve the wheel spokes and coal silhouette at close range.
  for(const [mats,parent] of [[small,detail],[shell,train]])for(const [mat,buf] of mats){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(buf.p,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(buf.uv,2))
    if(buf.color.length)geo.setAttribute('color',new T.Float32BufferAttribute(buf.color,3))
    geo.computeVertexNormals()
    const mesh=new T.Mesh(geo,mat)
    mesh.castShadow=mesh.receiveShadow=mat===body
    parent.add(mesh)
  }
  const fireplace=new T.PointLight(0xffad4c,2.36,4.5)
  fireplace.position.set(18.48,3.071,.197);train.add(fireplace)
  const steam=vapour(T,train)
  // Station timetable. A full train enters from the east tunnel, brakes
  // over 96 metres, rests for seven seconds and accelerates to the west.
  // At the wrap both complete consists are hidden beyond the portals.
  let epoch=0
  ctx.trainArrival=seconds=>{epoch=seconds}
  const rail={offset:0,speed:0,phase:0,exhaust:0}
  ctx.trainState=rail
  function station(k){
    const f=k-47*Math.floor(k/47)
    if(f<19)return 96*((19-f)/19)**2
    if(f<26)return 0
    return -138*(Math.min(18,f-26)/18)**2
  }
  const special=t=>4.5-1.5*t
  updates.push((t,dt,cam)=>{
    const p=cam.position
    const run=ctx.trainTime!=null?special:station
    const time=ctx.trainTime??(ctx.riding?(ctx.rideTime-95+14):(ctx.rideTime??t)-epoch+14)
    const offset=run(time),next=run(time+.003)
    train.position.x=offset
    const range=Math.hypot(p.z-427,p.y-34,Math.max(0,Math.abs(p.x-offset-42)-36))
    train.visible=range<525&&offset>-135&&offset<94.5
    detail.visible=range<111
    rail.offset=offset
    rail.speed=Math.max(0,(offset-next)/.003)
    rail.phase=-offset/.905-1.04
    rail.exhaust=.5+.5*cos(4*rail.phase)
    if(!train.visible)return
    moveGear(offset)
    const chimney=8.33+offset
    fireplace.intensity=(2.61+.29*sin(t*18.21)+.4*cos(t*6.8))*T.MathUtils.smoothstep(chimney,-70,-65)
    fireplace.visible=chimney<92&&chimney>-66
    steam.clock.value=time%8192
    steam.dusk.value=ctx.atmosphere?.night.value??1
    steam.speed.value=rail.speed
    steam.x.value=offset
    for(let i=0;i<=36;i++){
      const back=run(time-i*.25)
      steam.trail.value[i]=back>=offset?back-offset:0
    }
  })

}

function paint(T,random){
  const c=document.createElement('canvas');c.width=c.height=2048
  const g=c.getContext('2d'),tau=2*Math.PI
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8
  const brass='#e5ab53',shine='#ffdb94',coal='#201b1c',red='#8b161c'
  const fill=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
  const oval=(color,x,y,r,h)=>{g.fillStyle=color;g.beginPath();g.ellipse(x,y,r,h,0,0,tau);g.fill()}
  const text=(color,string,x,y,size)=>{
    g.font='bold '+size+'px Georgia,serif';g.textAlign='center';g.fillStyle=color;g.fillText(string,x,y)
  }
  for(let i=0;i<8;i++){
    g.save();g.translate(1024*(i%2),512*Math.floor(i/2))
    if(i===0){
      g.translate(512,745)
      for(const [r,R,a,color] of [[727,519,.755,coal],[717,530,.738,brass],[708,540,.723,red],[688,558,.697,shine],[683,563,.69,red]]){
        g.beginPath();g.arc(0,0,r,-Math.PI/2-a,-Math.PI/2+a)
        g.arc(0,0,R,-Math.PI/2+a,-Math.PI/2-a,true);g.closePath()
        g.fillStyle=color;g.fill()
      }
      const name='HOGWARTS EXPRESS'
      for(let j=0;j<name.length;j++){
        g.save();g.rotate((j-7.5)*.081)
        text('#4a0f14',name[j],2,-593,63)
        text('#ffe2a1',name[j],0,-597,63)
        g.restore()
      }
      for(const d of [-1,1]){
        g.save();g.rotate(d*.663)
        for(const y of [-660,-578])oval(brass,0,y,9,9)
        g.restore()
      }
    }else if(i<3){
      fill(coal,18,27,988,458)
      fill(brass,35,44,954,424)
      fill(i===1?coal:red,52,61,920,390)
      text('#fff1ca','5972',514,362,307)
      for(const x of [74,950])for(const y of [85,426])oval(shine,x,y,12,12)
    }else if(i===3){
      // Raised gilt railway cartouche with a quartered heraldic shield.
      for(const d of [-1,1]){
        g.save();g.translate(512,248);g.scale(d,1)
        for(let j=0;j<7;j++){
          g.fillStyle=j%2?brass:shine;g.beginPath()
          g.moveTo(106,-82+j*28);g.quadraticCurveTo(285,-78+j*28,456-j*35,-169+j*51)
          g.quadraticCurveTo(371-j*27,-49+j*28,138,-41+j*26);g.fill()
        }
        g.restore()
      }
      oval(coal,512,248,223,225);oval(brass,512,248,213,214)
      oval(coal,512,248,203,204);oval(red,512,248,185,186)
      for(let j=0;j<40;j++){
        const t=tau*j/40
        oval(shine,512+194*Math.cos(t),248+194*Math.sin(t),4,4)
      }
      g.save();g.beginPath()
      g.moveTo(377,143);g.lineTo(512,99);g.lineTo(647,143);g.quadraticCurveTo(643,340,512,411)
      g.quadraticCurveTo(381,340,377,143);g.closePath();g.lineWidth=18;g.strokeStyle=shine;g.stroke()
      g.clip()
      fill('#a4201e',377,105,135,143);fill('#164d39',512,105,135,143)
      fill('#28477a',377,248,135,166);fill('#bf922e',512,248,135,166)
      fill(brass,507,88,10,320);fill(brass,367,243,299,10)
      for(let k=0;k<90;k++){const x=381+random()*262,y=110+random()*280;oval(brass,x,y,1+random()*4,2)}
      text(coal,'H',512,316,201);text('#ffe292','H',508,309,197)
      g.restore()
    }else{
      const sky=g.createLinearGradient(0,0,0,512)
      sky.addColorStop(0,'#3d2620');sky.addColorStop(.42,i===6?'#967653':'#ffba5c')
      sky.addColorStop(.73,i===6?'#6a5546':'#ffdc99');sky.addColorStop(1,'#85523e')
      g.fillStyle=sky;g.fillRect(0,0,1024,512)
      for(const x of [195,523,835]){
        fill('#815630',x-7,0,14,145);oval('#fff2ad',x,151,81,28)
        oval('#ffedbc',x,163,51,31)
      }
      for(let x=0;x<1024;x+=117)fill('#67453255',x,186,8,326)
      for(let j=0;j<6;j++)fill('#281c1abb',j*183,393+random()*56,146,125)
      const blind=i===4?39:i===6?379:i===5?133:204
      fill('#805638',0,0,1024,blind)
      for(let j=0;j<blind;j+=11)fill('#563932',0,j,1024,3)
      fill(brass,0,blind,1024,7)
      for(const d of [0,1]){
        g.save();g.translate(d*1024,0);g.scale(1-d*2,1)
        const w=102+random()*171
        for(let k=0;k<21;k++){
          g.fillStyle=['#431922','#762229','#8b2e22','#5f1c20'][k%4];g.beginPath()
          const r=w*(1-k/21)
          g.moveTo(0,0);g.lineTo(r,0);g.bezierCurveTo(r,126,r*.25,307,r*.62,512)
          g.lineTo(0,512);g.fill()
        }
        g.restore()
      }
      for(let j=0;j<1400;j++)fill('#fcf1dd2b',random()*1024,random()*512,1+random()*2,1+random()**5*32)
    }
    g.restore()
  }
  return new T.MeshBasicMaterial({map:texture,color:new T.Color(1.26,1.07,.92),alphaTest:.47})
}

function vapour(T,train){
  const pos=[],uv=[],time=[],indices=[]
  const sims=[[8.33,4.16,0,0,116],[8.68,.736,-1.217,1,28],[8.68,.736,1.217,2,28],[14.03,4.16,0,3,21]]
  for(const [x,y,z,id,count] of sims)for(let k=0;k<count;k++){
    const i=pos.length/3
    for(let n=0;n<4;n++){
      pos.push(x,y,z);uv.push(n===0||n===3?-1:1,n<2?-1:1)
      time.push(id,k/count,k*4.16+id*2.3)
    }
    indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('phase',new T.Float32BufferAttribute(time,3));g.setIndex(indices)
  const uniforms={clock:{value:0},dusk:{value:1},speed:{value:0},x:{value:0},trail:{value:new Float32Array(37)}}
  const m=new T.ShaderMaterial({
    depthWrite:false,transparent:true,uniforms,
    vertexShader:`
      attribute vec3 phase;
      uniform float clock,speed,x,trail[37];
      varying vec2 q;
      varying float density,spin,stack;
      void main(){
       float id=phase.x;
       float age=fract(phase.y+clock*(id==0.?.118:id==3.?.48:.346));
       float eddy=cos(clock*.9+phase.z+age*9.);
       vec3 p=position;
       float width,d;
       float elapsed=age/(id==0.?.118:id==3.?.48:.346);
       float trailTime=elapsed*4.;
       int k=int(trailTime);
       float travelled=mix(trail[k],trail[k+1],fract(trailTime));
       float crank=-(x+travelled)/.905-1.04;
       float driving=smoothstep(.035,.96,speed);
       float pulse=pow(.5+.5*cos(4.*crank),3.);
       float force=driving*pulse;
       stack=float(id==0.);
       // Steam was emitted up the line. Reconstruct its release point
       // from the timetable, then advect it with the prevailing wind.
       p.x+=travelled*smoothstep(0.,.52,elapsed);
       
       if(id==0.){
         p+=vec3(13.*age*age+age*eddy*1.14,age*(15.-age*6.)+age*eddy*.71,age*2.7+sin(phase.z+age*4.)*age);
         p.y+=age*(1.-age)*force*3.;
         width=.291+age*(3.37+.71*eddy)+.18*force;
         d=.128+.041*cos((age-clock*.118)*24.)+.42*force;
       }else if(id==3.){
         p+=vec3(age*age*1.4,age*2.67,age*eddy*.17);
         width=.089+age*.71;
         d=.21*pow(.5+.5*cos(clock*1.78-age),3.);
       }else{
         p+=vec3(age*1.9+eddy*age*.7,age*age*1.2+.21*age*eddy,(id==1.?-1.:1.)*age*1.34);
         width=.13+age*(.96+.27*eddy);
         d=.064+.18*pow(.5+.5*sin(clock*1.58-age*3.9),4.)+.31*driving*pow(.5+.5*cos(2.*crank+id*3.1416),4.);
       }
       vec4 pView=modelViewMatrix*vec4(p,1.);
       pView.xy+=uv*width;
       gl_Position=projectionMatrix*pView;
       q=uv;spin=phase.z+clock*.4+age*3.;
       density=d*(1.-smoothstep(.08,1.,age))*smoothstep(.0,.024,age)*smoothstep(.45,2.2,-pView.z)
          *smoothstep(-57.,-52.,p.x+x)*(1.-smoothstep(96.,101.,p.x+x));
      }`,
    fragmentShader:`
      uniform float dusk;
      varying vec2 q;
      varying float density,spin,stack;
      float hash(vec2 p){
        vec3 a=fract(vec3(p.xyx)*vec3(.103,.093,.097));
        a+=dot(a,a.yzx+32.6);return fract((a.x+a.y)*a.z);
      }
      float noise(vec2 p){
        vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(a),hash(a+vec2(1.,0.)),f.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),f.x),f.y);
      }
      void main(){
        vec2 p=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*q;
        float n=noise(p*2.98+spin*.18)*.48+noise(p*6.3)*.3+noise(p*15.13)*.15+noise(p*42.)*.07;
        float alpha=density*smoothstep(.1,.85,n)*(1.-smoothstep(.12,.63+.45*n,length(q)));
        vec3 col=mix(vec3(.71,.69,.65),vec3(.145,.183,.24),dusk);
        gl_FragColor=vec4(col*(.67+.6*n+.36*q.y)*mix(1.31,.76,stack),alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.name='Steam • chimney, valve and drain cocks'
  train.add(mesh)
  return uniforms
}
