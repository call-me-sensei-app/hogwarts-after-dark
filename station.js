// Hogsmeade station. Heights in this file are relative to the platform.
export function build(ctx){
  const {THREE:T,scene,materials,rect,circle,floors,updates}=ctx
  const depot=new T.Group(),fine=new T.Group(),Y=32.25
  depot.name='Hogsmeade · railway station'
  depot.position.y=Y
  depot.add(fine);scene.add(depot)
  const {PI,cos,sin,abs,sqrt,atan2,hypot}=Math
  const half=PI/2
  let seed=1991
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const mat=(color,properties={})=>new T.MeshStandardMaterial({color,...properties})
  const basic=(color,properties={})=>new T.MeshBasicMaterial({color,...properties})
  const {stone,roof,trim,dark}=materials
  const metal=mat(0x253536,{metalness:.46,roughness:.42})
  const brass=mat(0xd5a368,{metalness:.35,roughness:.35,emissive:0x341c0c})
  const cream=mat(0xdec699),green=mat(0x30514a),oak=mat(0x604636),maroon=mat(0x6c2225)
  const snow=mat(0xdfe8f1,{roughness:.97}),rails=mat(0x7f7970,{roughness:.3,metalness:.45})
  const glass=basic(new T.Color(4.4,2.08,.69)),deep=basic(0x090b10)
  const canvas=(w,h,draw)=>{
    const c=document.createElement('canvas');c.width=w;c.height=h
    draw(c.getContext('2d'),w,h)
    const map=new T.CanvasTexture(c);map.anisotropy=8;map.colorSpace=T.SRGBColorSpace
    return map
  }
  function courses(brick){
    const t=canvas(768,768,(c,w,h)=>{
      c.fillStyle=brick?'#978271':'#3e3933'
      c.fillRect(0,0,w,h)
      const rows=brick?30:9,n=brick?13:5
      for(let j=0;j<rows;j++)for(let i=-1;i<n;i++){
        const x=w*(i+.5*(j%2))/n,y=j*h/rows
        c.fillStyle=brick?'hsl('+(18+rnd()*10)+' 33% '+(29+rnd()*14)+'%)':'hsl(35 9% '+(39+rnd()*10)+'%)'
        c.beginPath();c.roundRect(x+1,y+1,w/n-2,h/rows-2,2);c.fill()
        c.fillStyle='#ede4da32';c.fillRect(x+1,y+1,w/n-2,1.52)
      }
      const img=c.getImageData(0,0,w,h),d=img.data
      for(let i=0;i<d.length;i+=4){
        const v=(rnd()-.5)*34+5*sin((i/4|0)%w*.09)+5*sin(i/4/w*.13)
        d[i]+=v;d[i+1]+=v;d[i+2]+=v
      }
      c.putImageData(img,0,0)
    })
    t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(brick?.305:.24)
    return mat(0xffffff,{map:t,bumpMap:t,bumpScale:.11,roughness:brick?.92:.61})
  }
  const brick=courses(true),paving=courses(false)
  // Deposits shared by the brick joints, paving, painted iron and wood.
  // Finer, higher-contrast flecks expose primer at the edges of the paint.
  const gritData=new Uint8Array(256*256)
  let dirtSeed=94726
  for(let i=0;i<gritData.length;i++){
    dirtSeed=(Math.imul(dirtSeed,1664525)+1013904223)>>>0
    gritData[i]=dirtSeed>>>24
  }
  const grit=new T.DataTexture(gritData,256,256,T.RedFormat)
  grit.wrapS=grit.wrapT=T.RepeatWrapping
  grit.magFilter=T.LinearFilter;grit.minFilter=T.LinearMipmapLinearFilter
  grit.generateMipmaps=true;grit.needsUpdate=true
  // Pools from the platform lamps, and a narrow wash below the ticket windows.
  for(const m of [brick,paving,metal,green,cream,oak,maroon,rails,snow]){
    const paint=[green,cream,maroon,metal].includes(m)
    m.customProgramCacheKey=()=>paint?'station-enamel':'station-lamps'
    m.onBeforeCompile=s=>{
      s.uniforms.stGrit={value:grit}
      s.fragmentShader='uniform sampler2D stGrit;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 stP=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition-vec3(0.,32.25,0.);
        vec3 stN=transpose(mat3(viewMatrix))*normal;
        float stLampX=clamp(floor((stP.x-1.)/6.),-3.,9.)*6.+4.;
        vec3 stLight=vec3(stLampX,3.85,420.16)-stP;
        float stEnergy=max(0.,dot(stN,normalize(stLight)))*max(0.,1.-length(stLight)/7.5);
        float stFace=min(abs(stP.z-416.),abs(stP.z-400.));
        float stWash=(1.-smoothstep(.0,4.5,stFace))*max(0.,1.-abs(stP.y-1.7)/4.);
        stWash*=1.-smoothstep(23.,27.,abs(stP.x-22.));
        stWash*=.36+.64*pow(.5+.5*cos((stP.x-22.)*1.57),2.);
        outgoingLight+=diffuseColor.rgb*vec3(1.,.54,.21)*(stEnergy*1.66+stWash*.88);
        vec2 stUv=stP.xz+stP.y*vec2(.65,.38);
        float stFine=texture2D(stGrit,stUv*.319).r;
        float stPatina=.39*texture2D(stGrit,stUv*.0017).r+
          .34*texture2D(stGrit,stUv*.0092).r+.27*stFine;
        float stStain=texture2D(stGrit,vec2((stP.x+stP.z)*.024,stP.y*.00095)).r;
        float stBlotch=smoothstep(.53,.82,stPatina+.116*(stStain-.5));
        outgoingLight*=mix(vec3(1.),vec3(.41,.43,.37),stBlotch)*(.8+.38*stFine);
        if(stP.y< -1.015&&abs(stP.z-427.)<1.52){
          // Reflected skylight and the uneven streaks of oil on the rail
          // are visible even in deep shade beneath the engine.
          float edge=smoothstep(-1.094,-1.035,stP.y);
          float catchLight=.16+.84*pow(abs(cos(stP.x*.87+.23*stPatina)),3.);
          float wear=.28+.53*stPatina+.43*stFine;
          vec3 railTint=mix(vec3(.13,.119,.112),vec3(.22,.28,.34),edge);
          outgoingLight+=railTint*wear*(.19+.17*max(0.,stN.y)+edge*(.54+.87*catchLight));
          outgoingLight+=edge*vec3(.15,.081,.029)*exp(-.88*abs(stP.x-stLampX));
        }
        ${paint?`
          float stChip=smoothstep(.74,.89,stFine*.57+stPatina*.27+stStain*.16);
          outgoingLight=mix(outgoingLight,vec3(.094,.057,.03)*(.74+stEnergy),stChip*.77);
        `:`
          float stSoot=smoothstep(11.,14.,stP.y)*(1.-smoothstep(0.,2.,abs(abs(stP.z-408.)-2.61)));
          outgoingLight*=1.-stSoot*(.35+.45*stPatina);
        `}
        #include <opaque_fragment>
      `)
    }
  }
  // Batch by finish with metric UVs, so repeated masonry keeps its scale.
  const cube=new T.BoxGeometry(),rod=new T.CylinderGeometry(1,1,1,9),cone=new T.ConeGeometry(1,1,8)
  const quad=new T.PlaneGeometry(),gem=new T.SphereGeometry(1,10,6)
  const tmp=new T.Object3D(),p=new T.Vector3(),n=new T.Vector3(),batch=new Map()
  let parent=depot
  function piece(g,m,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    const key=m.uuid+parent.id
    if(!batch.has(key))batch.set(key,{m,group:parent,xyz:[],norm:[],uv:[],idx:[]})
    const {xyz,norm,uv,idx}=batch.get(key),start=xyz.length/3
    tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,ry,rz,'YXZ');tmp.updateMatrix()
    const a=g.attributes
    for(let i=0;i<a.position.count;i++){
      p.fromBufferAttribute(a.position,i).applyMatrix4(tmp.matrix)
      n.fromBufferAttribute(a.normal,i)
      const u=a.uv.getX(i),v=a.uv.getY(i)
      if(g===cube) uv.push(u*(n.x?d:w),v*(n.y?d:h))
      else uv.push(u,v)
      n.divide(tmp.scale).normalize().applyQuaternion(tmp.quaternion)
      xyz.push(p.x,p.y,p.z);norm.push(n.x,n.y,n.z)
    }
    if(g.index)for(const j of g.index.array)idx.push(start+j)
    else for(let i=0;i<a.position.count;i++)idx.push(start+i)
  }
  const box=(...args)=>piece(cube,...args)
  const cyl=(m,x,y,z,r,h)=>piece(rod,m,x,y,z,r,h,r)
  const beam=(m,x,y,u,v,z,w,d=w)=>box(m,(x+u)/2,(y+v)/2,z,w,hypot(x-u,y-v)+.019,d,0,0,atan2(x-u,v-y))
  const rail=(m,z,y,u,v,x,w,d=w)=>box(m,x,(y+v)/2,(z+u)/2,w,hypot(z-u,y-v)+.019,d,atan2(u-z,v-y))
  function arch(m,x,y,z,r,h,w,d,side=false){
    let a=-r,b=0
    for(let j=1;j<=20;j++){
      const u=-r*cos(j*PI/20),v=h*sin(j*PI/20)
      if(side)rail(m,z+a,y+b,z+u,y+v,x,d,w)
      else beam(m,x+a,y+b,x+u,y+v,z,w,d)
      a=u;b=v
    }
  }
  function triangle(m,x,y,z,w,h,d,rot=0){
    const path=new T.Shape()
    path.moveTo(-w/2,0);path.lineTo(w/2,0);path.lineTo(0,h);path.closePath()
    const g=new T.ExtrudeGeometry(path,{depth:d,bevelEnabled:false})
    piece(g,m,x,y,z,1,1,1,0,rot)
  }
  function sign(text,w,h,color='#173335',accent='#f2e2bb',font='Georgia,serif'){
    const map=canvas(1024,Math.max(96,Math.round(1024*h/w)),(c,W,H)=>{
      c.fillStyle=color;c.fillRect(0,0,W,H)
      c.strokeStyle=accent;c.lineWidth=4;c.strokeRect(8,8,W-16,H-16)
      c.lineWidth=1.5;c.strokeRect(15,15,W-30,H-30)
      c.fillStyle=accent;c.textBaseline='middle';c.textAlign='center'
      c.font='bold '+H*.58+'px '+font;c.fillText(text,W/2,H*.54,W*.895)
      for(const x of [27,W-27])for(const y of [27,H-27]){
        c.beginPath();c.arc(x,y,4,0,2*PI);c.fill()
      }
      for(let i=0;i<3400;i++){
        c.fillStyle=i%2?'#ffffff18':'#0000001c'
        c.fillRect(W*rnd(),H*rnd(),rnd()*4,1.31)
      }
    })
    map.name=text
    return basic(new T.Color(1.27,1.07,.8),{map})
  }
  const name=sign('H O G S M E A D E',6.44,1.05,'#4d151d')
  const exit=sign('↑   VILLAGE  &  CARRIAGES   ↑',5.54,.62)
  const boards=[sign('TICKET  OFFICE',3.45,.6),sign('WAITING  ROOM',3.45,.6)]
  function board(m,x,y,z,w,h,turn=0){
    box(metal,x,y,z,w+.076,h+.076,.118,0,turn)
    piece(quad,m,x+.061*sin(turn),y,z+.061*cos(turn),w,h,1,0,turn)
  }
  const glows=[]
  function lamp(x,y,z,scale=1){
    const s=scale
    box(glass,x,y,z,.297*s,.48*s,.297*s)
    for(const f of [-1,1])for(const t of [-1,1])box(metal,x+.155*f*s,y,z+.155*t*s,.043*s,.555*s,.043*s)
    box(metal,x,y-.26*s,z,.411*s,.073*s,.41*s)
    box(brass,x,y+.25*s,z,.429*s,.073*s,.429*s)
    piece(cone,metal,x,y+.407*s,z,.344*s,.279*s,.344*s)
    cyl(metal,x,y+.541*s,z,.045*s,.22*s)
    glows.push([x,y,z,s])
  }

  // Railway, chairs, sleepers and double-headed rails. The rail head is
  // 22 centimetres above grade and the track uses standard gauge.
  box(dark,22,-1.251,427,164,.109,3.39)
  for(let f of [-1,1]){
    const z=427+f*.7175
    box(rails,22,-1.057,z,164,.054,.085)
    box(metal,22,-1.125,z,164,.108,.053)
    box(rails,22,-1.169,z,164,.03,.156)
  }
  parent=fine
  for(let j=0;j<252;j++){
    const x=-59+j*.646
    box(oak,x,-1.203,427,.257,.117,2.77,0,(rnd()-.5)*.025)
    for(const s of [-1,1]){
      box(metal,x,-1.157,427+.72*s,.202,.049,.327)
      cyl(metal,x,-1.122,427+.844*s,.037,.061)
      if(sin(j*8.84+s)>.18){
        const t=.5+.5*sin(j*31.79)
        box(snow,x,-1.143,427+s*(1.34-.16*t),.21+.041*t,.01+t*.019,.14+.28*t,.015,s*.068)
      }
    }
  }
  parent=depot
  // Tunnel portals with voussoirs, retaining walls and snow-covered rock.
  const tunnel=new T.Shape()
  tunnel.moveTo(-3,0);tunnel.lineTo(3,0);tunnel.lineTo(3,3.6);tunnel.absarc(0,3.6,3,0,PI,false);tunnel.closePath()
  const mouth=new T.ShapeGeometry(tunnel,16)
  const boulder=new T.DodecahedronGeometry(1,0)
  for(const s of [-1,1]){
    const x=22+s*81
    rect(x,427,5.6,21)
    box(stone,x,3.2,427,4.02,9.1,17.8)
    box(trim,x,7.69,427,4.42,.44,18.45)
    box(snow,x,7.97,427,4.52,.22,18.59)
    piece(mouth,deep,x-s*2.017,-1.25,427,1,1,1,0,-s*half)
    for(const f of [-1,1]){
      box(trim,x-2.11*s,.52,427+f*3.31,.66,3.56,.66)
      box(stone,x-2.12*s,2.76,427+f*6.76,1.14,8.02,1.45)
      box(trim,x-2.12*s,6.87,427+f*6.76,1.31,.36,1.78)
    }
    arch(trim,x-2.11*s,2.35,427,3.29,3.3,.615,.69,true)
    for(let j=0;j<16;j++){
      const z=416+rnd()*22,y=rnd()*2.8+3.1,a=rnd()*3+2.6
      piece(boulder,dark,x+s*4,y, z,a,a*1.44,a*1.13)
      piece(boulder,snow,x+s*4,y+.26,z,a*1.01,a*1.46,a*1.14)
    }
  }
  // The platform and approach steps have the same dimensions as the walk mesh.
  box(stone,22,-.682,420.615,98,1.185,9.23)
  box(paving,22,-.061,420.615,98,.122,9.23)
  box(stone,22,-.682,407,48,1.185,18)
  box(paving,22,-.061,407,48,.122,18)
  for(let j=0;j<98;j++){
    const x=-26.5+j
    box(trim,x,-.055,425.017,.99,.142,.425)
    box(cream,x,.007,424.516,.99,.014,.078)
  }
  for(let j=0;j<8;j++)box(paving,22,-1.25+(j+1)*.078125,394.25+j*.5,11.6,(j+1)*.15625,.501)
  floors.push((x,z)=>{
    if(x>=-27&&x<=71&&z>=416&&z<=425.23)return Y
    if(x>=-2&&x<=46&&z>=398&&z<=416)return Y
    if(x>=16.2&&x<=27.8&&z>=394&&z<398)return 31+(z-394)*.3125
    if(abs(z-427)<1.4&&x>=-59&&x<=103)return 31.22
  })
  for(let f of [-1,1]){
    box(stone,22+f*6.02,-.54,396,.434,1.58,4.05)
    box(snow,22+f*6.02,.3,396,.467,.116,4.18)
    rect(22+f*6.02,396,.44,4)
    cyl(metal,22+f*6.02,1.57,395.12,.085,2.55)
    lamp(22+f*6.02,3.11,395.12,1.21)
    const x=22+12.97*f
    box(brick,x,3.33,408,21.94,6.66,16)
    rect(x,408,21.94,16)
    for(const y of [.42,3.88,6.46])box(trim,x,y,408,22.28,y===.42?.84:.24,16.32)
  }
  // Station house
  const faceMap=canvas(512,512,(c,w,h)=>{
    c.translate(256,256)
    const fade=c.createRadialGradient(0,0,4,0,0,256)
    fade.addColorStop(0,'#fff6cd');fade.addColorStop(.85,'#fce2ab');fade.addColorStop(1,'#87714b')
    c.fillStyle=fade;c.fillRect(-256,-256,512,512)
    c.fillStyle=c.strokeStyle='#221a12'
    for(const r of [248,219,144,138,23]){c.beginPath();c.arc(0,0,r,0,2*PI);c.lineWidth=r===248?9:3;c.stroke()}
    c.font='bold 47px Georgia,serif';c.textAlign='center';c.textBaseline='middle'
    const numerals=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
    for(let j=0;j<60;j++){
      c.fillRect(-2,-246,4,j%5===0?25:12)
      if(j%5===0)c.fillText(numerals[j/5],0,-181)
      c.rotate(PI/30)
    }
    for(const [a,r] of [[-1,136],[1.096,202]]){
      c.save();c.rotate(a)
      c.fillRect(-6,-r,12,r+40)
      c.beginPath();c.moveTo(0,-r);c.lineTo(-18,-r+43);c.lineTo(0,-r+72);c.lineTo(18,-r+43);c.fill()
      c.restore()
    }
    c.beginPath();c.arc(0,0,15,0,2*PI);c.fill()
  })
  const face=basic(new T.Color(1.44,1.02,.66),{map:faceMap})
  const dial=new T.CircleGeometry(1,52),bezel=new T.TorusGeometry(1,.074,6,36)
  function clock(x,y,z,r,a){
    const d=sin(a),e=cos(a)
    piece(dial,face,x,y,z,r,r,1,0,a)
    piece(bezel,brass,x+.014*d,y,z+.014*e,r,r,r,0,a)
    piece(bezel,metal,x-.03*d,y,z-.03*e,r*1.14,r*1.14,r*1.45,0,a)
  }
  const sash=canvas(256,512,(c,w,h)=>{
    const warm=c.createLinearGradient(0,0,0,h)
    warm.addColorStop(0,'#8e5736');warm.addColorStop(.38,'#ffd689');warm.addColorStop(.73,'#f7a84b');warm.addColorStop(1,'#77482a')
    c.fillStyle=warm;c.fillRect(0,0,w,h)
    for(let j=0;j<130;j++){
      c.fillStyle=rnd()<.5?'#452c1913':'#fffac815'
      c.fillRect(rnd()*w,0,1+rnd()*4,h)
    }
    c.fillStyle='#281f18'
    for(let i=1;i<4;i++)c.fillRect(64*i-3,0,6,h)
    for(let j=1;j<7;j++)c.fillRect(0,j*73-3,w,7)
    for(let j=0;j<14000;j++){
      c.fillStyle=j%2?'#fafeff16':'#18090927';c.fillRect(rnd()*w,rnd()*h,2,2)
    }
  })
  const panes=[.39,.83,1.5].map(v=>basic(new T.Color(v,v*.91,v*.75),{map:sash}))
  function windowAt(x,y,z,w,h,rot,door=false){
    const c=cos(rot),s=sin(rot)
    const at=(m,a,b,f,W,H,D)=>box(m,x+a*c+f*s,y+b,z-a*s+f*c,W,H,D,0,rot)
    const fill=h*(door?.52:1),base=h-fill
    at(green,0,h/2,.126,w+.23,h+.19,.21)
    piece(quad,panes[Math.floor(rnd()*3)],x+s*.246,y+base+fill*.5,z+c*.246,w,fill,1,0,rot)
    at(cream,0,h+.15,.185,w+.49,.181,.328)
    if(!door)at(trim,0,-.13,.203,w+.426,.211,.472)
    at(green,0,h*.5,.27,.076,h,.065)
    for(const f of [-1,1]){
      at(cream,(w/2+.107)*f,h*.5,.13,.141,h+.118,.232)
      if(door) {
        at(oak,w*.247*f,base*.5,.24,w*.398,base*.765,.05)
        at(green,w*.247*f,base*.5,.272,w*.31,base*.668,.042)
        at(brass,f*.14,.98,.354,.048,.233,.091)
      }
    }
    if(abs(c)>.95)arch(trim,x,y+h+.205,z+c*.196,w*.614,.37,.147,.24)
  }
  for(const f of [-1,1]){
    const z=408+8*f,a=f===1?0:PI
    for(const side of [-1,1]){
      for(let i=0;i<5;i++){
        const x=22+side*(5.66+i*4.06)
        windowAt(x,i===1?0:.93,z,i===1?1.75:1.52,i===1?2.87:1.99,a,i===1)
        windowAt(x,4.34,z,1.319,1.45,a)
        if(i===1)board(boards[side===1?1:0],x,3.728,z+f*.329,3.45,.6,a)
        if(i<4)box(trim,x+side*2.03,3.25,z,.32,6.5,.344)
      }
    }
    for(let i=-2;i<=2;i++){
      const x=22+23.94*f
      windowAt(x,.92,408+i*3,1.44,2.07,f*half)
      windowAt(x,4.44,408+i*3,1.26,1.23,f*half)
    }
    // Street and platform ends of the undercroft.
    arch(trim,22,3.54,z+.18*f,3.05,2.56,.44,.68)
    arch(green,22,3.51,z+.37*f,2.901,2.38,.13,.32)
    for(let k=-1;k<=1;k+=2){
      box(trim,22+k*3.162,1.81,z+.18*f,.566,3.62,.69)
      for(let y of [.29,3.43])box(trim,22+k*3.162,y,z+.18*f,.85,.31,.994)
      for(let i=0;i<16;i++){
        const p=(i+.5)/16*half
        const level=3.52+2.608*cos(p)
        box(brick,22+3.026*k*sin(p),(level+6.7)*.5,z-.146*f,.343,6.7-level,.31)
      }
    }
    box(brick,22,6.59,z-.29*f,6.16,.756,.601)
    box(trim,22,6.46,z,6.119,.24,.333)
    board(name,22,7.684,z+.43*f,6.44,1.05,a)
    for(let s of [-1,1])box(green,22+s*2.74,7.27,z+.284*f,.12,1.42,.23)
  }
  for(let k=0;k<=4;k++){
    const z=400.62+k*3.68
    arch(stone,22,3.54,z,2.94,2.44,.19,.3)
    for(const s of [-1,1])box(stone,22+s*2.931,1.775,z,.244,3.55,.308)
    if(k%2===1){
      cyl(metal,22,5.211,z,.032,1.861)
      lamp(22,4.37,z)
    }
  }
  box(oak,22,6.431,408,6,.424,16)
  board(exit,22,4.021,416.53,5.54,.62)
  for(const s of [-1,1])cyl(metal,22+s*1.889,5.135,416.53,.028,1.708)
  // Snow on slate, layered bargeboards and tall clustered brick chimneys.
  for(const f of [-1,1]){
    box(roof,22,9.296,408+f*4.175,49.6,.304,10.74,f*.586)
    box(snow,22,9.526,408+f*4.254,49.83,.173,10.86,f*.586)
    box(green,22,6.29,408+8.679*f,49.85,.325,.316)
    for(const s of [-1,1]){
      rail(cream,408,12.266,408+f*8.787,6.316,22+24.83*s,.239,.223)
      rail(green,408,12.03,408+f*8.787,6.1,22+24.77*s,.23,.312)
    }
    triangle(brick,22+23.97*f,6.62,408,16,5.42,.22*f,half)
    windowAt(22+24.26*f,7.42,408,1.66,2.266,f*half)
    for(const s of [-1,1]){
      const x=22+f*(s===1?18.8:9.1),z=408+2.61*s
      box(brick,x,11.53,z,1.762,5.41,1.082)
      for(const y of [12.99,13.89,14.26])box(trim,x,y,z,2.007,.222,1.316)
      box(snow,x,14.434,z,2.02,.139,1.34)
      for(let i=-1;i<=1;i++){
        cyl(oak,x+i*.55,14.727,z,.206,.696)
        cyl(brick,x+i*.55,15.075,z,.248,.171)
        cyl(deep,x+i*.55,15.165,z,.178,.027)
      }
    }
    for(const x of [2,8,14,30,36,42]){
      const z=408+6.43*f
      box(brick,x,8.62,z,2.36,2.722,2.12)
      triangle(brick,x,9.97,z+1.046*f,2.417,1.454,.12*f)
      windowAt(x,8.383,z+1.13*f,1.23,1.272,f>0?0:PI)
      for(const s of [-1,1]){
        box(roof,x+s*.745,10.715,z-.295*f,2.215,.202,3.806,0,0,-s*.86)
        box(snow,x+s*.788,10.834,z-.295*f,2.26,.15,3.883,0,0,-s*.86)
      }
    }
  }
  box(snow,22,12.405,408,49.92,.32,.436)
  // Square clock tower straddles the passage, capped with a slate fleche.
  for(const f of [-1,1]){
    const z=408+f*5.38
    box(brick,22,10.186,z,7.32,7.181,5.578)
    for(let y of [8.648,12.441,13.577]){
      box(trim,22,y,z,7.629,.29,5.816)
      box(snow,22,y+.184,z,7.686,.141,5.901)
    }
    clock(22,10.691,z+2.893*f,1.519,f>0?0:PI)
    for(let s of [-1,1]){
      box(trim,22+s*3.38,10.32,z+f*2.645,.434,6.183,.45)
      piece(cone,roof,22+s*3.38,14.621,z+f*2.645,.556,2.601,.556)
      cyl(brass,22+s*3.38,16.01,z+f*2.645,.045,.735)
    }
    const cap=new T.CylinderGeometry(.224,1,1,4)
    piece(cap,roof,22,16.035,z,5.738,4.681,4.641,0,PI/4)
    piece(cap,snow,22,16.265,z,5.794,4.681,4.686,0,PI/4)
    cyl(metal,22,19.137,z,.856,1.616)
    cyl(glass,22,19.153,z,.886,1.095)
    for(let i=0;i<8;i++)cyl(metal,22+.884*sin(i*PI/4),19.157,z+.884*cos(i*PI/4),.071,1.283)
    piece(cone,roof,22,21.31,z,1.28,3.057,1.28)
    cyl(brass,22,23.091,z,.064,1.49)
    piece(gem,brass,22,23.233,z,.229,.229,.229)
  }
  // Platform canopy
  for(let k=-3;k<=10;k++){
    const x=1+6*k
    for(const z of [421.4,416.47]){
      if(z<419&&x>=-2&&x<=46)continue
      cyl(metal,x,2.51,z,.102,5.02)
      cyl(green,x,.58,z,.172,1.16)
      for(const y of [.14,1.14,2.63,2.78,4.15])cyl(brass,x,y,z,y<2?.205:.153,.086)
      box(metal,x,.107,z,.485,.214,.485)
      circle(x,z,.238)
      for(let f of [-1,1])rail(metal,z,3,z+f*2,4.65,x,.102)
    }
    box(metal,x,4.41,419.88,.177,.225,9.081)
    if(k===10)continue
    arch(metal,x+3,2.733,421.4,2.976,1.652,.161,.163)
    arch(green,x+3,2.716,421.4,2.806,1.502,.072,.123)
    for(let f of [-1,1]){
      const a=x+3+f*2.33
      piece(bezel,brass,a,4.072,421.41,.23,.23,.41)
      for(let i=1;i<=5;i++){
        const u=3-i*.204,bottom=2.733+1.652*sqrt(1-u*u/9)
        box(green,x+3+f*u,(4.47+bottom)/2,421.4,.046,4.47-bottom,.081)
      }
    }
    cyl(metal,x+3,4.748,420.16,.024,1.469)
    lamp(x+3,3.85,420.16,1.16)
  }
  for(const f of [-1,1]){
    box(roof,22,5.009,419.815+2.196*f,79.31,.141,4.667,.294*f)
    box(snow,22,5.162,419.815+2.237*f,79.43,.155,4.743,.294*f)
    box(green,22,4.387,419.815+4.48*f,79.39,.276,.221)
    box(cream,22,4.194,419.815+4.48*f,79.39,.101,.232)
    for(let j=0;j<=39;j++)rail(metal,419.815,5.583,419.815+4.48*f,4.245,-17+2*j,.083,.171)
  }
  box(green,22,4.446,421.4,78.264,.227,.204)
  box(snow,22,5.82,419.815,79.46,.214,.284)
  for(const x of [-8,4,22,40,52]){
    board(name,x,3.389,418.547,6.44,1.05)
    for(let f of [-1,1])cyl(metal,x+2.56*f,4.596,418.547,.026,1.495)
  }
  for(const x of [-11,16,34,58]){
    const z=419.54
    cyl(metal,x,4.691,z,.046,1.531)
    piece(rod,metal,x,3.439,z,.579,.309,.579,0,0,PI*.5)
    for(const f of [-1,1])clock(x+.16*f,3.439,z,.534,half*f)
    piece(gem,brass,x,2.796,z,.086,.122,.086)
  }
  // Platform furniture and oversize station boards at each end.
  for(const x of [-21,65]){
    board(name,x,2.46,419.132,6.44,1.05)
    board(name,x,2.46,418.93,6.44,1.05,PI)
    box(snow,x,3.048,419.024,6.78,.112,.409)
    for(const f of [-1,1]){
      const u=x+f*3.384
      box(green,u,1.638,419.026,.185,3.277,.212)
      piece(gem,brass,u,3.24,419.026,.168,.168,.168)
      circle(u,419.026,.12)
    }
  }
  for(let k=0;k<=22;k++){
    const x=-26+4*k
    if(x>-3&&x<47)continue
    box(green,x,.615,416.36,.157,1.24,.157)
    if(k===22)continue
    for(const y of [.283,1.076])box(green,x+2,y,416.36,4,.124,.121)
    box(snow,x+2,1.159,416.36,4.01,.075,.146)
    for(let i=1;i<16;i++)box(metal,x+i*.25,.627,416.36,.041,1.249,.041)
  }
  for(const x of [-14,-8,3.9,15.95,28,40.23,52,58]){
    const z=417.46
    rect(x,z,2.86,.716)
    for(let j=-2;j<=2;j++){
      box(oak,x,.506,z+.124*j,2.87,.078,.107)
      box(oak,x,.914+.105*j,z-.334-.012*j,2.87,.092,.065,.097)
    }
    for(let f of [-1,1]){
      const a=x+1.121*f
      box(metal,a,.359,z,.102,.664,.74)
      rail(metal,z-.276,.45,z-.374,1.224,a,.091)
      box(metal,a,.724,z,.11,.055,.68)
    }
  }
  parent=fine
  for(let j=0;j<325;j++){
    const x=-17.4+j*.243
    box(cream,x,4.102,424.319,.148,.208,.15)
    if(rnd()<.61)piece(cone,snow,x,4.223-rnd()*.107,424.424,.042+rnd()*.029,.185+rnd()*.49,.034,PI)
  }
  for(const x of [-10,1.63,7.98,17.946,30.685,44,53.751,62]){
    const z=x>0&&x<46?417.957:420.921
    rect(x,z,1.735,.89)
    for(let i=0;i<3;i++){
      const a=x+(i===2?.578:-.32),b=.226+(i===1?.432:0),w=i===2?.66:.973
      box([oak,maroon,green][i],a,b,z,w,.429,.626)
      for(const f of [-1,1]){
        box(metal,a+f*w*.346,b,z,.058,.443,.652)
        box(brass,a+f*w*.346,b+.069,z+.343,.087,.106,.046)
        box(brass,a+.131*f,b+.274,z,.036,.126,.039)
      }
      box(oak,a,b+.317,z,.316,.041,.043)
      box(brass,a,b+.036,z+.331,.107,.092,.048)
    }
  }
  const notice=basic(new T.Color(1.14,.985,.792),{map:canvas(512,694,(c,w,h)=>{
    c.fillStyle='#c7ac79';c.fillRect(0,0,w,h);c.strokeStyle='#492c1e'
    c.lineWidth=6;c.strokeRect(11,11,w-22,h-22)
    c.fillStyle='#402014';c.textAlign='center';c.font='bold 42px Georgia, serif';c.fillText('DEPARTURES',256,86)
    c.font='23px Georgia, serif';c.fillText('H O G S M E A D E',256,123)
    for(let j=0;j<10;j++){
      const y=177+j*46
      c.fillRect(32,y-22,448,1);c.textAlign='left'
      c.fillText(['Edinburgh','London','Inverness','Perth','Fort William'][j%5],46,y+12)
      c.textAlign='right';c.fillText(String(7+j).padStart(2,'0')+' : '+(j%2?'25':'05'),451,y+12)
    }
    c.textAlign='center';c.fillText('ALL TRAINS • PLATFORM ONE',256,650)
  })})
  for(const x of [14.31,29.69]){
    board(notice,x,2.002,416.186,1.341,1.819)
    box(snow,x,2.972,416.17,1.522,.089,.26)
  }
  const halo=canvas(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    for(const [t,v] of [[0,1],[.18,.59],[.43,.165],[1,0]])g.addColorStop(t,'rgba(255,156,58,'+v+')')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  const glow=new T.InstancedMesh(quad,basic(0xffffff,{map:halo,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),glows.length)
  glow.frustumCulled=false;fine.add(glow)
  for(const {group,m,xyz,norm,uv,idx} of batch.values()){
    const g=new T.BufferGeometry()
    for(const [s,a,k] of [['position',xyz,3],['normal',norm,3],['uv',uv,2]])g.setAttribute(s,new T.Float32BufferAttribute(a,k))
    g.setIndex(idx)
    const mesh=new T.Mesh(g,m)
    mesh.castShadow=group===depot&&!m.isMeshBasicMaterial
    mesh.receiveShadow=!m.isMeshBasicMaterial
    group.add(mesh)
  }
  updates.push((time,dt,camera)=>{
    const d=hypot(camera.position.x-22,camera.position.z-409)
    fine.visible=d<160
    depot.visible=d<890
    if(!fine.visible)return
    tmp.quaternion.copy(camera.quaternion)
    glows.forEach(([x,y,z,s],i)=>{
      tmp.position.set(x,y,z)
      tmp.scale.setScalar(3.41*s+.093*cos(i+time*4.57))
      tmp.updateMatrix();glow.setMatrixAt(i,tmp.matrix)
    })
    glow.instanceMatrix.needsUpdate=true
  })
}
