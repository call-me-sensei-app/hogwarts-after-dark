// North-south passage beside the West Library. Local coordinates are metres
// from the nave axis. The openings at both ends lead to the existing walks.
import {masonryKit} from './bridge.js'
import {portraits} from './portraits.js'
import {liveGlass} from './windows.js'

export function build(ctx) {
  const {THREE:T,scene,materials,rect,floors,updates}=ctx
  const root=new T.Group()
  root.name='The vaulted gallery'
  const X=-27.5,Y=40.08,z0=-10,z1=33,bay=(z1-z0)/8,half=bay*.5
  root.position.set(X,Y,0);scene.add(root)
  const sides=[-1,1],{PI,sin,cos}=Math,tau=2*PI
  let s=753190
  const random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
  const obstruction=(x,z,w,d)=>rect(X+x,z,w,d)
  floors.push((x,z)=>Math.abs(x-X)<3.15&&z>=z0-.26&&z<=z1+.26?Y:undefined)
  const time={value:0}
  // The gallery is kept by hand. A few lamps have burned down to their
  // last inch. The keeper has only relit those at the portraits and stairs.
  // Power channels: west wall, east wall, pendant, pendant height.
  const bays=[
    [.24,1.13,.09,5.66],[0,.48,0,0],[1.42,0,1.18,4.75],
    [.33,0,0,0],[0,2.16,0,5.4],[0,.08,0,0],[1.64,0,.42,4.51],
    [.05,.98,0,0],[.72,.06,0,0]
  ]
  const levels={value:bays.map(a=>new T.Vector4(...a))}
  const windowShadow=`
    float fromGallery(vec3 p) {
      // Back-project to the glazing plane and mask the two stone mullions,
      // transom and lancet head. The opposite roof shadows most openings.
      float travel=max(0.,p.x+2.73);
      vec2 pane=p.yz+travel*vec2(.96,-.51);
      float slot=floor((pane.y+10.)/5.375);
      float u=abs(pane.y+7.3125-slot*5.375);
      float y=pane.x;
      float pen=.026+travel*.047;
      float gate=(1.-smoothstep(1.47-pen,1.59+pen,u))
       *smoothstep(1.22-pen,1.27+pen,y)*(1.-smoothstep(6.9-pen,7.15+pen,y+.77*u*u));
      gate*=mix(.11,1.,smoothstep(.031,.096+pen,abs(u-.547)))
       *mix(.12,1.,smoothstep(.03,.102+pen,abs(y-3.687)));
      float lit=slot==5.?1.:slot==2.?.57:slot==7.?.14:.019;
      return gate*lit;
    }
  `
  ctx.galleryShadow=windowShadow

  // Evaluate nearby fixtures in gallery space, including the reflections
  // of the lamps under the viewer. No scene-wide point lights are added.
  function lit(m,floor=false){
    m.customProgramCacheKey=()=>floor?'gallery-slate':'gallery-candle'
    m.onBeforeCompile=shader=>{
      shader.uniforms.galleryClock=time
      shader.uniforms.bays=levels
      shader.vertexShader='varying vec3 galleryPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n galleryPoint=position;')
      shader.fragmentShader=`
        varying vec3 galleryPoint;
        uniform float galleryClock;
        uniform vec4 bays[9];
        ${windowShadow}
        float fixture(vec3 delta, vec3 surface, float power){
          float dd=dot(delta,delta);
          float incidence=max(0.,dot(surface,delta)*inversesqrt(.0001+dd));
          return power*(.17+.83*incidence)*(1.-smoothstep(7.,44.,dd))/(.36+dd);
        }
      `+shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 viewer=cameraPosition+vec3(27.5,-40.08,0.);
        vec3 P=galleryPoint;
        vec3 axis=normalize(normal*mat3(viewMatrix));
        float idx=clamp(floor((P.z+10.)/5.375),0.,7.);
        float start=idx*5.375-10.;
        vec3 goldLux=vec3(1.3,.535,.168);
        vec3 skylight=vec3(.67,.77,.94);
        float lightMix=0.;
        for(int k=0;k<2;k++){
          float z=start+float(k)*5.375;
          float drift=1.+.032*cos(3.5*galleryClock+z)+.018*cos(7.35*galleryClock+z*4.);
          vec4 lamps=bays[int(idx)+k];
          lightMix+=drift*fixture(vec3(-2.014,2.61,z)-P,axis,1.92*lamps.x);
          lightMix+=drift*fixture(vec3(2.014,2.61,z)-P,axis,1.92*lamps.y);
        }
        float mid=start+2.6875;
        vec4 ceiling=bays[int(idx)];
        lightMix+=fixture(vec3(.0,ceiling.w,mid)-P,axis,3.7*ceiling.z);
        float daylight=fixture(vec3(-2.49,3.71,mid)-P,axis,1.22);
        float moonBeam=fromGallery(P);
        float incidence=max(0.,dot(axis,normalize(vec3(-1.,.96,-.51))));
        daylight+=moonBeam*(.22+1.87*incidence);
        float occlusion=smoothstep(.0,.73,abs(P.x-2.41))*.12+.88;
        daylight*=occlusion;
        float darkening=.18+.46*(1.-smoothstep(0.,3.,min(33.-P.z,P.z+10.)));
        // Smoke collects above the sconces, and damp discolours the dado.
        float pier=min(abs(P.z-start),abs(P.z-start-5.375));
        float carbon=(1.-smoothstep(.025,.29,abs(P.y-3.53)*.13+pier*.37))*
          smoothstep(1.75,2.41,abs(P.x));
        float mineral=texture2D(map,vMapUv*3.21).g;
        float dirt=(.77+.32*mineral)*(1.-carbon*(.66-.28*mineral));
        dirt*=1.-.32*(1.-smoothstep(.1,.96,P.y))*smoothstep(1.87,2.72,abs(P.x));
        outgoingLight=outgoingLight*darkening+diffuseColor.rgb*(goldLux*lightMix+skylight*daylight);
        outgoingLight*=dirt;
        ${floor?`
          vec3 sight=normalize(viewer-P);
          float grunge=texture2D(map,vMapUv).r;
          vec3 reflected=reflect(-sight,normalize(vec3(axis.x*.36,1.,axis.z*.36)));
          vec3 bounce=vec3(0.);
          float gloss=(.12+.88*min(1.,grunge*5.2))*(.13+.87*smoothstep(.051,.23,texture2D(map,vMapUv*1.8+.13).r));
          for(int i=0;i<=8;i++){
            float z=float(i)*5.375-10.;
            for(int j=0;j<2;j++){
              vec3 l=vec3(j==0?-2.014:2.014,2.61,z)-P;
              float alignment=max(0.,dot(normalize(l),reflected));
              float image=pow(alignment,475.)*.56+pow(alignment,77.)*.09;
              bounce+=image*goldLux*bays[i][j]/(1.+.125*length(l));
            }
            if(i>=8)break;
            vec3 windowL=vec3(-2.61,3.04,z+2.6875)-P;
            float image=pow(max(0.,dot(reflected,normalize(windowL))),51.);
            bounce+=skylight*image*((i==5||i==2)?.15:.033);
            if(i%2==0){
              vec3 l=vec3(0.,bays[i].w,z+2.6875)-P;
              bounce+=goldLux*pow(max(0.,dot(reflected,normalize(l))),230.)*.135*bays[i].z;
            }
          }
          outgoingLight+=bounce*gloss*(.18+.82*pow(1.-abs(sight.y),2.));
        `:''}
        #include <opaque_fragment>
      `)
    }
    return m
  }
  function texture(w,h,draw,repeat=0){
    const c=document.createElement('canvas');c.width=w;c.height=h
    draw(c.getContext('2d'))
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
    if(repeat){map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.setScalar(repeat)}
    return map
  }
  function roughen(g,w,h,amp){
    const a=g.getImageData(0,0,w,h)
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=(y*w+x)*4
      const v=(random()-.5)*amp+6*sin(x*.068+y*.012)*cos(y*.073+x*.014)+3*cos(x*.21+y*.19)
      for(let j=0;j<3;j++)a.data[i+j]+=v
    }
    g.putImageData(a,0,0)
  }
  const floorMap=texture(1024,1024,g=>{
    g.fillStyle='#1d1b18';g.fillRect(0,0,1024,1024)
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const x=i*128,y=j*128
      const c=103+random()*40
      g.fillStyle='rgb('+c+','+c*.91+','+c*.79+')'
      g.beginPath();g.roundRect(x+1,y+1,125,125,1+random()*5);g.fill()
      g.strokeStyle='rgba(245,218,160,.38)';g.lineWidth=1.1
      g.beginPath();g.moveTo(x+4,y+125);g.lineTo(x+2,y+3);g.lineTo(x+125,y+3);g.stroke()
      for(let n=0;n<130;n++){
        g.fillStyle=random()<.5?'rgba(230,221,182,.08)':'rgba(16,13,9,.097)'
        g.fillRect(x+random()*125,y+random()*125,random()*9+1,random()*3+1)
      }
      for(let n=0;n<7;n++){
        g.save();g.translate(x+64,y+64);g.rotate(Math.floor(4*random())*PI/2)
        const t=random()*108-54
        g.fillStyle='rgba(50,42,30,.62)';g.beginPath();g.moveTo(t-7,63)
        g.lineTo(t-5,61);g.lineTo(t,55+random()*7);g.lineTo(t+6,63);g.fill()
        g.restore()
      }
      if(random()<.19){
        g.strokeStyle='rgba(28,18,14,.54)';g.lineWidth=1
        let v=x+random()*70+9;g.beginPath();g.moveTo(v,y+1)
        for(let i=1;i<18;i++){
          v+=random()*12-3.5;g.lineTo(Math.min(v,x+126),y+7.4*i)
        }
        g.stroke()
      }
    }
    roughen(g,1024,1024,34)
  },1/6.64)
  const oakMap=texture(512,512,g=>{
    g.fillStyle='#402e25';g.fillRect(0,0,512,512)
    for(let j=0;j<2300;j++){
      const t=random()*512,y=random()*512
      g.strokeStyle=random()<.5?'rgba(188,128,84,.21)':'rgba(16,8,3,.45)'
      g.lineWidth=random()*2;g.beginPath();g.moveTo(t-115,y)
      g.quadraticCurveTo(t,y+random()*10-5,t+124,y-1);g.stroke()
    }
    roughen(g,512,512,14)
  },.72)
  const wall=lit(materials.stone.clone()),trim=lit(materials.trim.clone()),shade=lit(materials.dark.clone())
  wall.color.setHex(0xb6a38c);trim.color.setHex(0xd5c2a7)
  const finish=(color,map,scale,metalness=0,roughness=.74)=>lit(new T.MeshStandardMaterial({color,map,bumpMap:map,bumpScale:scale,roughness,metalness}))
  const floor=lit(new T.MeshStandardMaterial({map:floorMap,bumpMap:floorMap,bumpScale:.044,roughness:.33}),true)
  const oak=finish(0xe6d7c7,oakMap,.021,0,.54),ebony=finish(0x846e70,oakMap,.014)
  const brass=finish(0xcda56e,materials.trim.map,.013,.37,.37)
  const iron=finish(0x54433b,materials.stone.map,.014,.5,.51)
  const light=new T.MeshBasicMaterial({color:new T.Color(2.97,1.66,.69)})
  const exterior=masonryKit({...ctx,scene:root})
  const kit=masonryKit({...ctx,scene:root,materials:{stone:wall,trim,glass:light}})
  const {box,drum,face,arch}=kit
  function rod(m,a,b,r,R=r,segments=6){
    const A=new T.Vector3(...a),B=new T.Vector3(...b)
    const u=B.clone().sub(A),len=u.length()
    if(len<.0001)return
    u.normalize()
    const axis=Math.abs(u.y)>.97?new T.Vector3(1,0,0):new T.Vector3(0,1,0)
    const v=axis.cross(u).normalize(),w=u.clone().cross(v)
    function pt(p,i,rad){
      const a=tau*i/segments
      return p.clone().addScaledVector(v,cos(a)*rad).addScaledVector(w,sin(a)*rad).toArray()
    }
    for(let i=0;i<segments;i++){
      const x=i*r*tau/segments,X=(i+1)*r*tau/segments
      face(m,pt(A,i,r),pt(A,i+1,r),pt(B,i+1,R),pt(B,i,R),[[x,0],[X,0],[X,len],[x,len]])
    }
  }
  const uv=[[0,0],[1,0],[1,1],[0,1]]
  function sidePanel(m,x,y,z,w,h,s){
    const a=z-s*w*.5,b=z+s*w*.5
    face(m,[x,y,a],[x,y,b],[x,y+h,b],[x,y+h,a],uv)
  }
  // Exterior masonry, open archways and slate roof.
  box(floor,0,11.5,-.07,0,6.18,43.57)
  const spring=4.48,rise=3.74
  for(const s of sides){
    const {stone,trim:cap,roof}=materials
    const x=s*3
    box(wall,x,11.5,-.09,8.65,.5,43.55);obstruction(x,11.5,.59,43.55)
    exterior.box(stone,3.32*s,11.5,-.09,8.78,.23,43.65)
    for(const y of [.15,1.13,8.47])exterior.box(cap,3.42*s,11.5,y,y+.25,.38,43.85)
    for(let i=0;i<=8;i++){
      const z=z0+i*bay
      exterior.box(stone,3.47*s,z,-.08,9.02,.74,.73)
      for(const y of [.1,1.44,7.04,8.9])exterior.box(cap,3.47*s,z,y,y+.23,.93,.94)
      exterior.drum(roof,3.47*s,z,9.13,11.56,.58,.013,6)
    }
    const za=-10.49,zb=33.49
    exterior.face(roof,[3.91*s,8.66,za],[0,12.56,za],[0,12.56,zb],[3.91*s,8.66,zb],[[0,0],[5.52,0],[5.52,44],[0,44]])
    exterior.face(roof,[3.91*s,8.65,zb],[0,12.55,zb],[0,12.55,za],[3.91*s,8.65,za],[[0,44],[5.52,44],[5.52,0],[0,0]])
    for(const z of [z0,z1]){
      box(wall,2.77*s,z,-.075,8.75,1.11,.55)
      obstruction(2.77*s,z,1.11,.55)
      box(trim,s*2.22,z,0,3.42,.39,.92)
      const u=z===z0?-.28:.28
      exterior.face(stone,[0,8.69,z+u],[3.88*s,8.69,z+u],[0,12.53,z+u],[0,12.53,z+u],[[0,0],[3.9,0],[0,3.9],[0,3.9]])
      exterior.face(stone,[0,12.53,z+u],[3.88*s,8.69,z+u],[0,8.69,z+u],[0,8.69,z+u],[[0,3.9],[3.9,0],[0,0],[0,0]])
      rod(cap,[s*3.81,8.87,z],[0,12.64,z],.215)
    }
  }
  for(const z of [z0,z1])arch(0,z,false,3.45,2.25,2.9,.55,8.8,.93,13)
  exterior.box(materials.trim,0,11.5,12.51,12.73,.29,44.09)
  // In a groin vault two identical pointed barrels share a diagonal joint.
  // A square grid through each bay preserves the arris and the courses.
  const arc=u=>spring+rise*Math.sqrt(Math.max(0,1-.53*u-.47*u*u))
  function web(u,v,c){return [half*u,arc(Math.min(Math.abs(u),Math.abs(v)))+.11,c+half*v]}
  function rib(a,b,c,thick){
    const point=u=>[u*a*half,arc(u),c+u*b*half]
    for(let i=0;i<14;i++){
      const f=i/14,g=(i+1)/14,p=point(1-f*f),q=point(1-g*g)
      rod(trim,p,q,thick,thick,8)
      if(thick>.125)rod(wall,[p[0],p[1]-.107,p[2]],[q[0],q[1]-.107,q[2]],.08)
    }
  }
  for(let i=0;i<=8;i++){
    const z=z0+i*bay
    for(const s of sides){
      const x=s*2.642
      drum(wall,x,z,0,spring,.322,.322,12)
      for(const a of sides)drum(trim,x-.206*s,z+a*.16,0,spring,.108,.108,8)
      for(const y of [0,.29,4.12,4.39]){
        drum(trim,x,z,y,y+.13,.407,.407,10,true)
        drum(wall,x,z,y+.13,y+.225,.354,.38,10,true)
      }
      rib(s,0,z,.167)
      obstruction(x,z,.8,.85)
    }
    if(i===8)break
    const c=z+half
    for(let r=-10;r<10;r++)for(let k=-10;k<10;k++){
      const p=web(k/10,r/10,c),q=web((k+1)/10,r/10,c),h=web((k+1)/10,(r+1)/10,c),l=web(k/10,(r+1)/10,c)
      const tx=v=>[v[0]+.27*v[1],v[2]+.34*v[1]]
      face(wall,p,q,h,l,[tx(p),tx(q),tx(h),tx(l)])
    }
    for(const a of sides)for(const b of sides)rib(a,b,c,.123)
    drum(trim,0,c,7.91,8.21,.218,.347,10,true)
    drum(brass,0,c,7.85,7.95,.136,.218,10,true)
  }
  // Gallery fittings
  const halos=[]
  function lantern(x,y,z,k,power,hung=false){
    const glass=new T.MeshBasicMaterial({color:new T.Color(.012+2.35*power,.015+1.1*power,.019+.329*power)})
    glass.name='Smoke-stained lantern'
    glass.customProgramCacheKey=()=> 'sconce glass'
    glass.onBeforeCompile=s=>{
      s.uniforms.lampTime=time
      s.vertexShader='varying vec3 wick;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwick=position;')
      s.fragmentShader='varying vec3 wick;uniform float lampTime;\n'+s.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       float wind=sin(lampTime*6.+wick.z*3.)+.44*cos(lampTime*11.1+wick.x);
       float dirt=sin(wick.x*30.+wick.z*20.)*.16+.66;
       diffuseColor.rgb*=dirt*(.94+.16*wind);
      `)
    }
    const piece=(m,l,h,r,R=r)=>drum(m,x,z,y+l*k,y+h*k,r*k,R*k,6,true)
    piece(brass,-.546,-.461,.023,.068)
    piece(iron,-.461,-.359,.068,.052)
    piece(iron,-.359,-.274,.052,.169)
    piece(brass,-.274,-.24,.169,.162)
    piece(glass,-.24,.245,.136,.206)
    piece(iron,.245,.279,.22,.236)
    piece(brass,.279,.314,.236,.227)
    piece(iron,.314,.498,.235,.034)
    piece(brass,.498,.584,.052,.021)
    for(let i=0;i<6;i++){
      const a=(i-.5)*PI/3
      const edge=(dy,r)=>[x+r*k*cos(a),y+dy*k,z+r*k*sin(a)]
      rod(iron,edge(-.26,.163),edge(.262,.243),.016*k)
      rod(brass,edge(.314,.267),edge(.493,.04),.009*k)
    }
    if(hung){
      rod(iron,[x,y+.55*k,z],[x,7.94,z],.027)
      for(const Y of [6.32,7.2,7.69])drum(brass,x,z,Y,Y+.08,.061,.048)
    }else{
      const sign=Math.sign(x)
      box(iron,x+sign*.29,z,y-.53,y-.14,.104,.168)
      rod(iron,[x,y-.42,z],[x+sign*.32,y-.4,z],.043)
      rod(brass,[x,y-.37,z],[x+sign*.31,y-.17,z],.016)
    }
    if(power>0)halos.push([x,y,z,k*2.29*power**.36,power])
  }
  for(let j=0;j<=8;j++){
    for(const a of sides)lantern(2.014*a,2.61,z0+j*bay,.81,bays[j][a<0?0:1])
    if(bays[j][3])lantern(0,bays[j][3],z0+half+j*bay,1.04,bays[j][2],true)
  }
  const haloMap=texture(128,128,g=>{
    const grad=g.createRadialGradient(64,64,0,64,64,64)
    for(const [t,a] of [[0,.71],[.14,.43],[.29,.20],[.53,.06],[1,0]])grad.addColorStop(t,'rgba(255,177,95,'+a+')')
    g.fillStyle=grad;g.fillRect(0,0,128,128)
  })
  const flare=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:haloMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),halos.length)
  halos.forEach((a,i)=>flare.setColorAt(i,new T.Color().setScalar(.48*a[4])))
  flare.frustumCulled=false
  root.add(flare)
  const dummy=new T.Object3D()
  // Pale leaded glass, deeply recessed and divided into three lights.
  const leadMap=texture(384,1024,g=>{
    g.beginPath();g.moveTo(0,1024);g.lineTo(0,313)
    g.quadraticCurveTo(12,107,192,0);g.quadraticCurveTo(372,107,384,313)
    g.lineTo(384,1024);g.clip()
    g.fillStyle='#1e232c';g.fillRect(0,0,384,1024)
    for(let j=0;j<47;j++)for(let i=-1;i<13;i++){
      const x=i*32+(j%2)*16,y=j*23
      const b=134+random()*65+20*sin(i*.5)*cos(j*.11)-y*.046
      g.fillStyle='rgb('+b*.84+','+b*.92+','+b+')'
      g.beginPath();g.moveTo(x,y-21);g.lineTo(x+14.5,y);g.lineTo(x,y+21);g.lineTo(x-14.5,y);g.fill()
    }
    g.strokeStyle='#212127';g.lineWidth=9
    for(const x of [64,192,320]){
      g.beginPath();g.moveTo(x-61,1024);g.lineTo(x-61,318)
      g.quadraticCurveTo(x-61,234,x,187);g.quadraticCurveTo(x+61,234,x+61,318)
      g.lineTo(x+61,1024);g.stroke()
    }
    for(const [x,y,r] of [[192,115,58],[105,179,39],[279,179,39]]){
      g.beginPath();g.arc(x,y,r,0,tau);g.stroke()
      g.lineWidth=4
      for(let i=0;i<4;i++){
        g.beginPath();g.arc(x+.47*r*cos(i*PI/2),y+.47*r*sin(i*PI/2),r*.402,0,tau);g.stroke()
      }
      g.lineWidth=9
    }
    roughen(g,384,1024,26)
  })
  const leaded=new T.MeshBasicMaterial({map:leadMap,color:new T.Color(.94,1,1.16),alphaTest:.5})
  const inward=liveGlass(leaded.clone(),'gallery',{stained:true})
  function reveal(x,c,r,low,y,high,k){
    for(const s of sides){
      const p=a=>[x,y+(high-y)*(1.46*a-.46*a*a),c+s*r*(1-a*a)]
      rod(trim,[x,low,c+r*s],p(0),k)
      for(let i=0;i<8;i++)rod(trim,p(i/8),p((i+1)/8),k)
    }
  }
  for(let i=0;i<8;i++){
    const c=z0+half+i*bay
    sidePanel(inward,-2.729,1.19,c,3.28,5.87,-1)
    reveal(-2.694,c,1.645,1.19,5.32,7.074,.133)
    reveal(-2.639,c,1.839,1.19,5.32,7.356,.074)
    for(const k of sides){
      for(const y of [1.1,4.01,5.34])drum(trim,-2.626,c+1.717*k,y,y+.131,.181,.172,8,true)
      box(wall,-2.648,c+.547*k,1.17,5.53,.193,.091)
      box(trim,-2.531,c+.547*k,1.17,5.53,.036,.05)
      sidePanel(leaded,3.446*k,1.29,c,3.24,5.87,-k)
    }
    box(trim,-2.571,c,1.081,1.226,.588,3.89)
    box(wall,-2.627,c,.912,1.081,.409,3.68)
    box(wall,-2.648,c,3.61,3.74,.183,3.36)
    for(const y of [2.28,4.834])box(iron,-2.699,c,y,y+.032,.047,3.28)
    for(const s of sides){
      box(ebony,s*2.681,c,.032,.809,.129,4.96)
      box(oak,s*2.628,c,.072,.164,.18,4.97)
      box(oak,s*2.594,c,.761,.861,.264,4.94)
      for(let k=-3;k<=3;k++)box(oak,s*2.58,c+k*.681,.155,.779,.096,.078)
    }
    // Substantial oak benches with turned legs and paneled backs.
    for(const side of [[1],[-1],sides,[-1],[1],[],[-1],[-1]][i]){
      const x=(2.23-[.07,.04,.11,.02,.19,0,.157,.045][i])*side
      const c=z0+half+i*bay+.31*sin(i*1.83+side)
      const length=[2.42,3.31,2.77,3.06,2.19,0,3.16,2.66][i]
      const angle=side*.066*sin(i*9.12)
      // Skew each bench about its own centre with a small yaw.
      const yawBox=(m,b,z,y0,y1,w,d)=>{
        const local=(u,h,v)=>[x+(b+u-x)*cos(angle)+(z+v-c)*sin(angle),h,c+(z+v-c)*cos(angle)-(b+u-x)*sin(angle)]
        const uv=[[0,0],[w,0],[w,d],[0,d]]
        const A=[[-w/2,d/2],[w/2,d/2],[w/2,-d/2],[-w/2,-d/2]]
        const pts=y=>A.map(([u,v])=>local(u,y,v))
        const p=pts(y0),q=pts(y1)
        face(m,...q,uv);face(m,...[...p].reverse(),uv)
        for(let j=0;j<4;j++){
          const k=(j+1)%4,L=j%2?d:w,H=y1-y0
          face(m,p[j],p[k],q[k],q[j],[[0,0],[L,0],[L,H],[0,H]])
        }
      }
      const postAt=(m,x0,z,y0,y1,r,t,n,cap)=>drum(m,x+(x0-x)*cos(angle)+(z-c)*sin(angle),c+(z-c)*cos(angle)-(x0-x)*sin(angle),y0,y1,r,t,n,cap)
      yawBox(ebony,x,c,.372,.476,.699,length)
      for(let j=-1;j<=1;j++)yawBox(oak,x+j*.224,c,.476,.501,.219,length-.02)
      yawBox(oak,x+.304*side,c,.48,.952,.098,length-.09)
      yawBox(ebony,x+.304*side,c,.913,.988,.163,length+.013)
      for(const u of sides){
        const z=c+u*(length*.5-.14)
        yawBox(ebony,x,z,.087,.147,.621,.131)
        yawBox(oak,x,z,.706,.784,.712,.107)
        for(const a of sides){
          const px=x+a*.244
          postAt(oak,px,z,0,.71,.065,.055)
          for(const y of [.09,.309,.541,.784])postAt(brass,px,z,y,y+.042,.073,.063,8,true)
        }
      }
      obstruction(x,c,.89,length+.08)
    }
  }
  // Alternate the corridor's loch landscapes with oil paintings from the
  // portrait gallery. Reuse their varnished materials and brushwork.
  const studies=portraits(T)
  function oil(index){
    if(index%2===0)return studies[[0,9,5,14][index/2]]
    const map=texture(320,448,g=>{
      const oval=(x,y,w,h,c)=>{
        g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fill()
      }
      const sky=g.createLinearGradient(0,0,0,448)
      sky.addColorStop(0,['#283849','#45322c','#333d34','#211e2a'][index%4])
      sky.addColorStop(.58,index%3?'#d59e67':'#8b9c98');sky.addColorStop(1,'#392319')
      g.fillStyle=sky;g.fillRect(0,0,320,448)
      oval(210-13*index,98+index*17,31,31,'#dec692')
      for(let i=0;i<170;i++){
        g.fillStyle='rgba(241,201,170,.05)';g.fillRect(random()*320,random()*270,9+random()*94,random()*7)
      }
      for(let j=0;j<5;j++){
        const hue=['#706250','#695443','#443930','#34302b','#241d19'][j]
        g.fillStyle=hue;g.beginPath();g.moveTo(0,448)
        for(let x=0;x<321;x++)g.lineTo(x,213+j*41+29*sin(x*.019+j+index)+9*sin(x*.065)+9*random())
        g.lineTo(320,448);g.fill()
        if(j===1)for(let k=0;k<9;k++){
          const x=89+k*14+19*cos(index),y=148+random()*80
          g.fillStyle=hue;g.fillRect(x,y,17,140);g.beginPath()
          g.moveTo(x-2,y);g.lineTo(x+9,y-64*random()-14);g.lineTo(x+18,y);g.fill()
          for(let l=0;l<6;l++){
            g.fillStyle=random()>.71?'#dcaf62':'#261b19';g.fillRect(x+6,y+6+14*l,3,8)
          }
        }
      }
      const edge=g.createRadialGradient(160,209,78,160,209,236)
      edge.addColorStop(0,'rgba(23,14,12,.05)');edge.addColorStop(1,'rgba(12,6,5,.92)')
      g.fillStyle=edge;g.fillRect(0,0,320,448)
      roughen(g,320,448,33)
    })
    const m=lit(new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x62503a}))
    return m
  }
  function frame(z,y,w,h,material){
    sidePanel(material,2.623,y,z,w,h,1)
    box(ebony,2.693,z,y-.149,y+h+.149,.114,w+.293)
    for(const a of sides){
      const top=y+(a+1)*h*.5
      for(const [m,off,t,b] of [[brass,.019,.046,2.59],[oak,.073,.074,2.594],[brass,.126,.041,2.557],[ebony,.168,.05,2.611]]){
        box(m,b,z+a*(w*.5+off),y-off,y+h+off,.098,t)
        box(m,b,z,top+a*off-t*.5,top+a*off+t*.5,.098,w+off*2+t)
      }
      for(const b of sides)rod(brass,[2.586,top,z+b*w*.5],[2.521,top+a*.152,z+b*(w*.5+.152)],.076,.047)
    }
    box(brass,2.493,z,y-.182,y-.054,.06,.452)
  }
  for(let i=0;i<8;i++){
    const z=z0+(i+.5)*bay
    frame(z+.31*sin(i*2.73),1.53+.22*sin(i*1.49),[2.4,1.98,1.65,2.4,1.9,2.44,1.71,2.38][i],2.84+.38*cos(i*2.143),oil(i))
    if(i%3===1){
      box(oak,2.26,z,.01,1.062,.74,3.16)
      box(ebony,2.21,z,1.062,1.164,.93,3.29)
      for(let k=-1;k<=1;k++){
        box(ebony,1.875,z+k,.11,1.01,.05,.88)
        box(oak,1.841,z+k,.19,.942,.085,.76)
        rod(brass,[1.795,.79,z+k+.23],[1.723,.79,z+k+.23],.042,.059)
      }
      obstruction(2.25,z,.94,3.31)
    }
  }
  exterior.finish('Slate coping and buttresses')
  kit.finish('Groin vault and gallery')
  const hall=root.children[root.children.length-1]
  updates.push((t,dt,camera)=>{
    time.value=t
    const p=camera.position
    hall.visible=Math.abs(p.x-X)<75&&p.y<79&&p.z>-95&&p.z<132
    flare.visible=hall.visible
    if(hall.visible){
      dummy.quaternion.copy(camera.quaternion)
      halos.forEach(([x,y,z,k],i)=>{
        const size=k*(1+.03*sin(t*5+i*34))
        dummy.position.set(x,y,z);dummy.scale.set(size,size,1);dummy.updateMatrix()
        flare.setMatrixAt(i,dummy.matrix)
      })
      flare.instanceMatrix.needsUpdate=true
    }
  })
}
