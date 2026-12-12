// Local origin is the hand grip, aimed down -Z. The timber, gold wire,
// raised leather binding and ferrules all share the same bent centre line.
export function makeBroom(T){
  const root=new T.Group()
  root.name='Meridian • ash and walnut flying broom'
  const {sin,cos,PI,exp,abs,pow}=Math, tau=PI*2
  let seed=35162
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function texture(type){
    const c=document.createElement('canvas'),w=512,h=type===0?1024:512
    c.width=w;c.height=h
    const g=c.getContext('2d'),img=g.createImageData(w,h),a=img.data
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const u=tau*i/w,v=tau*j/h,k=(j*w+i)*4
      let d=0
      if(type===0){
        const K=sin(u*2+.7)
        const knot=exp(-51*K*K-5.5*pow(sin(v+1.2),2))
        const p=u+.024*sin(v*2+sin(u*3))+.078*sin(v+5*u)+.006*cos(16*u+v)+.17*knot*K
        const fibres=sin(p*79+.55*sin(5*v+u))+sin(p*173+1.7*sin(3*v)+.63*sin(7*v))
        d=162+22*sin(9*p)+28*sin(16*p+2.8*sin(4*p))+15*fibres+34*(random()-.5)-57*knot
      }else if(type===1){
        const patches=.56*sin(11*u+.8*sin(v*14))+.34*cos(11*v+cos(u*7))+.1*sin(21*v+3*u)
        d=185+28*patches+78*(random()-.5)-29*pow(abs(sin(27*u+sin(22*v))),10)
      }else{
        const pits=pow(.25*(sin(10*u+3*sin(3*v))+sin(13*v+cos(3*u))+2.),7)
        d=216-98*pits+41*(random()-.5)+9*sin(154*v+u)
      }
      a[k]=d+6;a[k+1]=d;a[k+2]=d-8;a[k+3]=255
    }
    g.putImageData(img,0,0)
    for(let k=0;k<2700;k++){
      g.fillStyle=k%2?'#2018073a':'#faf2c02b'
      const wide=type===2
      g.fillRect(random()*w,random()*h,wide?random()*85:1.4,wide?.9:random()*(type===0?95:8))
    }
    // Split fibres show a pale lip above a darker nick. The broken streaks
    // follow timber grain, leather grit and the circumferential turn of a file.
    for(let i=0;i<74;i++){
      const x=random()*w,y=random()*h
      const angle=[PI*.47,PI*random(),.03][type]+(random()-.5)*.6
      const len=4+random()**2*[122,63,91][type],width=.45+random()*2.9
      for(let j=0;j<4;j++){
        const offset=(j-2)*(1+random()*3)
        for(let d=0;d<len;d++){
          if(random()<.24)continue
          const u=x+d*cos(angle)-offset*sin(angle)
          const v=y+d*sin(angle)+offset*cos(angle)
          const r=width*(1-d/len)*(.35+random())
          g.fillStyle=type===2?'#26332c53':'#140c0a6c'
          g.fillRect(u,v,r+.72,r+.55)
          g.fillStyle=type===1?'#ffdfac99':'#fff9c072'
          g.fillRect(u+.81*cos(angle+1.5),v+1.35*sin(angle+1.5),r,r)
        }
      }
    }
    const m=new T.CanvasTexture(c)
    m.colorSpace=T.SRGBColorSpace;m.anisotropy=8
    m.wrapS=m.wrapT=T.RepeatWrapping
    return m
  }
  const figure=texture(0),hide=texture(1),hammer=texture(2)
  function mat(name,color,map,roughness,metalness,bumpScale,emissive){
    return new T.MeshStandardMaterial({name,color,map,bumpMap:map,bumpScale,roughness,metalness,emissiveMap:map,emissive})
  }
  const wood=mat('Polished walnut',0xac673c,figure,.31,.04,.00027,0x513423)
  const leather=mat('Oxhide wrapping',0x654839,hide,.66,0,.00048,0x281d15)
  const gold=mat('Burnished brass',0xffce80,hammer,.29,.68,.00024,0x88603b)
  const bronze=mat('Patinated bronze',0x866842,hammer,.32,.63,.00048,0x32291c)
  const twig=mat('Chestnut twigs',0x977556,figure,.77,.0,.00041,0x2a1f13)
  const linen=mat('Waxed linen',0xb4915b,hide,.9,.01,.00011,0x352719)
  // A soft cool sky strip and lower amber bounce on the two curved metals.
  for(const m of [gold,bronze]){
    m.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 broomR=reflect(-normalize(vViewPosition),normal);
        vec3 broomSky=vec3(.54,.75,1.)*pow(max(.0,1.-abs(broomR.y-.46)),9.);
        vec3 broomKey=vec3(1.,.86,.49)*pow(max(.0,1.-abs(broomR.x+.5)),11.);
        outgoingLight+=(broomSky+broomKey)*diffuseColor.rgb*.93;
        #include <opaque_fragment>`)
    }
  }
  // Polish is local to the path of a glove, with a dark seam where adjacent
  // folds trap dirt. On collars the high edges stay bright and the waist ages.
  for(const m of [wood,leather,gold,bronze]){
    const original=m.onBeforeCompile
    const brass=m===gold||m===bronze
    m.customProgramCacheKey=()=>m.name+' • rubbed'
    m.onBeforeCompile=shader=>{
      original.call(m,shader)
      shader.vertexShader='attribute float rubbed;varying float abrasion;\n'+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\n abrasion=rubbed;')
      shader.fragmentShader='varying float abrasion;\n'+shader.fragmentShader
        .replace('#include <roughnessmap_fragment>',`
          #include <roughnessmap_fragment>
          float wBroom=clamp(abrasion,0.,1.);
          ${brass?`
            diffuseColor.rgb*=mix(vec3(.39,.59,.55),vec3(1.19,1.13,1.07),wBroom);
            roughnessFactor=mix(.55,.245,wBroom);
          `:m===leather?`
            diffuseColor.rgb*=mix(vec3(.68,.68,.64),vec3(2.12,2.05,1.87),wBroom);
            roughnessFactor=mix(.78,.45,wBroom);
          `:`
            diffuseColor.rgb*=mix(vec3(.81,.86,.92),vec3(1.74,1.96,2.21),wBroom);
            roughnessFactor=mix(.218,.46,wBroom);
          `}
        `)
    }
  }
  // Clear lacquer returns a long skylight reflection along the grain. A
  // few rubbed patches interrupt it where the timber has become dull.
  const finish=wood.onBeforeCompile
  wood.onBeforeCompile=shader=>{
    finish(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 reflected=reflect(-normalize(vViewPosition),normal);
      float ribbon=pow(max(0.,1.-abs(reflected.x+.31)),9.);
      float hem=pow(max(0.,1.-abs(reflected.x-.72)),24.);
      outgoingLight+=vec3(.265,.31,.362)*(ribbon+.52*hem)*(1.-.83*wBroom)*max(normal.y,0.);
      #include <opaque_fragment>`)
  }
  const buckets=new Map()
  function surface(m,u,v,point){
    if(!buckets.has(m))buckets.set(m,{p:[],uv:[],index:[],wear:[]})
    const b=buckets.get(m),start=b.p.length/3
    for(let j=0;j<=v;j++)for(let i=0;i<=u;i++){
      const [x,y,z,a=i/u,h=j/v,age=.48]=point(i/u,j/v,j)
      b.p.push(x,y,z);b.uv.push(a,h)
      b.wear.push(age)
      if(i*j){
        const k=start+j*(u+1)+i
        b.index.push(k-u-2,k-1,k,k-u-2,k,k-u-1)
      }
    }
  }
  function smooth(t){return t<=0?0:t>=1?1:t*t*(3-2*t)}
  const rise=z=>.024*smooth((-z-.35)/.44)-.045*smooth((z-.58)/.4)
  const radius=z=>.021+.004*smooth((-z-.27)/.13)-.010*smooth((-z-.43)/.39)
  const radial=(a,r,z)=>[sin(a)*r,r*cos(a)+rise(z),z]
  function profile(m,path,n=48){
    const first=path[0][0]
    surface(m,n,path.length-1,(u,v,j)=>{
      const [z,r]=path[j]
      const fleck=.14*sin(38*u+z*133)+.17*cos(171*u+z*211)+.06*sin(u*264)
      const polish=m===gold?.62+.34*abs(2*v-1)+fleck:m===bronze?.24+fleck:.08
      return [...radial(u*tau,r,z),u,(z-first)*4,polish]
    })
  }
  surface(wood,64,158,(u,v)=>{
    const z=-.818+v*1.766,t=u*tau
    const r=radius(z)+.00035*sin(5*t+z*16)+.00023*sin(13*t+z*17)
    const scraped=exp(-((z+.368)**2)/.0052)*(.5+.39*cos(4*t+.71))+exp(-((z+.68)**2)/.0016)*.57
    const age=scraped*pow(.5+.5*sin(14*t+21*z)*cos(z*127-7*t),2)
    return [...radial(t,r,z),u,z*1.42,.17+age]
  })
  function band(z,r,b,m=gold){
    profile(m,[[z-b,r-.003],[z-b,r-.001],[z-b+.001,r],[z+b-.001,r],[z+b,r-.001],[z+b,r-.003]])
  }
  // Rounded timber nose with a fine bronze end pin.
  profile(wood,[[-.831,0],[-.830,.006],[-.827,.011],[-.823,.014],[-.818,.0152]])
  profile(bronze,[[-.833,0],[-.832,.004],[-.830,.006]])
  // A turned antique brass ferrule and inset fillets. The inlaid lobes sit
  // flush against the wood as the ferrule tapers down to the right thumb.
  const z0=-.277
  profile(gold,[[z0-.036,.023],[z0-.033,.0247],[z0-.029,.025],[z0+.018,.0237],[z0+.023,.022]])
  for(const [z,r,w] of [[-.322,.0243,.001],[-.309,.026,.003],[-.299,.0254,.0017],[-.261,.025,.0025],[-.105,.022,.002],[.206,.022,.004]]){
    band(z,r,w)
  }
  for(const z of [-.304,-.295,-.268])band(z,.02525,.00082,bronze)
  for(const s of [-1,1]){
    surface(gold,18,12,(u,v)=>{
      const a=(u-.5)*.48+s*.69
      const z=-.261+.052*v*(.63+.37*Math.sqrt(Math.max(0,1-(2*u-1)**2)))
      const r=.0226-.0013*v+.0007*sin(u*PI)
      return [...radial(a,r,z),u,v,.46+.43*Math.abs(2*u-1)]
    })
  }
  function cuff(z,r,w){
    band(z,r+.001,w,bronze)
    for(const side of [-1,1])band(z+side*w,r+.004,.0046)
  }
  // Bundled twigs under the two rear collars, flaring and sweeping to a point.
  for(let k=0;k<114;k++){
    const angle=k*2.39996,s=.85+random()*.31,h=1.33+random()*.267
    const flex=random()*.045-.022,phase=random()*4.5,spread=Math.sqrt(random())
    surface(k%3?twig:wood,5,10,(u,v)=>{
      const a=u*tau,z=.731+(h-.731)*v,theta=angle+v*.22
      const r=spread*(.043+.097*sin(v*PI)**1.7),size=.009*s*(1-v*.999)
      return [sin(theta)*r+sin(a)*size,cos(theta)*r+rise(z)+cos(a)*size-.109*v*v+v*flex+.004*sin(phase+v*10),z,u,v]
    })
  }
  cuff(.772,.057,.029)
  cuff(.902,.103,.016)
  for(const [m,b] of buckets){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(b.p,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2))
    if(m===wood||m===leather||m===gold||m===bronze)g.setAttribute('rubbed',new T.Float32BufferAttribute(b.wear,1))
    g.setIndex(b.index)
    g.computeVertexNormals()
    const mesh=new T.Mesh(g,m)
    mesh.name=m.name
    root.add(mesh)
  }
  return root
}
