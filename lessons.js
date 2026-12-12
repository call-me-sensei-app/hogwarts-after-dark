import {liveGlass} from './windows.js'
import {clearLeads} from './tracery.js'
import {buildDivination} from './divination.js'
import {ageOak, metalwork} from './artisan.js'

// Classroom interiors in metres. +Z is the vestibule. Furniture sits clear of
// the central visitor's aisle and the last 2.2 metres belong to the entrance.
export function build(ctx){
  const {THREE:T,scene,materials,updates,rect,circle}=ctx
  const section=ctx.variant??0
  const [potions,charms,divination,green]=[0,1,2,3].map(i=>section===i)
  let seed=732193+section*11423
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const {sin,cos,PI,abs,pow,max,min}=Math,tau=2*PI
  const pick=a=>a[Math.floor(rnd()*a.length)],side=[-1,1]
  const V=(...a)=>new T.Vector3(...a),vUp=V(0,1,0)
  const solid=(color,p={})=>new T.MeshStandardMaterial({color,roughness:.76,...p})
  const basic=(color,p={})=>new T.MeshBasicMaterial({color,...p})
  const stone=materials.stone.clone(),pale=materials.trim.clone(),floor=materials.stone.clone()
  stone.color.set([0x807c73,0xc4ad8f,0x997c6b,0x757966][section])
  pale.color.set([0xaaa495,0xdacbb2,0xac8a67,0xa59f87][section])
  floor.color.set([0x676866,0x9b8e79,0x7c6150,0x848875][section])
  floor.roughness=potions?.44:.71
  const oak=solid(0x86735a),ebony=solid(0x443d35),cedar=solid(0xad936e)
  ageOak(oak,ebony,cedar)
  const iron=solid(0x3a4143,{metalness:.52}),gilt=solid(0xe4bd75,{metalness:.44,emissive:0x20170b})
  const copper=solid(0xad744b,{metalness:.54}),lead=solid(0x646d68,{metalness:.38})
  metalwork(gilt,copper,lead,iron)
  const textured=[stone,pale,floor,oak,ebony,cedar,iron,gilt,copper,lead]
  // Use metric UVs, varied by object, on ashlar, boards and metal flanges.
  // Rotated instances have the same scale as horizontal boards.
  for(const m of textured){
    m.customProgramCacheKey=()=> m.metalness>.3?'lessons-patina':'lessons-metric'
    m.onBeforeCompile=s=>{
      s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        #if defined(USE_INSTANCING) && defined(USE_MAP)
          vec3 ext=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
          vec2 span=abs(normal.y)>.7?ext.xz:(abs(normal.x)>.7?ext.zy:ext.xy);
          vec2 board=uv*span+mod(vec2(float(gl_InstanceID)*.737,float(gl_InstanceID)*.19),4.);
          vMapUv=(mapTransform*vec3(board,1.)).xy;
          #ifdef USE_BUMPMAP
            vBumpMapUv=(bumpMapTransform*vec3(board,1.)).xy;
          #endif
          #ifdef USE_ROUGHNESSMAP
            vRoughnessMapUv=(roughnessMapTransform*vec3(board,1.)).xy;
          #endif
        #endif
      `)
      if(m.metalness>.3){
        // Expose bare metal on the high points and gather dark salts in
        // uneven patches following the pre-existing oxidised bronze map.
        s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
          #include <map_fragment>
          #ifdef USE_MAP
            vec3 alloy=texture2D(map,vMapUv).rgb;
            float tarnish=smoothstep(.02,.21,alloy.g-alloy.r);
            float scratchWear=smoothstep(.59,.88,alloy.r);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.034,.119,.107),.76*tarnish);
            diffuseColor.rgb+=vec3(.19,.151,.097)*scratchWear;
          #endif
        `)
      }
    }
  }
  const ivory=solid(0xe7cf9d,{emissive:0x21170b}),ink=solid(0x201d21)
  const glaze=solid(0xfff6df,{roughness:.24}),linen=solid(0xa69b81)
  const brassWire=solid(0xc28f51,{metalness:.32,roughness:.38})
  const flame=basic(new T.Color(5.1,2.41,.57)),ember=basic(new T.Color(2.4,.61,.094))
  const items=new Map(),tick=[]
  const boxGeo=new T.BoxGeometry(),plane=new T.PlaneGeometry(),tube=new T.CylinderGeometry(1,1,1,12)
  const cone=new T.CylinderGeometry(.012,1,1,9),orb=new T.SphereGeometry(1,14,9),pip=new T.SphereGeometry(1,8,6)
  const bowl=new T.CylinderGeometry(1,.6,1,16,1,true),lip=new T.TorusGeometry(1,.069,6,28),ring=new T.TorusGeometry(1,.028,5,40)
  const scratch=new T.Object3D(),along=V(),direction=new T.Quaternion()
  function put(m,g,x,y,z,w,h,d,ax=0,ay=0,az=0,tint=null){
    const key=m.id+' '+g.id
    if(!items.has(key))items.set(key,{m,g,matrices:[],colors:[]})
    const B=items.get(key)
    scratch.position.set(x,y,z);scratch.scale.set(w,h,d)
    if(ax.isQuaternion)scratch.quaternion.copy(ax)
    else scratch.rotation.set(ax,ay,az,'YXZ')
    scratch.updateMatrix()
    B.matrices.push(scratch.matrix.clone())
    const c=tint?new T.Color(tint):new T.Color()
    if(textured.includes(m))c.multiplyScalar(.73+.29*rnd())
    B.colors.push(c)
  }
  const box=(m,...a)=>put(m,boxGeo,...a)
  const cyl=(m,x,y,z,r,h,...a)=>put(m,tube,x,y,z,r,h,r,...a)
  const ball=(m,x,y,z,r,b=r,c=r)=>put(m,pip,x,y,z,r,b,c)
  const band=(m,x,y,z,r,thin=false)=>put(m,thin?ring:lip,x,y,z,r,r,r,PI/2)
  function bar(m,a,b,r,square=false){
    along.subVectors(b,a)
    const len=along.length()
    direction.setFromUnitVectors(vUp,along.normalize())
    put(m,square?boxGeo:tube,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,r,len+.002,r,direction)
  }
  function flush(){
    for(const {m,g,matrices,colors} of items.values()){
      const mesh=new T.InstancedMesh(g,m,matrices.length)
      matrices.forEach((mat,i)=>{mesh.setMatrixAt(i,mat);mesh.setColorAt(i,colors[i])})
      mesh.name='Classroom · '+['Apothecary','Incantations','Tea leaves','Greenhouse'][section]
      scene.add(mesh)
    }
  }
  function painted(w,h,draw){
    const canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    const g=canvas.getContext('2d')
    draw(g,w,h)
    const result=new T.CanvasTexture(canvas)
    result.colorSpace=T.SRGBColorSpace;result.anisotropy=4
    return result
  }
  function grain(g,w,h,n){
    for(let i=0;i<n;i++){
      g.fillStyle=i%2?'#fff9cd2a':'#08071030'
      g.fillRect(rnd()*w,rnd()*h,.25+3*rnd(),.5+3*rnd())
    }
  }
  // Four different faces per sheet, sampled by instance. Keep a narrow gutter
  // around each face so a minified fleck cannot bleed onto the next binding.
  function sheet(size,paint,opt={}){
    const map=painted(size*2,size*2,g=>{
      for(let j=0;j<4;j++){
        g.save();g.translate(j%2*size,(j>>1)*size)
        g.scale(size/512,size/512);g.beginPath();g.rect(0,0,512,512);g.clip()
        paint(g,j);g.restore()
      }
    })
    const m=solid(0xffffff,{map,...opt})
    m.customProgramCacheKey=()=> 'lessons-quarter-sheet'
    m.onBeforeCompile=s=>{
      s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        #ifdef USE_INSTANCING
          vec2 tile=vec2(float(gl_InstanceID%2),float(1-(gl_InstanceID/2)%2));
          vMapUv=.5*(tile+.004+.992*uv);
          #ifdef USE_BUMPMAP
            vBumpMapUv=vMapUv;
          #endif
        #endif
      `)
    }
    return m
  }
  function scar(g,x,y,len,angle,w,a=.57){
    g.save();g.translate(x,y);g.rotate(angle);g.globalAlpha=a
    for(const pass of [0,1]){
      g.fillStyle=pass?'#140f0b':'#ffdfa4'
      g.beginPath();g.moveTo(0,0)
      g.lineTo(len*.27,w*.47);g.lineTo(len*.8,w*.39)
      g.lineTo(len,0);g.lineTo(len*.42,-w*.55);g.fill()
      g.translate(0,-w*.58)
    }
    g.restore()
  }
  function splatter(g,x,y,r,color,n=36){
    g.fillStyle=color
    for(let j=0;j<n;j++){
      const u=tau*rnd(),d=r*2.31*rnd()**2
      g.beginPath();g.arc(x+cos(u)*d,y+sin(u)*d,r*(.029+.32*rnd()**3)/(1+4*d/r),0,tau);g.fill()
    }
  }
  function tide(g,x,y,r,opacity){
    g.save();g.translate(x,y)
    for(let i=0;i<26;i++){
      g.globalAlpha=opacity*(.18+rnd()*.47)
      g.strokeStyle=i%4?'#2a170f':'#dbc7a1';g.lineWidth=.9+5*rnd()
      const a=tau*rnd()
      g.beginPath();g.arc(0,0,r+rnd()*4-2,a,a+rnd()*3.1);g.stroke()
    }
    g.restore()
  }
  function abrade(g,depth,light){
    for(let s=0;s<4;s++){
      g.rotate(PI/2);g.translate(0,-512)
      for(let k=0;k<17;k++){
        const x=rnd()*512,R=depth*(.13+rnd())
        g.fillStyle=light
        g.beginPath();g.moveTo(x-R*2,0)
        for(let j=0;j<=16;j++)g.lineTo(x+R*(j/4-2),R*rnd()*.69*sin(j*PI/16))
        g.lineTo(x+2*R,0);g.fill()
        for(let j=0;j<11;j++)g.fillRect(x+(rnd()-.5)*R*3.65,rnd()*R,.7+3.4*rnd(),.8+1.3*rnd())
      }
    }
  }
  const fade=painted(96,96,g=>{
    const a=g.createRadialGradient(48,48,0,48,48,47)
    for(const [i,c] of [[0,'#ffffffff'],[.21,'#ffffffc1'],[.58,'#ffffff39'],[1,'#ffffff00']])a.addColorStop(i,c)
    g.fillStyle=a;g.fillRect(0,0,96,96)
  })
  const shadow=basic(0x090705,{map:fade,transparent:true,depthWrite:false,opacity:.77})
  const stain=basic(0x110e09,{map:fade,transparent:true,depthWrite:false,opacity:.26})
  function contact(x,y,z,w,d,m=shadow){put(m,plane,x,y+.006,z,w,d,1,-PI/2)}
  const glow=basic(new T.Color(1.34,.65,.14),{map:fade,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.35,side:T.DoubleSide})
  function candle(x,y,z,h=.32,r=.043,burning=true){
    cyl(gilt,x,y+.034,z,r*2.45,.068)
    cyl(ivory,x,y+.049+h*.5,z,r,h)
    band(ivory,x,y+.049+h,z,r)
    for(let k=0;k<4;k++){
      const a=rnd()*tau
      const len=min(h*.66,r*(.48+3*rnd()))
      ball(ivory,x+r*cos(a),y+.04+h-len*.5,z+r*sin(a),r*.19,len*.54,r*.2)
      ball(ivory,x+r*cos(a),y+.045+h-len,z+r*sin(a),r*.23,r*.38,r*.25)
      if(y<1.2)ball(ivory,x+1.96*r*cos(a),y+.009,z+1.92*r*sin(a),r*(.53+rnd()),.013,r*(.37+rnd()))
    }
    const t=y+h+.081
    cyl(ink,x,t-.019,z,.005,.048)
    if(!burning)return
    ball(flame,x,t+.047,z,r*.68,.064,r*.68)
    put(flame,cone,x,t+.128,z,r*.51,.121,r*.51,0,0,.088)
    const halo=.47+.167*cos(x*6.87+z*7.12)+h*.47
    put(glow,plane,x,t+.089,z,halo,halo,1)
    put(glow,plane,x,t+.089,z,halo,halo,1,0,PI/2)
  }
  function light(x,y,z,color,power,radius,f=.035){
    const light=new T.PointLight(color,power,radius,1.88)
    light.position.set(x,y,z);scene.add(light)
    const phase=2*PI*rnd()
    tick.push(t=>{light.intensity=power*(1+f*(sin(t*6.9+phase)+.56*sin(t*14+phase)))})
  }
  function chandelier(x,y,z,r){
    cyl(iron,x,(y+9)/2,z,.019,9-y)
    band(iron,x,y,z,r)
    band(gilt,x,y+.048,z,r,true)
    band(gilt,x,y-.043,z,r,true)
    for(let i=0;i<8;i++){
      const a=i*tau/8
      const X=x+r*cos(a),Z=z+r*sin(a)
      if(i%2===0)bar(iron,V(X,y,Z),V(x,y+1.04,z),.014)
      const spent=z<0?(i===1||i===2||i===3||i===6):i===5
      candle(X,y+.025,Z,(spent?.047:.132)+rnd()*(spent?.103:.299),.043,!spent)
    }
    ball(gilt,x,y+.89,z,.111,.21,.111)
  }
  // Only glass surface detail belongs on the pane. The world-space view
  // is rendered once per frame even when several windows are in shot.
  const glazing=painted(768,1024,(g,w,h)=>{
    if(green){
      g.fillStyle='#f6fdf6';g.fillRect(0,0,w,h)
    }else clearLeads(g,w,h,91,795,434+section)
    g.lineWidth=green?6:9;g.strokeStyle='#171c1c'
    for(let j=1;j<3;j++){
      g.beginPath();g.moveTo(256*j,0);g.lineTo(256*j,h);g.stroke()
    }
    for(let j=0;j<7;j++){
      g.beginPath();g.moveTo(0,170*j);g.lineTo(w,170*j);g.stroke()
    }
    for(let i=0;i<812;i++){
      const x=rnd()*w,y=rnd()*h
      g.fillStyle='#8279670c';g.fillRect(x,y,.4+rnd()*3,rnd()*116)
    }
  })
  const window=liveGlass(basic(0xffffff,{map:glazing,side:T.DoubleSide}),'suite')
  const roofGlass=green?liveGlass(basic(0xffffff,{map:painted(256,512,(g,w,h)=>{
    g.fillStyle='#e4ecea';g.fillRect(0,0,w,h)
    for(let i=0;i<280;i++){
      const x=rnd()*w,y=rnd()*h
      g.fillStyle='#82918820';g.fillRect(x,y,rnd()*42,rnd()*3)
      g.fillStyle='#f6fdfc88';g.fillRect(x,y,1,3)
    }
    g.fillStyle='#212d30';g.fillRect(0,0,w,3);g.fillRect(0,h/2,w,3)
    grain(g,w,h,14581)
  }),side:T.DoubleSide}),'suite'):stone
  const panel=green?lead:pale
  const pane=(x,y,z,w,h,turn=0)=>put(window,plane,x,y,z,w,h,1,0,turn)
  // A broad nave and five bays. Rib heights, returns, columns and capitals
  // all follow the same span to keep the vault connected at the springers.
  const rise=green?5.48:potions?3.8:5.03
  box(ink,0,-.11,0,14.24,.18,20.24)
  for(let j=0;j<20;j++)for(let i=0;i<14;i++){
    const x=i-6.5,z=j-9.5
    box(floor,x,-.042-rnd()*.007,z,.989,.084,.989)
    if(rnd()<.31)contact(x,.003,z,.55+rnd(),.87+rnd(),stain)
  }
  for(const s of side){
    box(stone,s*7.15,.5,0,.32,1,20)
    box(stone,s*7.15,3.9,0,.26,7.9,20)
    box(panel,s*6.86,.83,0,.26,.16,20)
    box(panel,s*6.85,rise,0,.29,.25,20)
    for(let j=-2;j<=2;j++){
      const z=j*4
      const h=green?4.58:potions?1.74:divination&&z<0?2.48:3.46
      pane(s*6.956,rise-h/2,z,green?4:2.76,h,PI*.5)
      for(const q of [-1,0,1]){
        box(green?iron:pale,s*6.87,rise-h/2,z+q*(green?1.33:1.31),.155,h,q?.148:.071)
      }
      box(panel,s*6.812,rise-h-.05,z,.28,.18,green?4:3.01)
      if(!green){
        for(const d of side)for(let k=0;k<6;k++){
          const p=t=>V(s*6.77,rise-.91+.88*t,z+d*1.27*(1-t*t))
          bar(pale,p(k/6),p((k+1)/6),.079)
        }
      }
    }
  }
  for(let j=0;j<=5;j++){
    const z=-10+j*4
    for(const s of side){
      const x=s*6.64
      cyl(panel,x,rise/2,z,green?.087:.273,rise)
      for(const y of [.18,.48,rise-.25,rise-.06])cyl(panel,x,y,z,green?.16:.397,.14)
      if(!green){
        for(const dz of side)cyl(pale,s*6.52,rise*.5,z+dz*.23,.105,rise-.36)
        if(abs(z)<9)circle(x,z,.39)
      }
      const curve=t=>V(x*(1-.98*t),rise+(8.81-rise)*(1-pow(1-t,1.72)),z)
      for(let l=0;l<16;l++){
        const a=curve(l/16),b=curve((l+1)/16)
        bar(panel,a,b,green?.087:.229,true)
        if(!green)for(const q of side){
          bar(pale,a.clone().add(V(0,-.099,.128*q)),b.clone().add(V(0,-.099,.128*q)),.053)
        }
      }
      if(j<5){
        for(let l=0;l<8;l++){
          const a=curve(l/8),b=curve((l+1)/8),D=b.clone().sub(a),rot=Math.atan2(D.y,D.x)
          box(roofGlass,(a.x+b.x)*.5,(a.y+b.y)*.5+.132,z+2,D.length()+.03,green?.032:.22,4.04,0,0,rot)
          if(green||l%2===0)box(green?iron:ebony,a.x,a.y,z+2,.075,.12,4.04)
        }
        if(!green)bar(ebony,V(x,rise+.21,z),V(x,rise+.21,z+4),.22,true)
      }
    }
    ball(gilt,0,8.67,z,.24,.27,.24)
    if(green){
      bar(iron,V(-6.59,rise,z),V(6.59,rise,z),.061)
      for(const s of side)bar(iron,V(0,8.79,z),V(s*5.35,rise,z),.042)
    }
  }
  box(ebony,0,8.91,0,.44,.38,20.1)
  box(stone,0,4.5,-10.14,14.32,9,.28)
  box(stone,0,4.5,10.14,14.32,9,.28)
  if(green)for(let j=-2;j<=2;j++)pane(j*2.61,3.24,-9.965,2.55,4.86)
  // The hand-forged south door faces into the classroom.
  box(ebony,0,1.49,9.913,2.52,2.98,.164)
  for(let j=-4;j<=4;j++)box(oak,j*.257,1.413,9.81,.249,2.81,.053)
  for(const s of side){
    box(pale,s*1.32,1.51,9.821,.226,3.02,.38)
    for(const y of [.38,2.35]){
      box(iron,s*.76,y,9.766,.95,.112,.06)
      for(let i=0;i<4;i++)ball(gilt,s*(.35+.23*i),y,9.724,.035)
    }
    cyl(iron,s*1.18,1.48,9.781,.058,2.38)
    candle(s*1.74,1.82,9.567)
    box(iron,s*1.74,1.75,9.69,.36,.15,.51)
  }
  box(pale,0,3.1,9.81,2.99,.28,.42)
  put(gilt,lip,.67,1.31,9.688,.142,.142,.142)
  ball(gilt,.67,1.46,9.71,.078)
  // Diffuse column shadows settle into the rough ground. The practical lights
  // are fixed to the fuel or candle locations rather than to the viewer.
  if(!green){
    chandelier(0,potions?4.74:5.42,3.1,.91)
    chandelier(0,potions?4.88:5.72,-4.3,1.13)
  }
  const amber=potions?0xffb869:divination?0xffb76b:0xffd8a1
  if(green){
    light(-5.98,4.83,4.16,0xa5dcff,64,8,.002)
    light(4.78,4.77,-3.96,0xd9f3da,31,6,.002)
    light(-2.62,5.07,-9.31,0xeaffc9,48,7,.002)
  }else{
    light(-.74,potions?5.08:5.79,3.62,amber,divination?24:52,8,.053)
    light(.86,potions?5.15:6.12,-4.83,amber,19,7,.028)
    if(!divination)light(-1.56,1.94,-7.21,0xffc073,7,4,.071)
  }
  const titles=['LUMEN','ARCANA','STELLAE','FOLIA']
  const leather=(g,j)=>{
    g.fillStyle=['#393327','#234649','#4c3645','#543c2c'][j];g.fillRect(0,0,512,512)
    for(let i=0;i<89;i++){
      const x=rnd()*512,y=rnd()*512,r=9+56*rnd()
      const loss=g.createRadialGradient(x,y,0,x,y,r)
      loss.addColorStop(0,i%3?'#120b09bb':'#c390545c')
      loss.addColorStop(1,'#47373000')
      g.fillStyle=loss;g.fillRect(x-r,y-r,r*2,r*2)
    }
    g.strokeStyle='#d0ae72';g.lineWidth=2;g.strokeRect(19,19,474,474)
    g.strokeRect(26,26,460,460)
    g.fillStyle='#d6b579';g.textAlign='center'
    g.font='bold 42px Georgia';g.fillText(titles[j],256,144)
    for(let i=0;i<8;i++){
      const angle=i*PI/4
      g.beginPath();g.arc(256+51*cos(angle),278+51*sin(angle),52,0,tau);g.stroke()
    }
    for(const y of [43,69,430,460]){
      g.fillStyle='#0b070799';g.fillRect(0,y,512,14)
      g.fillStyle='#947245';g.fillRect(0,y,512,7)
      g.fillStyle='#edcc82';g.fillRect(0,y,512,2)
    }
    for(let i=0;i<110;i++)scar(g,512*rnd(),512*rnd(),13+71*rnd()**2,tau*rnd(),1.6+rnd(),.58)
    grain(g,512,512,11300)
    abrade(g,36,'#ddb88799')
  }
  const bookmat=sheet(384,leather,{roughness:.67})
  bookmat.bumpMap=bookmat.map;bookmat.bumpScale=.005
  const spine=sheet(256,(g,j)=>{
    g.fillStyle=['#393327','#234649','#4c3645','#543c2c'][j];g.fillRect(0,0,512,512)
    g.fillStyle='#cbaa72';g.textAlign='center'
    g.strokeStyle='#be9b67';g.lineWidth=7
    g.strokeRect(83,22,346,468);g.strokeRect(102,47,308,418)
    g.save();g.translate(256,256);g.scale(.85,3.5);g.font='bold 72px Georgia'
    g.fillText(titles[j],0,23);g.restore()
    for(const x of [23,59,437,473]){
      g.fillStyle='#23190f';g.fillRect(x,0,16,512)
      g.fillStyle='#bd985d';g.fillRect(x,0,8,512)
    }
    grain(g,512,512,8401)
    abrade(g,41,'#e8bb82b1')
  })
  const pages=solid(0xffffff,{map:painted(384,128,(g,w,h)=>{
    g.fillStyle='#d5bf97';g.fillRect(0,0,w,h)
    for(let i=0;i<173;i++){
      g.fillStyle=pick(['#4729166c','#fef4d288','#100c0751'])
      g.fillRect(0,rnd()*h,w,.36+1.3*rnd())
    }
    for(let i=0;i<9;i++)splatter(g,w*rnd(),h*rnd(),13,'#7550287d')
  })})
  const bottles=[0x1b493c,0x674432,0x283f53,0x786248,0x543c54,0x66572e]
  const bottle=solid(0xffffff,{roughness:.18,metalness:.15})
  const labels=sheet(256,(g,j)=>{
    g.fillStyle='#cab88a';g.fillRect(0,0,512,512)
    g.fillStyle='#3d3327';g.textAlign='center'
    g.strokeStyle='#796444';g.lineWidth=5;g.strokeRect(9,31,494,438)
    g.save();g.translate(256,244);g.scale(1,5)
    g.font='italic 34px Georgia';g.fillText(['Radix','Salix','Aurum','Luna'][j],0,0)
    g.font='19px Georgia';g.fillText(['VII','IV','XIX','XX'][j],0,29);g.restore()
    for(let k=0;k<9;k++)splatter(g,rnd()*512,rnd()*512,61,'#37211173',35)
    grain(g,512,512,9429);abrade(g,52,'#73552cda')
  })
  function flask(x,y,z,s,slender=false){
    cyl(bottle,x,y+.132*s,z,.089*s,.264*s,0,0,0,pick(bottles))
    if(!slender)put(bottle,orb,x,y+.14*s,z,.121*s,.146*s,.122*s,0,0,0,pick(bottles))
    cyl(labels,x,y+.136*s,z,(slender?.092:.123)*s,.072*s,0,PI+rnd()*.72-.36)
    cyl(ebony,x,y+.292*s,z,.043*s,.082*s)
    cyl(lead,x,y+.324*s,z,.049*s,.031*s)
    cyl(oak,x,y+.358*s,z,.032*s,.054*s)
  }
  function book(x,y,z,w,l){
    const a=(rnd()-.5)*.39,C=cos(a),S=sin(a)
    x+=.065*(rnd()-.5);z+=.085*(rnd()-.5)
    const block=(m,u,v,t,b,h,d)=>box(m,x+u*C+t*S,y+v,z+t*C-u*S,b,h,d,0,a)
    block(pages,0,.053,0,w-.034,.078,l-.022)
    block(ebony,0,.011,0,w,.021,l)
    block(bookmat,0,.102,0,w,.021,l)
    block(spine,0,.058,l*.48,w,.096,.034)
    for(const s of side){
      block(gilt,w*.39*s,.058,l*.48+.018,.013,.087,.006)
      block(copper,w*.46*s,.102,-l*.47,.073*w,.024,.073*l)
    }
    if(rnd()<.62)block(ivory,.48*w,.049,-l*.25,.079,.002,.117)
    if(rnd()<.45)block(cushion,-.13*w,.063,-.51*l,.047,.004,.12)
  }
  function pile(x,y,z,n,w){
    contact(x,y,z,w*1.87,w*1.36)
    for(let i=0;i<n;i++)book(x,y+i*.113,z,w*(.95+.13*rnd()-.035*i),w*(.64+.09*rnd()))
  }
  function cabinet(x,z,w,h){
    const n=Math.floor(h/.61)
    rect(x,z,w,.82)
    box(ebony,x,h*.5,z-.31,w,h,.133)
    contact(x,0,z,w+1.26,1.54)
    for(const s of side)box(oak,x+s*(w/2-.084),h*.5,z,.165,h,.73)
    for(let j=0;j<=n;j++){
      const y=j*h/n
      box(oak,x,y+.069,z,w,.138,.7)
      box(cedar,x,y+.089,z+.341,w+.035,.049,.061)
      if(j===n)continue
      let u=.26
      while(u<w-.32){
        const X=x-w/2+u
        if(potions||green||rnd()<.18){
          flask(X,y+.142,z+.08+(rnd()-.5)*.23,.68+rnd()*.53,rnd()<.5)
          u+=.25+rnd()*.094
        }else{
          const a=.089+rnd()*.088,b=.23+rnd()*.21
          const Z=z+.095+.09*rnd(),lean=rnd()<.22?(rnd()-.5)*.26:0
          box(bookmat,X,y+.14+b*.5,Z,a,b,.338,0,0,lean)
          const t=.14+b*.78
          if(rnd()<.46)box(labels,X-.28*b*lean,t,Z+.17,a*.72,.046,.005,0,0,lean)
          u+=a+.007+abs(lean*b)
        }
      }
    }
    box(ebony,x,h+.18,z,w+.17,.21,.92)
    box(gilt,x,h+.14,z+.46,w+.13,.044,.043)
  }
  const worktop=!divination&&sheet(512,(g,j)=>{
    g.scale(.5,1)
    const hot=potions?512+(j%2?88:-88):149+709*rnd(),Z=204+86*rnd()
    const scorch=g.createRadialGradient(hot,Z,2,hot,Z,211)
    scorch.addColorStop(0,'#271c18ab');scorch.addColorStop(.44,'#190f09c1')
    scorch.addColorStop(1,'#32190b00')
    g.fillStyle=scorch;g.fillRect(0,0,1024,512)
    tide(g,hot,Z,95,.58)
    for(let i=0;i<6;i++){
      const x=63+896*rnd(),y=70+378*rnd()
      tide(g,x,y,27+24*rnd(),.61)
      splatter(g,x,y,27,pick(['#18100aae','#423826bc','#35221fa5']))
    }
    // Wax, split ink bladders and the crossing strokes of knife cuts.
    for(let i=0;i<6;i++)splatter(g,123+770*rnd(),329+rnd()*104,45,i%3?'#130f12bc':'#f7dead9c',88)
    for(let i=0;i<37;i++){
      const x=32+rnd()*885,y=27+rnd()*467,a=rnd()*.45-.2+(rnd()<.2?1.31:0)
      for(let k=0;k<6;k++)scar(g,x+11*rnd(),y+17*rnd(),12+113*rnd()**2,a+.19*rnd(),.92+2*rnd())
    }
    for(let i=0;i<5;i++){
      const x=93+680*rnd(),y=452+22*rnd()
      for(let k=0;k<4;k++)scar(g,x+k*11,y,31,-1.37,4,.8)
      scar(g,x-4,y-4,56,-.3,4,.8)
    }
    g.scale(2,1);abrade(g,22,'#ecc48c8d')
  },{transparent:true,depthWrite:false,roughness:.55})
  const face=!divination&&sheet(384,(g,j)=>{
    g.fillStyle='#78604a';g.fillRect(0,0,512,512)
    for(let i=0;i<2600;i++){
      g.fillStyle=pick(['#261c1293','#b1997070','#e5cea45c','#37281a87'])
      g.fillRect(rnd()*512,rnd()*512,1+rnd()**3*111,1+5*rnd())
    }
    for(let i=0;i<14;i++)scar(g,rnd()*512,512*rnd(),24+127*rnd(),rnd()-.43,5+8*rnd())
    for(let i=0;i<6;i++){
      const x=512*rnd(),H=512*rnd()
      g.fillStyle=i%3?'#24141177':'#18181275'
      for(let k=0;k<7;k++)g.fillRect(x+9*rnd(),0,.6+2*rnd(),H*rnd())
    }
    for(let k=0;k<4;k++){
      const x=101+293*rnd()
      for(let i=0;i<4;i++)scar(g,x+i*4,342,166,-1.56,4,.86)
      scar(g,x-4,313,152,-1.44,3,.86)
    }
    abrade(g,89,'#d5a56e99')
  },{roughness:.77})
  if(face){face.bumpMap=face.map;face.bumpScale=.014}
  const board=new T.BoxGeometry(1,1,1,43,2,2)
  const v=board.attributes.position
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),y=v.getY(i),z=v.getZ(i)
    const notch=pow(.5+.5*sin(x*128+sin(67*x)+z*4),11)
    if(abs(y)>.47&&abs(z)>.47)v.setXYZ(i,x,y*(.948-.28*notch),z*(.955-.14*notch))
  }
  board.computeVertexNormals()
  function desk(x,z,w=3.12,d=1.32){
    rect(x,z,w+.04,d+.04)
    contact(x,0,z,w+1.78,d+1.58)
    for(let i=0;i<5;i++){
      put(i===2?cedar:oak,board,x,.917,z+d*((i+.5)/5-.5),w-.045*rnd(),.117,d/5-.006,0,rnd()<.5?PI:0)
    }
    put(worktop,plane,x,.977,z,w-.055,d-.022,1,-PI/2,rnd()<.5?0:PI)
    for(const s of side){
      box(face,x,.786,z+s*(d*.5-.086),w-.18,.155,.049)
      for(const d2 of side){
        const U=x+d2*(w*.5-.21)
        box(iron,U,.796,z+s*(d*.5-.069),.127,.184,.041)
        for(const h of [.759,.842])ball(copper,U,h,z+s*(d*.5-.048),.019)
      }
    }
    box(ebony,x,.812,z,w-.21,.139,d-.19)
    for(const sx of side)for(const sz of side){
      const X=x+sx*(w*.5-.19),Z=z+sz*(d*.5-.17)
      box(ebony,X,.43,Z,.146,.86,.146)
      box(face,X,.425,Z,.148,.403,.148)
      for(const y of [.09,.68]){
        box(oak,X,y,Z,.211,.103,.211)
        box(gilt,X,y+.049,Z,.212,.017,.212)
      }
      contact(X,0,Z,.76,.74)
    }
    box(ebony,x,.23,z,w-.24,.136,.11)
    for(const sx of side)box(oak,x+sx*(w*.5-.19),.23,z,.124,.122,d-.21)
    for(let j=0;j<4;j++)contact(x+(rnd()-.5)*w*.85,.976,z+(rnd()-.5)*d*.61,.67,.44,stain)
  }
  const cushion=solid(divination?0x682f40:0x443831)
  function stool(x,z,soft=false){
    circle(x,z,.34);contact(x,0,z,1.24,1.2)
    for(let i=0;i<4;i++){
      const u=i*PI*.5+.71
      bar(ebony,V(x+.27*sin(u),.0,z+.27*cos(u)),V(x+.19*sin(u),.48,z+.19*cos(u)),.049)
    }
    band(gilt,x,.15,z,.24)
    cyl(oak,x,.481,z,.31,.096)
    if(soft){
      put(cushion,orb,x,.558,z,.341,.104,.341)
      band(gilt,x,.54,z,.334,true)
    }
  }
  function diagram(width,height,paper){
    return painted(width,height,(g,w,h)=>{
      g.fillStyle=paper?'#d8c39c':'#193034';g.fillRect(0,0,w,h)
      grain(g,w,h,Math.floor(w*h/14))
      g.strokeStyle=paper?'#5f422c':'#d2d9ba';g.lineWidth=1.9
      const cy=h*.55,cx=w*.37,R=min(w*.28,h*.35)
      g.globalAlpha=.84
      for(let j=0;j<6;j++){
        g.beginPath();g.arc(cx,cy,R*(1-j*.135),0,tau);g.stroke()
        const d=R*.61
        g.beginPath();g.arc(cx+d*sin(j*PI/3),cy+d*cos(j*PI/3),R*.4,0,tau);g.stroke()
      }
      for(let k=0;k<72;k++){
        const a=tau*k/72
        g.beginPath();g.moveTo(cx+R*cos(a),cy+R*sin(a))
        g.lineTo(cx+R*(k%3?1.051:1.09)*cos(a),cy+R*(k%3?1.051:1.09)*sin(a));g.stroke()
      }
      g.strokeRect(10,10,w-20,h-20)
      // Marginal calculations, blotches and a hand-ruled border.
      for(let j=0;j<15;j++){
        const y=h*(.23+j*.047)
        g.beginPath();g.moveTo(w*.7,y)
        for(let x=w*.705;x<w*.95;x+=6){
          if(rnd()<.12)g.moveTo(x+4,y)
          else g.quadraticCurveTo(x-1,y-rnd()*h*.053,x+3,y+rnd()*3)
        }
        g.stroke()
      }
      g.fillStyle=paper?'#703927':'#e6ddb0';g.textAlign='center'
      g.font='italic '+Math.round(h*.084)+'px Georgia'
      g.fillText(potions?'Ars Alchemica':charms?'Ars Levitationis':divination?'Stellae':'Herbarium',w*.5,h*.125)
      if(paper){
        tide(g,w*.24,h*.75,35,.27)
        splatter(g,417,323,18,'#201821b1')
        for(let i=0;i<38;i++)splatter(g,w*rnd(),h*rnd(),11,'#77452c50',9)
        abrade(g,18,'#72462389')
      }else{
        for(let i=0;i<11;i++){
          const x=89+746*rnd(),y=95+506*rnd(),angle=(rnd()-.5)*.55
          g.save();g.translate(x,y);g.rotate(angle)
          for(let k=0;k<55;k++){
            g.fillStyle=k%4?'#e8eae507':'#dcefe929'
            g.fillRect(-106+rnd()*34,rnd()*67,96+rnd()*97,1+rnd()*2)
          }
          g.restore()
        }
        for(let i=0;i<128;i++)splatter(g,w*rnd(),h*(.98-rnd()**4),12,'#eeecd98a',13)
      }
    })
  }
  const parchment=solid(0xffffff,{map:diagram(512,384,true)})
  function scroll(x,y,z,r){
    put(parchment,plane,x,y+.008,z,.71,.54,1,-PI/2,r)
    for(const a of side){
      const X=x+.35*a*cos(r),Z=z-.35*a*sin(r)
      cyl(ivory,X,y+.049,Z,.053,.57,PI*.5,r)
      for(const t of side)ball(gilt,X+sin(r)*t*.3,y+.049,Z+cos(r)*t*.3,.035)
    }
  }
  if(!green){
    if(!divination)for(const s of side)cabinet(s*4.55,-9.47,3.94,potions?5.46:3.76)
    if(!divination){
      const slate=solid(0xffffff,{map:diagram(1024,650,false),emissive:0x090f0d})
      box(ebony,0,3.03,-9.76,4.9,3.55,.29)
      put(slate,plane,0,3.03,-9.599,4.59,3.19,1)
      box(ebony,0,1.409,-9.37,4.65,.078,.24)
      for(let k=0;k<11;k++)cyl(ivory,(rnd()-.5)*4.12,1.47,-9.32,.023,.044+.121*rnd(),0,rnd()*.58-.29,PI/2)
      box(linen,.91,1.515,-9.38,.291,.121,.161)
      for(const s of side){
        box(cedar,0,3.03+s*1.67,-9.54,4.94,.152,.18)
        box(gilt,2.39*s,3.03,-9.555,.043,3.41,.099)
      }
    }
  }
  // Overhead shafts are split into thin panes and fade to zero near the floor.
  const shaft=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:`varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 q;void main(){
      float dx=abs(q.x-.5);
      float f=pow(1.-smoothstep(.0,.50,dx),2.)*smoothstep(0.,.55,q.y)*(.68+.32*q.y);
      float pane=.68+.32*sin(16.*q.x);
      gl_FragColor=vec4(vec3(.31,.52,.72),f*pane*${green?'.077':potions?'.029':'.046'});
    }`
  })
  if(!divination)for(const z of [-7.2,.24,4.37])for(let j=0;j<3;j++){
    const w=1.53+.83*rnd()
    if(z>4&&j>0)continue
    put(shaft,plane,-3.81+j*.22,2.67,z+.13*j,w,7.05,1,0,.28,-2.22)
  }
  const halo=new T.SpriteMaterial({map:fade,blending:T.AdditiveBlending,transparent:true,depthWrite:false,color:0xc7e8f9,opacity:.46})
  function spark(x,y,z,s,material=halo){
    const p=new T.Sprite(material)
    p.position.set(x,y,z);p.scale.setScalar(s)
    scene.add(p)
    return p
  }
  // Potions. Patinated rolled cauldrons, hand-labelled glass and brass
  // retorts. Independent curls of vapour rise from each meniscus.
  if(potions){
    const cauldron=new T.LatheGeometry([[.01,.064],[.245,.064],[.33,.129],[.394,.262],[.391,.373],[.333,.467],[.327,.505],[.369,.52],[.368,.542],[.295,.538],[.283,.482],[.323,.334],[.001,.334]].map(([x,y])=>new T.Vector2(x,y)),24)
    const liquid=[basic(new T.Color(.12,1.6,1.12)),basic(new T.Color(1.7,.46,.1)),basic(new T.Color(.4,.64,1.52))]
    const plumes=[]
    function brew(x,y,z,s,k){
      put(iron,cauldron,x,y,z,s,s,s)
      for(const h of [.18,.39,.53])band(h===.18?iron:copper,x,y+h*s,z,(h===.18?.368:h===.39?.382:.34)*s)
      for(const d of side)put(gilt,lip,x+.392*s*d,y+.348*s,z,.117*s,.149*s,.117*s,0,.53*d)
      cyl(liquid[k],x,y+.482*s,z,.298*s,.024*s)
      for(let j=0;j<9;j++){
        const a=j*tau/9
        ball(copper,x+.388*s*cos(a),y+.286*s,z+.388*s*sin(a),.025*s)
        ball(ember,x+.128*s*cos(a),y+.064*s,z+.128*s*sin(a),.063*s,.057*s,.066*s)
      }
      const bubbles=liquid[k].color
      const steam=halo.clone();steam.color.copy(bubbles)
      const X=y+.49*s
      for(let i=0;i<13;i++)plumes.push({p:spark(x,X,z,.26*s,steam),x,y:X,z,s,i,phase:rnd()*tau})
      contact(x,y,z,1.32*s,1.24*s)
      for(let i=0;i<8;i++){
        const b=new T.Mesh(pip,liquid[k]),u=i*2.39
        b.position.set(x+.166*s*sin(u),X,z+.166*s*cos(u));scene.add(b)
        tick.push(t=>{
          const f=(t*.69+i*.127)%1
          b.position.y=X+.11*s*f*f
          b.scale.setScalar(.028*s*sin(PI*f))
        })
      }
    }
    tick.push(t=>{
      for(const {p,x,y,z,s,i,phase} of plumes){
        const u=(i/13+t*.265)%1,a=phase+t*1.28+u*3.2
        p.position.set(x+(.06+.135*u)*s*sin(a),y+u*s*1.35,z+(.04+.125*u)*s*cos(a))
        p.scale.setScalar(s*(.18+.41*u)*sin(PI*u)**.65)
      }
    })
    desk(0,-7.31,4.04,1.71)
    brew(0,.976,-7.32,1.92,0)
    for(const d of side){
      candle(1.69*d,.976,-6.74,.51)
      for(let i=0;i<5;i++)flask(d*(.98+.155*i),.976,-7.68+rnd()*.33,.84+rnd()*.31)
      for(let j=0;j<3;j++){
        const x=3.68*d+.178*cos(j*4+d),z=4.41-j*4.03+.215*sin(j*3+d)
        desk(x,z);stool(x+.58*sin(j*4.23+d),z+1.29+.21*cos(j*2+d))
        brew(x+.24*d,.976,z,1.06,(j+(d<0?0:1))%3)
        scroll(x-.77*d,.976,z+.278,rnd()*.28-.14)
        if(j!==1)pile(x-1.05*d,.976,z-.338,d>0?4:3,.68)
        for(let i=0;i<4;i++)flask(x+d*(.74+i*.206),.976,z-.43+rnd()*.45,.69+rnd()*.35,i%2)
        candle(x+1.26*d,.976,z+.38,.18+.27*rnd(),.043,!(j===1&&d<0))
        if(j===0&&d<0)light(x+1.26*d,1.53,z+.38,0xffb766,5.2,3.37,.063)
        if(j===1&&d>0)light(x+.24*d,1.67,z,0x7caccf,3.6,3.17,.09)
        cyl(copper,x+1.23*d,1.693,z-.44,.02,1.47)
        bar(copper,V(x+1.23*d,2.41,z-.44),V(x+.39*d,2.12,z-.44),.028)
        ball(bottle,x+.45*d,2,z-.44,.137,.134,.137)
        band(gilt,x+.45*d,2.09,z-.44,.112)
      }
    }
    light(0,2.47,-7.29,0x54f6d2,9.2,5,.14)
    for(const s of side){
      cyl(copper,5.77*s,3.59,-9.16,.18,7.17)
      for(let j=0;j<9;j++)cyl(gilt,5.77*s,.68+j*.78,-9.16,.226,.076)
      bar(copper,V(5.77*s,7.13,-9.16),V(0,7.13,-9.16),.154)
    }
  }
  if(charms){
    desk(0,-7.4,4.48,1.46)
    for(const s of side){
      for(let j=0;j<4;j++)book(1.54*s,.976+j*.113,-7.43,.72-.04*j,.51)
      candle(1.54*s,1.428,-7.43,.47,.068)
      for(const row of [-3.71,.31,4.35]){
        const x=s*3.47+.221*cos(s+row),z=row+.27*sin(row+2*s)
        desk(x,z)
        for(const d of side){
          stool(x+d*.86+.23*cos(z+d),z+1.31+.221*sin(x+d))
          scroll(x+.8*d,.976,z+.261,rnd()*.27-.12)
          flask(x+.43*d,.976,z-.41,.54,true)
          if(d===s)candle(x+1.36*d,.976,z-.42,.2+rnd()*.31,.043,!(s>0&&row<0))
        }
        if(s>0&&row>4||s<0&&row>0&&row<1)light(x+1.36*s,1.58,z-.42,0xffbb75,6.7,4.03,.057)
        pile(x-s*.987,.976,z-.36,3+Math.floor(rnd()*3),.692)
      }
    }
    // A split, hand-drawn quill feather, levitating in a slow figure eight.
    const feather=solid(0xfffbdb,{side:T.DoubleSide,emissive:0x81744f,alphaTest:.23,
      map:painted(256,768,g=>{
        for(let i=0;i<970;i++){
          const u=i/970,y=98+u*510,x=87+69*u*u
          for(const d of side){
            const span=(d<0?79:107)*pow(sin(u*PI),.79)*(.87+.13*rnd())
            g.lineWidth=1.8
            g.strokeStyle=pick(['#efe5cd','#d3caae','#eedfd3','#fffef5'])
            g.beginPath();g.moveTo(x,y)
            g.quadraticCurveTo(x+d*span*.5,y-19,x+span*d,y-63-21*sin(26*u))
            g.stroke()
          }
        }
        g.strokeStyle='#ffefc7';g.lineWidth=6
        g.beginPath();g.moveTo(209,760);g.quadraticCurveTo(91,457,88,91);g.stroke()
      })})
    for(const d of side)for(const z of [-3.71,.31,4.35]){
      const q=new T.Mesh(plane,feather),x=2.72*d
      q.scale.set(.27,.76,1);scene.add(q)
      tick.push(t=>{
        const u=t*.86+z+x
        q.position.set(x+.14*cos(u),1.68+.22*sin(2*u),z+.07*sin(u))
        q.rotation.set(.17*sin(u),.52*d+.59*cos(u),.81*d+.28*sin(u))
      })
      spark(x,1.58,z,.65)
    }
    for(const [y,r,h] of [[1.06,.42,.14],[1.37,.148,.52],[1.69,.226,.13],[1.76,.18,.18]]){
      cyl(copper,0,y,-7.4,r,h);band(gilt,0,y+h*.5,-7.4,r)
    }
    const sun=basic(new T.Color(3.31,1.84,.72))
    put(sun,orb,0,2.79,-7.4,.239,.239,.239)
    spark(0,2.79,-7.4,2.61)
    light(0,2.79,-7.4,0xffd07e,18,5)
    for(let j=0;j<5;j++){
      const r=1.09-j*.145
      const carrier=new T.Group()
      carrier.position.set(0,2.79,-7.4);scene.add(carrier)
      const rim=new T.Mesh(ring,gilt)
      rim.scale.setScalar(r)
      const body=new T.Mesh(orb,[copper,gilt,ivory,iron,lead][j])
      body.position.x=r;body.scale.setScalar(.081+.046*rnd())
      carrier.add(rim,body)
      tick.push(t=>carrier.rotation.set(.38*j+t*.115,.28*j+t*.17,t*(.42+j*.09)+j))
    }
    for(let i=0;i<56;i++){
      const a=tau*i/56
      bar(gilt,V(1.111*cos(a),2.79+1.111*sin(a),-7.4),V(1.19*cos(a),2.79+1.19*sin(a),-7.4),i%7?.009:.023)
    }
    put(copper,ring,0,2.79,-7.4,1.114,1.114,1.114)
  }
  if(divination)buildDivination(ctx,{
    put,box,ball,bar,band,cyl,basic,solid,painted,contact,book,pile,candle,light,
    glaze,ebony,oak,gilt,brassWire,iron,copper,ivory,ink,lip,orb,ring,bowl,plane,V,tick,rnd,pane,parchment
  })
  if(green){
    // Ribbed curling blades with a painted midrib and forked secondary veins.
    const leafMap=painted(256,512,(g,w,h)=>{
      g.fillStyle='#becbb0';g.fillRect(0,0,w,h)
      for(const d of side)for(let i=0;i<50;i++){
        const y=510-i*10+7*rnd()
        g.strokeStyle=i%3?'#6f805f88':'#eeeb9c99';g.lineWidth=i%3?1:3
        g.beginPath();g.moveTo(128,y);g.quadraticCurveTo(128+d*56,y-16,128+d*144,y-126);g.stroke()
      }
      g.fillStyle='#ffffc3';g.fillRect(124,0,8,512)
      grain(g,w,h,7307)
    })
    const leaf=solid(0xffffff,{map:leafMap,side:T.DoubleSide,roughness:.48})
    const pots=solid(0xffffff,{side:T.DoubleSide})
    const stem=solid(0x495634)
    const bloom=solid(0xffffff,{emissive:0x22100c})
    const blades=[.32,.69,1.02].map(curve=>{
      const geo=new T.PlaneGeometry(1,1,4,9),p=geo.attributes.position
      for(let i=0;i<p.count;i++){
        const v=p.getY(i)+.5,u=p.getX(i)
        const breadth=.008+pow(max(0,sin(PI*v)),.71)
        p.setXYZ(i,u*breadth,v-curve*.52*v**3,v*v*curve+.13*abs(u)*breadth+.04*u*sin(v*14))
      }
      geo.computeVertexNormals();return geo
    })
    function plant(x,y,z,r,hanging=false){
      const pigment=pick([0x895c40,0x826751,0x644836,0x945c3f,0x35514b])
      const H=y+r*1.34
      put(pots,bowl,x,y+.654*r,z,r,1.31*r,r,0,0,0,pigment)
      cyl(pots,x,y+.08*r,z,.64*r,.16*r,0,0,0,pigment)
      cyl(pots,x,H-.114*r,z,1.059*r,.236*r,0,0,0,pigment)
      band(copper,x,H-.236*r,z,.985*r)
      cyl(ink,x,H+.008,z,.951*r,.015)
      if(!hanging)contact(x,y,z,r*3.37,r*3.22)
      const colors=pick([[0x588d54,0x325835,0x7a9b5b],[0x3c7451,0x779c52,0x4c824f],[0x41867a,0x5b9988,0x288475]])
      const petals=pick([0xf1b674,0xfaf2e2,0xbd9dda,0xa3d1ec])
      for(let j=0;j<16;j++){
        const a=j*2.399+rnd()*.44,w=r*(.46+rnd()*.65),l=r*(1.31+rnd()*1.51)
        put(leaf,blades[j%3],x+.33*r*sin(a),H,z+.33*r*cos(a),w,l,l,j*.025+(hanging?.59:.01),a,(rnd()-.5)*.43,pick(colors))
      }
      if(rnd()<.68)for(let i=0;i<3;i++){
        const a=i*2.4,X=x+r*.68*cos(a),Y=H+r*(2.2+rnd()*1.58),Z=z+r*.59*sin(a)
        bar(stem,V(x,H,z),V(X,Y,Z),.029*r)
        for(let k=0;k<6;k++){
          const b=k*tau/6
          put(bloom,pip,X+.211*r*cos(b),Y,Z+.211*r*sin(b),r*.126,r*.083,r*.249,-.44,PI/2-b,0,petals)
        }
        ball(gilt,X,Y+.059*r,Z,r*.114)
      }
    }
    for(const s of side)for(const z of [-6,-2,2,6]){
      const x=s*4.82+.217*cos(z+s),suspension=3.22+.41*sin(1.8*z+s*1.3)
      plant(x,suspension,z,.34,true)
      for(let i=0;i<3;i++){
        const a=tau*i/3
        bar(iron,V(x+.34*cos(a),suspension+.41,z+.34*sin(a)),V(x,5.48,z),.013)
      }
      for(let i=0;i<3;i++){
        const L=6+Math.floor(11*rnd())
        const w=k=>V(x+.16*sin(.47*k+i)+s*.33*cos(i),suspension+.34-.12*k,z+.11*cos(.57*k)+.39*sin(i))
        for(let k=0;k<L;k++){
          const a=w(k),b=w(k+1),l=.128+.133*rnd()
          bar(stem,a,b,.009)
          put(leaf,blades[0],b.x,b.y,b.z,l*.61,l,l,1.74,PI*(k%2)+i,.33,pick([0x608853,0x739458,0x496e55]))
        }
      }
      plant(x,.003,z,.61)
      circle(x,z,.67)
      const X=s*6.27,Z=z+1.31
      plant(X,.003,Z,.44);circle(X,Z,.46)
    }
    for(let j=-3;j<=3;j++){
      const x=j*1.79,r=.57+.39*(1-abs(j)/3)
      plant(x,.003,-8.46,r);circle(x,-8.46,r)
    }
    for(const s of side)for(const z of [-3.71,.31,4.35]){
      const x=s*3.57
      desk(x,z,3.94,1.56)
      for(let i=-2;i<=2;i++){
        const X=x+s*i*.72
        plant(X,.976,z-.24,.14+rnd()*.181)
        bar(oak,V(X,.98,z+.29),V(X,1.25,z+.29),.015,true)
        box(ivory,X,1.237,z+.31,.22,.11,.022)
        for(let q=0;q<3;q++)box(oak,X-.018,1.264-.027*q,z+.323,.083+rnd()*.069,.009,.002)
      }
      scroll(x,.976,z+.427,.068)
      flask(x-s*1.66,.976,z+.52,.79)
      if(z>0)pile(x+s*1.11,.976,z+.528,2,.52)
    }
  }
  const dust=new T.BufferGeometry(),coords=[]
  for(let j=0;j<540;j++)coords.push((rnd()-.5)*12,rnd()*5.63+.46,(rnd()-.5)*18)
  dust.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  const motes=new T.Points(dust,new T.PointsMaterial({map:fade,color:green?0xc9ffa8:0xffdf97,size:divination?.026:.055,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:divination?.51:.79}))
  scene.add(motes)
  tick.push(t=>motes.position.set(.25*sin(.36*t),.41*cos(t*.37),.22*sin(.24*t)))
  flush()
  // Track the active sun or moon back to its first intersection with a bay.
  // Preserve the lamp terms. Only the directional component passes through
  // the leading, projecting its shadows across the moving props and stairs.
  const opening=`
  float windowLight(vec3 p,vec3 ray){
    float run=(6.95-sign(ray.x)*p.x)/max(.01,abs(ray.x));
    vec2 hit=p.yz+run*ray.yz;
    float bay=clamp(floor(hit.y*.25+.5),-2.,2.);
    float offset=abs(hit.y-4.*bay);
    float sill=${green?'.9':potions?'2.06':divination?'(bay<0.?2.55:1.57)':'1.57'};
    float soft=.058+max(0.,run)*.031;
    float clear=smoothstep(sill-soft,sill+soft,hit.x)*(1.-smoothstep(${rise}-soft,${rise}+soft,hit.x));
    clear*=1.-smoothstep(${green?'1.96':'1.32'}-soft,${green?'1.96':'1.32'}+soft,offset);
    clear*=mix(.19,1.,smoothstep(.018,.09+.44*soft,offset));
    float coverage=mix(.18,1.,smoothstep(-.65,.58,cos(bay*2.44+sign(ray.x)*1.82)));
    ${divination?'coverage*=1.-.82*smoothstep(.36,1.2,offset);':''}
    ${green?'clear+=.68*smoothstep(4.95,6.5,hit.x)*(.12+.88*smoothstep(.021,.34,2.-offset));':''}
    return ${green?'.58':'.4'}+clear*coverage*2.56;
  }`
  const chunk=T.ShaderChunk.lights_fragment_begin.replace(
    'getDirectionalLightInfo( directionalLight, directLight );',
    `getDirectionalLightInfo( directionalLight, directLight );
     directLight.color*=windowLight(cameraPosition+transpose(mat3(viewMatrix))*geometryPosition,
                                  transpose(mat3(viewMatrix))*directLight.direction);`)
  const draped=new Set()
  scene.traverse(({material:m})=>{
    if(!m?.isMeshStandardMaterial||draped.has(m))return
    draped.add(m)
    const prepare=m.onBeforeCompile,key=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>key+'-classroom-daylight-'+section
    m.onBeforeCompile=(shader,renderer)=>{
      prepare.call(m,shader,renderer)
      shader.fragmentShader=opening+'\n'+shader.fragmentShader.replace('#include <lights_fragment_begin>',chunk)
    }
  })
  // A lesson owns its pupils' work surfaces. Use the hand, reach and exact
  // placement of each occupied seat rather than the centre of the desk.
  // This hook runs once, on first entering a class in the guided tour.
  ctx.dressClass=(cast,poses)=>{
    const batch=new Map()
    function add(m,g,x,y,z,w,h,d,ax=0,ay=0,az=0){
      const key=m.id+' '+g.id
      if(!batch.has(key))batch.set(key,{m,g,transforms:[]})
      scratch.position.set(x,y,z)
      scratch.scale.set(w,h,d)
      scratch.rotation.set(ax,ay,az,'YXZ')
      scratch.updateMatrix()
      batch.get(key).transforms.push(scratch.matrix.clone())
    }
    const pool=basic(0x020405,{map:fade,transparent:true,depthWrite:false,opacity:.63})
    const poolAt=(x,y,z,w,d,angle)=>add(pool,plane,x,y,z,w,d,1,-PI/2,angle)
    const sample=solid(0x385546,{roughness:.21,metalness:.12,emissive:0x081509})
    const seedling=solid(0x86a156,{roughness:.59,side:T.DoubleSide})
    const glazePot=solid(0x966850,{roughness:.71})
    const students=cast.children.filter(o=>o.geometry?.attributes?.identity)
    for(const [i,p] of poses.entries()){
      const actor=students[i]
      if(!actor)continue
      const {x,y,z,turn,hand,seat,reach,activity}=p
      const c=cos(turn),s=sin(turn),scale=actor.instanceMatrix.array
      const local=(a,b)=>[x+scale[0]*a+s*b,z+scale[2]*a+c*b]
      const [X,Z]=local(hand*.083,-reach-.041)
      // Low cloth and shoes occlude the boards just ahead of the seat.
      for(const f of side){
        const [u,v]=local(f*.11,seat?-.432:-.054)
        poolAt(u,y+.007,v,.29,.531,turn)
      }
      if(activity==='mix'){
        // The pestle ends in a small copper-rimmed mortar. A folded rim
        // around the dark liquid catches the light from the cauldron.
        add(glazePot,bowl,X,1.043,Z,.086,.115,.086)
        add(copper,lip,X,1.096,Z,.087,.087,.087,PI/2)
        add(sample,tube,X,1.086,Z,.079,.006,.079)
        poolAt(X,.993,Z,.338,.321,turn)
      }else if(activity==='write'){
        poolAt(X+.025*hand,.992,Z+.043,.267,.145,turn)
        // Torn scraps below the hand, with the quill tip resting at .989.
        add(parchment,plane,X,.986,Z-.044,.231,.218,1,-PI/2,turn+.137*sin(i))
      }else if(activity==='tend'){
        // Propagation pots between the labels. New shoots follow the
        // direction of the student's hand and sit beneath the fingers.
        const U=X+.043*hand
        add(glazePot,bowl,U,1.032,Z,.088,.101,.088)
        add(glazePot,tube,U,1.074,Z,.092,.023,.092)
        add(ink,tube,U,1.087,Z,.084,.009,.084)
        poolAt(U,.991,Z,.298,.33,turn)
        for(let j=0;j<5;j++){
          const a=j*2.39+i,L=.047+.021*cos(i+3*j)
          add(seedling,orb,U+.045*sin(a),1.112+.019*cos(a),Z+.045*cos(a),.023,.007,L,-.47,a,.19)
        }
      }else if(activity==='tea'){
        const nearest=ctx.obstacles.find(o=>o.r>.65&&o.r<.725&&Math.hypot(o.x-X,o.z-Z)<o.r-.041)
        if(nearest)poolAt(X,y+.814,Z,.194,.161,turn)
      }
      // The feet, seated hips, wrists and quill remain at their measured
      // contact points. Shift the shoulder line around the spine above them.
      const {position,traits,dye}=actor.geometry.attributes
      const phase=i*2.311+section*.897
      const neck=1.483-(seat?.867-seat:0)
      const neckDepth=-.037-(activity==='listen'?.063:seat?.226:.164)*.57
      const rise=.061*sin(phase+.1),lean=.066*cos(phase-1.1)
      const joints=[],vertices=[]
      for(let k=0;k<position.count;k++){
        const u=position.getX(k),h=position.getY(k),d=position.getZ(k)
        const head=traits.getY(k),work=traits.getZ(k)<0.
        const torso=max(0,min(1,(h-neck+.421)/.417))
        const active=work?0:torso*torso*(3.-2.*torso)
        if(active>0){
          position.setXYZ(k,u+active*lean,h+active*rise,d+active*.027*sin(phase))
          joints.push(k)
          vertices.push(u+active*lean,h+active*rise,d+active*.027*sin(phase),active,head)
        }
        if(traits.getX(k)===0){
          const fade=.95+.16*sin(phase)+.092*cos(d*43.+h*18.)
          dye.setXYZ(k,dye.getX(k)*fade,dye.getY(k)*fade,
            dye.getZ(k)*(fade+.117*cos(phase)))
        }
      }
      actor.geometry.computeVertexNormals()
      actor.geometry.computeBoundingSphere()
      position.setUsage(T.DynamicDrawUsage)
      tick.push(t=>{
        if(!ctx.classInSession)return
        const time=ctx.filmTime??t
        // Occasional lifted chins, a sidelong glance or a quiet nod, with
        // different durations. Hold each look long enough to read on film.
        const attention=max(0,sin(time*(.974+.227*cos(phase))+phase))**4
        const yaw=(i%3===0?.39:.168)*attention*cos(1.73*phase)
        const pitch=(activity==='listen'?.117:-.139)*attention
        const cx=cos(pitch),sx=sin(pitch),cy=cos(yaw),sy=sin(yaw)
        const shift=.021*attention*sin(phase+.61)
        for(let j=0;j<joints.length;j++){
          const k=j*5,U=vertices[k],H=vertices[k+1],D=vertices[k+2],weight=vertices[k+3]
          if(vertices[k+4]){
            const a=U-lean,b=H-neck-rise,q=D-neckDepth
            const dz=q*cx-b*sx
            position.setXYZ(joints[j],lean+a*cy+dz*sy+shift,neck+rise+b*cx+q*sx,neckDepth+dz*cy-a*sy)
          }else position.setXYZ(joints[j],U+shift*weight,H,D)
        }
        position.needsUpdate=true
      })
    }
    for(const {m,g,transforms} of batch.values()){
      const mesh=new T.InstancedMesh(g,m,transforms.length)
      transforms.forEach((a,i)=>mesh.setMatrixAt(i,a))
      mesh.name='At study · '+(m===pool?'contact shadows':'workbench details')
      cast.add(mesh)
    }
  }
  updates.push(t=>{for(const f of tick)f(t)})
}
