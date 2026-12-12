import {liveGlass} from './windows.js'
// Material studies shared by the two book collections. The marks are drawn
// after the title and foil, so abrasions take the gilding off with the hide.
export function agePaper(g,w,h,rnd){
  g.save();g.beginPath();g.rect(0,0,w,h);g.clip()
  const r=Math.min(w,h)
  for(const side of [-1,1]){
    g.save()
    if(side<0){g.translate(w,h);g.rotate(Math.PI)}
    for(const axis of [0,1]){
      const fade=g.createLinearGradient(0,0,axis?0:r*.27,axis?r*.27:0)
      fade.addColorStop(0,'rgba(72,32,8,.70)');fade.addColorStop(.24,'rgba(109,54,15,.32)')
      fade.addColorStop(1,'rgba(156,96,27,0)')
      g.fillStyle=fade;g.fillRect(0,0,w,h)
    }
    g.restore()
  }
  // Capillary tide marks with darker rims, plus foxing concentrated within
  // the damp fibres. Every page receives different damage along its edges.
  for(let j=0;j<7;j++){
    const x=j%2?w*rnd():rnd()<.5?0:w,y=j%2?rnd()<.5?0:h:h*rnd()
    const radius=r*(.12+.31*rnd())
    const wash=g.createRadialGradient(x,y,.001,x,y,radius)
    for(const [f,a] of [[0,.45],[.67,.19],[.83,.29],[.92,.12],[1,0]])
      wash.addColorStop(f,'rgba(110,48,8,'+a+')')
    g.fillStyle=wash;g.fillRect(x-radius,y-radius,2*radius,2*radius)
    for(let k=0;k<69;k++){
      const a=rnd()*6.283,d=radius*Math.sqrt(rnd())
      g.fillStyle=k%4?'rgba(100,44,16,.36)':'rgba(75,40,14,.64)'
      g.beginPath();g.arc(x+d*Math.cos(a),y+d*Math.sin(a),.6+r*(rnd()**3)*.011,0,6.283);g.fill()
    }
  }
  g.restore()
}
export function abrade(g,w,h,rnd,isSpine=false){
  g.save();g.beginPath();g.rect(0,0,w,h);g.clip()
  const size=Math.min(w,h)
  function patch(x,y,r,light){
    const path=[]
    for(let i=0;i<26;i++){
      const t=i*Math.PI/13,d=r*(.62+.56*rnd())
      path.push([x+Math.cos(t)*d,y+Math.sin(t)*d*.64])
    }
    g.beginPath()
    for(const [u,v] of path)g.lineTo(u,v)
    g.closePath()
    g.fillStyle=light?'rgba(162,108,64,.86)':'rgba(48,24,10,.81)';g.fill()
    g.strokeStyle=light?'rgba(228,187,129,.66)':'rgba(219,154,88,.56)'
    g.lineWidth=Math.max(.55,r*.065);g.stroke()
    for(let j=0;j<13;j++){
      const [u,v]=path[j*2]
      g.strokeStyle=j%3?'rgba(65,30,9,.68)':'rgba(238,196,129,.73)'
      g.lineWidth=.6+rnd()*1.38;g.beginPath();g.moveTo(u,v)
      g.lineTo(u+rnd()*r*.43,v-rnd()*r*.21);g.stroke()
    }
  }
  for(let i=0;i<(isSpine?7:16);i++){
    const d=rnd()<.5
    const x=d?w*rnd():(rnd()<.5?.036:.964)*w
    const y=d?(rnd()<.5?.035:.965)*h:rnd()*h
    patch(x,y,size*(isSpine?.032+.135*rnd():.023+.041*rnd()),i%3!==1)
  }
  patch(rnd()<.5?0:w,rnd()<.5?0:h,size*(isSpine?.36:.154),true)
  // A narrow split, with the peeled lining exposed on one side.
  const a=.14+.74*rnd(),b=rnd()<.5?0:1
  g.beginPath();g.moveTo(w*a,h*b)
  for(let i=1;i<=12;i++)g.lineTo(w*a+size*(i*.014+.04*(rnd()-.5)),h*b+(1-2*b)*size*i*.026)
  g.strokeStyle='rgba(230,192,144,.75)';g.lineWidth=Math.max(1,size*.019);g.stroke()
  g.strokeStyle='#301a11';g.lineWidth=Math.max(.8,size*.01);g.stroke()
  g.restore()
}

// The west library. Coordinates are metres from the library's centre line.
export function build({scene, THREE:T, rect, circle, materials, updates, floors}) {
  const {stone,trim,roof,dark,glass} = materials
  const wing = new T.Group()
  wing.name = 'West wing • library and celestial gallery'
  wing.position.set(-50,40,0)
  scene.add(wing)
  const inside = new T.Group()
  wing.add(inside)
  let seed = 513
  const rnd = () => (seed = Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const {PI,sin,cos,atan2,hypot}=Math
  const sides=[-1,1]
  const lambert=(color,emissive=0)=>new T.MeshLambertMaterial({color,emissive})
  // Anisotropic grain from a seamless, warped height field. All timbers use
  // the same cut with independent offsets, and follow their own long axis.
  function timberMap(){
    const w=1024,h=512,area=w*h
    const density=new Float32Array(area)
    const data=new Uint8Array(area*4)
    for(const [cols,rows,amp] of [[4,8,25],[4,32,31],[16,64,20],[8,128,21],[32,256,21],[64,512,19],[512,512,9]]){
      const vals=Float32Array.from({length:cols*rows},()=>rnd()*2-1)
      for(let j=0;j<h;j++){
        const v=j*rows/h,k=v|0,f=v-k,blend=f*f*(3-2*f),base=k*cols,next=((k+1)%rows)*cols
        for(let i=0;i<w;i++){
          const u=i*cols/w,l=u|0,g=u-l,t=g*g*(3-2*g),r=(l+1)%cols
          density[i+j*w]+=amp*((1-blend)*((1-t)*vals[base+l]+t*vals[base+r])+blend*((1-t)*vals[next+l]+t*vals[next+r]))
        }
      }
    }
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=x+y*w,idx=i*4
      const a=x*2*PI/w,b=y*2*PI/h
      const knotA=(x-317)**2/18300+(y-143)**2/1000
      const knotB=(x-758)**2/8038+(y-364)**2/699
      const knot=Math.min(knotA,knotB)
      const v=y+2.3*sin(a*3+b*5)+5.4*sin(a+b)+1.3*sin(a*7+b*3)+sin(a*9+b*9)*.56+
        (y<258?y-143:y-364)*(-1.28)*Math.exp(-knot)
      const iy=(v+h)|0,f=v+h-iy
      const grain=density[x+w*(iy%h)]*(1-f)+density[x+w*((iy+1)%h)]*f
      const ring=sin(v*2*PI*39/h+.024*grain)
      const checks=Math.max(0,sin(v*.859+grain*.014))**26*Math.max(0,sin(2*a+3*b))**3
      const age=sin(2*a+b)*cos(a-3*b)
      const tone=Math.max(31,Math.min(248,166+grain*1.26+15*ring-34*Math.max(0,ring)**12+
        (rnd()-.5)*31-102*Math.exp(-knot*7)-71*checks+age*17))
      data[idx]=tone;data[idx+1]=tone;data[idx+2]=tone*(.97+age*.046);data[idx+3]=255
    }
    const map=new T.DataTexture(data,w,h)
    map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping
    map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
    map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true
    return map
  }
  const grain=timberMap()
  function wood(color,emissive,roughness){
    return new T.MeshStandardMaterial({map:grain,bumpMap:grain,bumpScale:.027,color,roughness,emissive,emissiveMap:grain})
  }
  const oak=wood(0x687073,0x141923,.63), ebony=wood(0x40484d,0x0f141d,.54), walnut=wood(0x938d7a,0x21212a,.44)
  const limestone=trim.clone()
  limestone.color.setHex(0xd5c1a0)
  limestone.emissive.setHex(0x3f3021)
  limestone.emissiveMap=trim.map
  limestone.bumpScale=.056
  const rib=limestone.clone()
  rib.color.setHex(0x9a8b76)
  rib.emissive.setHex(0x211a15)
  const gold=new T.MeshStandardMaterial({color:0xc4a273,metalness:.52,roughness:.36,emissive:0x39230c})
  const hideLeather=painted(384,384,g=>{
    const a=g.createImageData(384,384)
    for(let j=0;j<384;j++)for(let i=0;i<384;i++){
      const u=(i+j)*Math.PI/96,v=(i-j)*Math.PI/96
      const p=Math.abs(sin(u)*sin(v))
      const l=60+126*p**.23+28*sin(i*197+j*41+sin(i*14.29)*11)
      a.data.set([l,l*.97,l*.92,255],(j*384+i)*4)
    }
    g.putImageData(a,0,0)
  }).map
  hideLeather.wrapS=hideLeather.wrapT=T.RepeatWrapping
  const leather=new T.MeshStandardMaterial({color:0x63352c,map:hideLeather,bumpMap:hideLeather,bumpScale:.004,roughness:.63})
  const stud=new T.SphereGeometry(1,10,8)
  const cast=new T.CylinderGeometry(1,1,1,20)

  const rug=runner()
  const fire=new T.MeshBasicMaterial({color:new T.Color(2.98,1.13,.22)})
  const block=(x,z,w,d)=>rect(x-50,z,w,d)
  const batches = new Map()
  let parent=wing,bevelEnabled=true,chairPose=null
  const cube=new T.BoxGeometry(), oct=new T.CylinderGeometry(1,1,1,8), cone=new T.CylinderGeometry(.02,1,1,8), gem=new T.IcosahedronGeometry(1,0)
  const moulding=new T.BoxGeometry(1,1,1,3,3,3)
  // Bake transforms and metric wall UVs once. Each material is a single draw.
  const tmp=new T.Object3D(), p=new T.Vector3(), n=new T.Vector3()
  function piece(mat,geo,x,y,z,w,h,d,rx=0,ry=0,rz=0,edition=0,part=''){
    const id=mat.uuid+parent.id
    if(!batches.has(id)) batches.set(id,{mat,parent,vs:[],ns:[],us:[],is:[]})
    const {vs,ns,us,is}=batches.get(id), off=vs.length/3
    tmp.position.set(x,y,z); tmp.rotation.set(rx,ry,rz);tmp.scale.set(w,h,d)
    if(chairPose){
      tmp.position.sub(chairPose.at).applyQuaternion(chairPose.turn).add(chairPose.at)
      tmp.quaternion.premultiply(chairPose.turn)
    }
    tmp.updateMatrix()
    const isWood=mat===oak||mat===walnut||mat===ebony
    // Quarter-round arrises on broad structural timbers and desk edges. The
    // inner vertices sit on the tangent planes, preserving flat face normals.
    const size=Math.min(w,h,d)
    const furnishing=parent===inside&&Math.abs(x)<7.51&&y<1.7&&z>14
    const bevel=(bevelEnabled&&geo===cube&&(isWood||mat===leather)&&size>(furnishing?.05:.095)&&Math.max(w,h,d)>(furnishing?.28:1.45))?Math.min(size*(furnishing?.25:.13),.034):0
    const {position,normal,uv}=(bevel?moulding:geo).attributes, m=tmp.matrix
    const phase=(x*7.412+y*9.217+z*2.137)%1
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i)
      n.fromBufferAttribute(normal,i)
      if(bevel){
        const X=Math.sign(p.x),Y=Math.sign(p.y),Z=Math.sign(p.z)
        const normalX=n.x,normalY=n.y
        n.set(Math.abs(p.x)>.45?X:0,Math.abs(p.y)>.45?Y:0,Math.abs(p.z)>.45?Z:0).normalize()
        p.set(X*(w*.5-bevel),Y*(h*.5-bevel),Z*(d*.5-bevel)).addScaledVector(n,bevel)
        if(furnishing){
          const worn=1.51+sin(phase*89+X*12+Y*9+Z*23)
          if(isWood&&Math.abs(n.y)<.93){
            p.x-=X*bevel*worn*.19
            p.z-=Z*bevel*worn*.14
          }
          if(mat===leather)p.y+=Y*.007*cos(p.x*5)*cos(p.z*4)
          if(h>.4&&w<.12)p.x*=Y<0?.81:1
        }
        const u=normalX?p.z:p.x,v=normalY?p.z:p.y
        const longer=(normalX?d:w)>(normalY?d:h)
        us.push((longer?u:v)*.231+phase,(longer?v:u)*.757+phase*.83)
        p.applyQuaternion(tmp.quaternion).add(tmp.position)
      }else p.applyMatrix4(m)
      if(bevel)n.applyQuaternion(tmp.quaternion)
      else if(part){
        // Local atlas coordinates for boards, spine, edge tooling and leaves.
        const X=(edition%4)*512,Y=Math.floor(edition/4)*1024
        let u=uv.getX(i),v=uv.getY(i),top=0,size=646
        if(part==='spine'||part==='standing'){
          top=656;size=125
          if(part==='standing')[u,v]=[v,1-u]
        }else if(part==='pages'||part==='openPages'){
          top=789;size=146
          if(part==='openPages'&&n.x)[u,v]=[v,u]
        }else if((part==='board'&&!n.y)||(part==='back'&&!n.z)){
          top=944;size=72
          if(part==='back'&&n.x)[u,v]=[v,u]
        }
        us.push((X+4+504*u)/2048,1-(Y+top+3+(size-6)*(1-v))/2048)
      }
      else if(geo===panelGeo)us.push(uv.getX(i),uv.getY(i))
      else if(mat===rug)us.push(p.x/3.52+.5,(p.z-p.y)/3.52)
      else if(isWood&&geo===cube){
        const W=n.x?d:w,H=n.y?d:h
        const u=uv.getX(i)*W,v=uv.getY(i)*H
        us.push((W>=H?u:v)*.231+phase,(W>=H?v:u)*.757+phase*.83)
      }
      else if(geo===cube) us.push(uv.getX(i)*(n.x?d:w),uv.getY(i)*(n.y?d:h))
      else us.push(uv.getX(i)*w*5,uv.getY(i)*h)
      if(!bevel)n.divide(tmp.scale).normalize().applyQuaternion(tmp.quaternion)
      vs.push(p.x,p.y,p.z);ns.push(n.x,n.y,n.z)
    }
    if(bevel)for(const k of moulding.index.array)is.push(k+off)
    else if(geo.index) for(const k of geo.index.array)is.push(k+off)
    else for(let i=0;i<position.count;i++)is.push(i+off)
  }
  const box=(m,...a)=>piece(m,cube,...a)
  const panelGeo=new T.PlaneGeometry()
  function panel(m,x,y,z,w,h,turn=0) {
    piece(m,panelGeo,x,y,z,w,h,1,0,turn)
  }
  function painted(w,h,paint,light=0,cut=0){
    const c=document.createElement('canvas')
    c.width=w;c.height=h
    paint(c.getContext('2d'))
    const map=new T.CanvasTexture(c)
    map.anisotropy=4
    map.colorSpace=T.SRGBColorSpace
    return light ? new T.MeshBasicMaterial({map,alphaTest:cut,color:new T.Color(light,light,light)}) :
      new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x65605a})
  }
  // Silk and wool stair runner. Warp and weft cross a faded arabesque field
  // with a compass motif taken from the central armillary.
  function runner(){
    const {map}=painted(1024,1024,g=>{
      g.fillStyle='#691b24';g.fillRect(0,0,1024,1024)
      function band(x,w,color){
        g.fillStyle=color;g.fillRect(x,0,w,1024);g.fillRect(1024-x-w,0,w,1024)
      }
      function compass(x,y,r,spokes,colour,fill){
        g.save();g.translate(x,y)
        g.fillStyle=fill;g.strokeStyle=colour;g.lineWidth=Math.max(.95,r*.025)
        g.beginPath()
        for(let j=0;j<spokes;j++){
          const f=2*PI*j/spokes,t=f+PI/spokes
          g.lineTo(r*cos(f),r*sin(f));g.lineTo(.54*r*cos(t),.54*r*sin(t))
        }
        g.closePath();g.fill();g.stroke()
        g.beginPath();g.arc(0,0,r*.34,0,PI*2);g.stroke()
        g.restore()
      }
      for(let j=0;j<=8;j++)for(let i=0;i<8;i++){
        const x=64+128*i,y=128*j
        g.strokeStyle='#812c31';g.lineWidth=3.5;g.beginPath()
        g.moveTo(x-64,y);g.quadraticCurveTo(x-4,y-4,x,y-64)
        g.quadraticCurveTo(x+4,y-4,x+64,y);g.quadraticCurveTo(x+4,y+4,x,y+64)
        g.quadraticCurveTo(x-4,y+4,x-64,y);g.stroke()
        compass(x,y,32,8,'#933c34','#60151b')
        compass(x+64,y+64,16,6,'#a25139','#83292b')
      }
      for(const [x,w,color] of [[0,128,'#351a25'],[7,4,'#c89959'],[15,9,'#743437'],[30,3,'#d3a157'],[96,4,'#d3a157'],[108,12,'#79272c'],[116,2,'#dda35e'],[134,3,'#db9b5c']])band(x,w,color)
      for(const x of [64,960]){
        for(let j=0;j<=16;j++)compass(x,j*64,29,8,'#ca9b5d',j%2?'#753131':'#535749')
        for(let j=0;j<128;j++){
          g.fillStyle='#a07243';g.fillRect(x-50,j*8,8,3);g.fillRect(x+45,j*8,8,3)
        }
      }
      for(const y of [0,512,1024]){
        compass(512,y,191,12,'#bb7542','#802932')
        compass(512,y,147,12,'#a36039','#382129')
        compass(512,y,108,12,'#bc7846','#76272a')
        compass(512,y,60,8,'#d8a960','#623128')
        for(const x of [259,765])compass(x,y,68,8,'#9b5936','#5c2024')
        for(const x of [326,698])compass(x,y+256,92,8,'#a34c34','#64222a')
      }
      const im=g.getImageData(0,0,1024,1024),d=im.data
      for(let i=0;i<1024*1024;i++){
        const x=i%1024,y=i>>10
        const wear=.92+.082*cos(x*.0245+y*.01227)+.039*sin(x*.06136-y*.06749)
        const fiber=wear*(1+.18*(x%2)-.12*(y%2)+.39*(rnd()-.5))
        for(let j=0;j<3;j++)d[i*4+j]=d[i*4+j]*fiber+4*rnd()
      }
      g.putImageData(im,0,0)
    })
    map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8
    return new T.MeshStandardMaterial({color:0xc1bfc8,map,emissiveMap:map,emissive:0x292537,bumpMap:map,bumpScale:.005,roughness:.96})
  }
  const shaft=(m,x,y,z,r,h,g=oct)=>piece(m,g,x,y,z,r,h,r)
  function line(m,x,y,z,u,v,b,w,d=w){
    const dx=u-x,dy=v-y,dz=b-z
    if(!dx) box(m,x,(y+v)/2,(z+b)/2,w,d,hypot(dy,dz),-atan2(dy,dz))
    else if(!dz) box(m,(x+u)/2,(y+v)/2,z,hypot(dx,dy),w,d,0,0,atan2(dy,dx))
    else box(m,(x+u)/2,y,(z+b)/2,hypot(dx,dz),w,d,0,-atan2(dz,dx))
  }
  function flush(){
    for(const {mat,parent,vs,ns,us,is} of batches.values()){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(vs,3))
      g.setAttribute('normal',new T.Float32BufferAttribute(ns,3))
      g.setAttribute('uv',new T.Float32BufferAttribute(us,2))
      g.setIndex(is)
      const mesh=new T.Mesh(g,mat)
      mesh.receiveShadow=true
      mesh.castShadow=parent===wing&&mat!==glass&&mat!==fire
      parent.add(mesh)
    }
    batches.clear()
  }
  // Steep slate roof and gable walls with a vaulted south doorway.
  box(stone,0,9,-6.5,30,18,1);block(0,-6.5,30,1)
  box(stone,0,13,32.5,30,10,1)
  for(const s of sides){
    box(stone,s*9,4,32.5,12,8,1);block(s*9,32.5,12,1)
    box(stone,s*14.5,9,13,1,18,38);block(s*14.5,13,1,38)
    box(trim,s*14.6,17.8,13,1.45,.58,40)
    line(roof,s*15.65,17.7,13,0,31.5,13,.65,40.8)
    for(const z of [-6.5,32.5]){
      const a = 13.2/15
      line(trim,0,31.75,z,s*15.45,31.75-a*15.45,z,.53,1.34)
      for(let j=0;j<15;j++) box(stone,s*(j+.5),18+(15-j)*a/2,z,1,(15-j)*a,1)
      for(const x of [6,13.4]){
        const H=x===6?27:21
        box(stone,x*s,H/2,z+.22*Math.sign(z),1.05,H,1.8)
        for(const y of [1,7,17,H-.35]) box(trim,x*s,y,z+.22*Math.sign(z),1.34,.4,2)
        shaft(trim,x*s,H+1.85,z,.83,4,cone)
        shaft(gold,x*s,H+4,z,.08,.65)
      }
    }
    for(let i=0;i<7;i++){
      const z=-6.5+6.5*i
      box(stone,s*15,9.5,z,1.56,19,1.16)
      for(const y of [1,7,11,18.9])box(trim,s*15,y,z,1.88,.38,1.44)
      shaft(roof,s*15,21.45,z,.84,4.9,cone)
      shaft(trim,s*15,24,z,.11,.68)
    }
    for(let i=0;i<9;i++){
      const f=i/9,g=(i+1)/9
      const x=3*cos(f*1.24)-f*.97, X=3*cos(g*1.24)-g*.97
      const y=4+4*sin(f*1.24)/sin(1.24),Y=4+4*sin(g*1.24)/sin(1.24)
      box(stone,s*(x+X)/2,(8.1+y)/2,32.5,x-X,8.1-y,1)
      line(trim,s*x,y,32.5,s*X,Y,32.5,.49,1.85)
    }
    box(trim,s*3,2,32.5,.49,4,1.85)
  }
  box(trim,0,31.55,13,.62,.53,41)
  // Painted leaded glass. The same cathedral wheel is viewed from each side
  // of the clerestory, framed by concentric rings of carved limestone.
  const circlePath=(g,x,y,r)=>{g.beginPath();g.arc(x,y,r,0,2*PI)}
  const jewels=['#62ceda','#224e8a','#22477e','#e58b46','#ba434a','#fff9c7','#296495','#f0c65c']
  const rose=painted(768,768,g=>{
    g.translate(384,384)
    circlePath(g,0,0,383);g.fillStyle='#162434';g.fill()
    for(let ring=0;ring<12;ring++){
      const count=ring<3?16:64
      for(let i=0;i<count;i++){
        const theta=i*2*PI/count, a=theta+.005,b=theta+2*PI/count-.005
        g.beginPath();g.arc(0,0,ring*32+1,a,b);g.arc(0,0,ring*32+31,b,a,true)
        g.fillStyle=ring%3===2?'#dd843c':jewels[(rnd()*jewels.length)|0]
        g.fill()
      }
    }
    for(let i=0;i<16;i++){
      g.rotate(PI/8)
      g.beginPath();g.moveTo(58,0);g.bezierCurveTo(180,-36,292,-84,348,0);g.bezierCurveTo(292,84,180,36,58,0)
      g.lineWidth=12;g.strokeStyle='#111c2a';g.stroke()
      g.lineWidth=2;g.strokeStyle='#e69a39';g.stroke()
      for(let j=0;j<5;j++){
        const a=j*PI*.4
        circlePath(g,262+18*cos(a),18*sin(a),15)
        g.fillStyle='#ffdda2';g.fill();g.strokeStyle='#391c1c';g.stroke()
      }
    }
    for(const r of [26,76,89,358,377]){
      circlePath(g,0,0,r);g.strokeStyle='#172331';g.lineWidth=11;g.stroke()
      g.strokeStyle='#ffd98a';g.lineWidth=3;g.stroke()
    }
    circlePath(g,0,0,25);g.fillStyle='#fff2b2';g.fill()
  },2.3,.45)
  const lancet = painted(256,768,g=>{
    g.beginPath();g.moveTo(0,768);g.lineTo(0,230)
    g.quadraticCurveTo(0,77,128,0);g.quadraticCurveTo(256,77,256,230);g.lineTo(256,768)
    g.clip();g.fillStyle='#261a1a';g.fillRect(0,0,256,768)
    for(let j=0;j<36;j++)for(let i=-1;i<9;i++){
      const x=16+(j%2)*16+i*32,y=j*23
      g.fillStyle=(i===0||i===7||j<9)?jewels[Math.floor(rnd()*8)]:['#ffbf6d','#f3a447','#ffcf72','#fee89c'][rnd()*4|0]
      g.beginPath();g.moveTo(x,y-21);g.lineTo(x+15,y);g.lineTo(x,y+21);g.lineTo(x-15,y);g.fill()
    }
    g.strokeStyle='#30241c';g.lineWidth=9
    for(const x of [64,192]){
      g.beginPath();g.moveTo(x-62,768);g.lineTo(x-62,270);g.quadraticCurveTo(x-62,181,x,149)
      g.quadraticCurveTo(x+62,181,x+62,270);g.lineTo(x+62,768);g.stroke()
    }
    for(const r of [22,46]){circlePath(g,128,89,r);g.stroke()}
    for(const y of [322,536,749]){g.beginPath();g.moveTo(0,y);g.lineTo(256,y);g.stroke()}
  },1.55,.45)
  const moonGlass=liveGlass(lancet.clone(),'library',{stained:true})
  moonGlass.color.setRGB(.73,1.46,2.82)
  const moonRose=liveGlass(rose.clone(),'library',{stained:true})
  moonRose.color.setRGB(1.03,1.67,2.35)
  for(const [z,turn] of [[33,0],[-7,PI],[32,PI],[-6,0]]){
    const s=z===33||z===-6?1:-1
    const wheelY=z>0?15.4:14
    const interior=z===32||z===-6
    panel(interior?moonRose:rose,0,wheelY,z+s*.08,9.8,9.8,turn)
    for(let i=0;i<40;i++){
      const a=i*PI/20,b=(i+1)*PI/20
      for(const [r,t,m] of [[4.94,.36,trim],[5.23,.14,dark],[4.67,.095,gold]]){
        line(m,r*sin(a),wheelY+r*cos(a),z+s*.17,r*sin(b),wheelY+r*cos(b),z+s*.17,t,.38)
      }
    }
    for(const u of sides){
      for(const x of [8.37,10.98]){
        panel(interior?moonGlass:lancet,x*u,12.6,z+s*.09,2.3,7.7,turn)
        if(z===33||z===-7)panel(lancet,x*u,4.1,z+s*.09,2.3,5.2,turn)
      }
      box(trim,9.65*u,8.62,z+s*.11,5.85,.27,.52)
      box(trim,9.65*u,11.56,z+s*.11,.19,5.8,.36)
    }
    for(let i=-1;i<=1;i++){
      const h=5.6-1.9*Math.abs(i)
      panel(interior?moonGlass:lancet,i*2,21.1+h/2,z+s*.12,1.65,h,turn)
    }
  }
  for(const s of sides){
    for(let j=0;j<6;j++){
      const z=-3.25+j*6.5
      for(const i of [-1,0,1]){
        panel(lancet,15.08*s,12.3,z+i*1.58,1.42,6.8-.9*Math.abs(i),s*PI/2)
        panel(moonGlass,13.92*s,14.1,z+i*1.58,1.42,5.5-.9*Math.abs(i),-s*PI/2)
        panel(lancet,15.08*s,4.1,z+i*1.58,1.42,4.65-.6*Math.abs(i),s*PI/2)
      }
      for(const y of [1.59,8.75])box(trim,s*15.13,y,z,.38,.26,5.15)
      // Rows of dormers with peaked caps break up the broad slate roof.
      box(stone,s*10,23.3,z,2.5,3.15,2.1)
      panel(lancet,11.3*s,23.62,z,1.34,2.24,s*PI/2)
      shaft(roof,s*10,26.54,z,1.93,3.42,cone)
      shaft(gold,s*10,28.42,z,.075,1)
    }
    for(const z of [-3.25,13,29.25]){
      box(stone,s*3.9,30,z,1.5,7,2.3)
      for(const y of [32.7,33.5])box(trim,s*3.9,y,z,1.78,.3,2.65)
      for(const a of sides)shaft(dark,s*3.9,34,z+.56*a,.39,1.15)
    }
    for(const z of [-6.5,32.5]){
      const x=12.35*s
      shaft(stone,x,19,z,1.74,10)
      for(const y of [16.7,23.8,24.25])shaft(trim,x,y,z,1.91,.27)
      shaft(roof,x,28.7,z,2.18,9,cone)
      shaft(gold,x,33.6,z,.1,1.63)
      shaft(gold,x,33.65,z,.32,.44,gem)
    }
  }
  // North landing and reading galleries. The tall side parapets stop players
  // walking off the upper deck while leaving an open passage to the staircase.
  parent=inside
  box(oak,0,5.71,-2.45,28,.58,7.1)
  for(const s of sides){
    box(oak,s*11,5.71,16.55,6,.58,30.9)
    block(s*8,16.55,.23,30.9)
    block(s*5.53,1,4.98,.22)
    block(s*3,7.05,.22,12.1)
  }
  for(let i=0;i<30;i++){
    const h=(30-i)*.2,z=1.2+i*.4
    box(oak,0,h/2,z,6,h,.4)
    box(walnut,0,h-.055,z+.2,6,.11,.09)
    box(rug,0,h/2+.01,z+.06,3.5,h+.02,.41)
    box(gold,0,h+.038,z-.116,3.66,.032,.032)
  }
  floors.push((X,z,Y)=>{
    const x=Math.abs(X+50)
    if(x>14||z>32||z< -6)return
    if(x<=3 && z>=1&&z<=13) return (40+Math.ceil((13-z)/.4)*.2)
    if(Y>44.9&&(z<=1.1||x>=7.9))return 46
    return 40
  })
  // Rows of individual leather bindings, foil rules and hand-painted spine labels.
  const titles=['CELESTIAL TIDES','HERBARIUM','LUNAR ARTS','ENCHANTMENTS','THE MERIDIAN','BESTIARY','ARCANE SIGILS','ALCHEMY']
  const skins=['#254052','#455537','#702c35','#512846','#305554','#753d22','#3d2b55','#443223']
  const numerals=['I','II','III','IV','V','VI','VII','VIII']
  const bindings=painted(2048,2048,g=>{
    g.textAlign='center'
    for(let i=0;i<8;i++){
      g.save();g.translate(512*(i%4),1024*(i>>2))
      g.fillStyle=skins[i];g.fillRect(0,0,512,1024)
      const goldTone=['#e5b763','#fbd397','#edc075','#dbb681'][i%4]
      // Hand-tooled corners, double-ruled fillets and an individual seal.
      for(const margin of [12,21,42,48]){
        g.lineWidth=margin===21?6:2
        g.strokeStyle=goldTone;g.strokeRect(margin,margin,512-margin*2,646-margin*2)
      }
      for(const a of sides)for(const b of sides){
        g.save();g.translate(256-209*a,323-277*b);g.scale(a,b)
        for(let j=0;j<3;j++){
          g.beginPath();g.moveTo(0,114-j*16)
          g.bezierCurveTo(82-j*13,75,13,16,114,4+j*9);g.stroke()
          circlePath(g,24+14*j,52-14*j,5);g.fillStyle=goldTone;g.fill()
        }
        g.rotate(PI/4);g.strokeRect(15,-12,32,24);g.restore()
      }
      const dark='#241717'
      function letter(text,x,y,px,width){
        g.font='bold '+px+'px Georgia, serif'
        g.fillStyle=dark;g.fillText(text,x+2,y+3,width)
        g.fillStyle=goldTone;g.fillText(text,x,y,width)
      }
      letter(titles[i],256,150,51,364)
      letter('V O L .   '+numerals[i],256,498,24,240)
      letter('A R C H I V U M',256,559,19,245)
      g.save();g.translate(256,321)
      for(const r of [43,51,112,118,128]){
        circlePath(g,0,0,r);g.lineWidth=r===118?5:1.7;g.stroke()
      }
      for(let j=0;j<6+i;j++){
        g.rotate(2*PI/(6+i))
        g.beginPath();g.moveTo(0,109);g.bezierCurveTo(-29,74,7,37,0,12)
        g.bezierCurveTo(-7,37,29,74,0,109);g.stroke()
        circlePath(g,0,124,2);g.fill()
      }
      g.restore()
      // Rounded, ribbed binding and stamped spine title.
      g.fillStyle=dark;g.fillRect(84,677,344,79)
      g.strokeStyle=goldTone;g.lineWidth=3;g.strokeRect(91,684,330,65)
      letter(titles[i],256,730,34,307)
      for(const x of [22,38,72,440,474,490]){
        g.fillStyle='#26170f';g.fillRect(x-5,656,11,125)
        g.fillStyle=goldTone;g.fillRect(x-4,656,7,125)
      }
      const spineShade=g.createLinearGradient(0,656,0,781)
      spineShade.addColorStop(0,'rgba(17,9,6,.89)');spineShade.addColorStop(.35,'rgba(255,230,167,.22)')
      spineShade.addColorStop(.68,'rgba(255,213,149,.04)');spineShade.addColorStop(1,'rgba(8,3,1,.78)')
      g.fillStyle=spineShade;g.fillRect(0,656,512,125)
      for(let y=789;y<935;y++){
        const b=142+rnd()*101-23*cos(y*.046)
        g.fillStyle='rgb('+b+','+b*.846+','+b*.608+')';g.fillRect(0,y,512,1)
      }
      for(let k=0;k<1800;k++){
        g.fillStyle=rnd()<.37?'rgba(101,37,17,.39)':'rgba(41,41,28,.22)'
        g.fillRect(512*rnd(),789+146*rnd(),.6+rnd()*1.7,.9+rnd()*2)
      }
      for(const y of [952,966,999,1009]){
        g.fillStyle=goldTone;g.fillRect(0,y,512,4)
      }
      for(let j=0;j<24;j++){
        g.save();g.translate(9+21*j,983);g.rotate(PI/4);g.strokeRect(-5,-5,10,10);g.restore()
      }
      // Frayed hide along the hinge and small losses in the raised gilding.
      for(let j=0;j<310;j++){
        const x=randomizedEdge(j),y=rnd()*624
        g.strokeStyle=j%2?'rgba(242,186,117,.46)':'rgba(29,13,9,.69)'
        g.lineWidth=.6+rnd()*2.8;g.beginPath();g.moveTo(x,y)
        g.lineTo(x+rnd()*6-3,y+4+rnd()*11);g.lineTo(x+rnd()*11-5,y+19);g.stroke()
      }
      function randomizedEdge(j){return [9,22,482,497][j%4]+rnd()*16-8}
      for(let j=0;j<2000;j++){
        const x=rnd()*512,y=rnd()*653,edge=Math.min(x,y,512-x,653-y)
        g.fillStyle=edge<31?'rgba(238,198,131,.62)':'rgba(236,187,125,.086)'
        g.fillRect(x,y,rnd()*7,.6+rnd()*2)
      }
      abrade(g,512,646,rnd)
      g.save();g.translate(0,656);abrade(g,512,125,rnd,true);g.restore()
      g.save();g.translate(0,789);agePaper(g,512,146,rnd);g.restore()
      g.save();g.translate(0,944);abrade(g,512,72,rnd,true);g.restore()
      g.restore()
    }
    const im=g.getImageData(0,0,2048,2048),d=im.data
    for(let j=0;j<d.length;j+=4){
      const noise=(rnd()-.5)*29
      d[j]+=noise;d[j+1]+=noise;d[j+2]+=noise*.83
    }
    g.putImageData(im,0,0)
  })
  bindings.bumpMap=bindings.map;bindings.bumpScale=.005
  bindings.emissive.setHex(0x81766b);bindings.map.anisotropy=8
  // Twelve independent shelf strips. Record the dimensions of each binding
  // so the featured volumes can stand proud of the recessed books behind them.
  const strips=[]
  const books=painted(1536,3072,g=>{
    g.scale(1.5,1.5)
    const leather=['#99452b','#80402b','#75322d','#36475b','#485c52','#a55b2e','#733043','#ac713c','#4d3737','#315052','#b77c48']
    g.fillStyle='#1f100c';g.fillRect(0,0,1024,2048)
    for(let i=0;i<12;i++){
      const y=(i+1)*2048/12
      const row=[]
      strips.push(row)
      for(let x=0;x<1024;){
        const h=82+73*rnd(),w=19+42*rnd(),r=rnd()
        if(rnd()<.062){x+=w*.64;continue}
        if(x>23&&x+w<1001)row.push([x,w,h])
        g.save()
        if(rnd()<.18){
          const lean=(rnd()-.5)*.17
          g.transform(1,0,lean,1,-lean*y,0)
        }
        g.fillStyle=leather[Math.floor(rnd()*leather.length)]
        g.fillRect(x+1,y-h,w-2,h)
        g.fillStyle='#f7b568'
        for(const line of [.08,.12,.85,.89]){
          g.fillRect(x+3,y-line*h,w-6,1+2*r)
        }
        for(let j=0;j<22;j++){
          g.fillStyle=j%3?'rgba(235,184,108,.31)':'rgba(27,14,9,.56)'
          g.fillRect(x+2+rnd()*(w-5),y-h+2+rnd()*(h-4),.7+rnd()*1.7,1+rnd()*4)
        }
        g.fillStyle='rgba(26,12,9,.55)'
        g.fillRect(x+2,y-h*.75,w-4,h*.28)
        g.fillStyle='#e3b261'
        g.textAlign='center';g.font='bold 10px Georgia,serif'
        const title=titles[Math.floor(rnd()*8)].split(' ')
        title.forEach((word,n)=>g.fillText(word,x+w/2,y-h*.655+n*10,w-6))
        g.font='8px Georgia,serif'
        g.fillText('VOL. '+numerals[rnd()*8|0],x+w/2,y-h*.5,w-8)
        if(r>.48){
          circlePath(g,x+w*.5,y-h*.29,5);g.strokeStyle='#efbb6a';g.lineWidth=1.9;g.stroke()
        }
        const shine=g.createLinearGradient(x,0,x+w,0)
        shine.addColorStop(0,'rgba(9,2,0,.72)');shine.addColorStop(.27,'rgba(255,195,128,.15)')
        shine.addColorStop(1,'rgba(12,5,3,.48)')
        g.fillStyle=shine;g.fillRect(x,y-h,w,h)
        if(rnd()<.66){
          g.translate(x,y-h);abrade(g,w,h,rnd,true)
        }
        g.restore()
        x+=w+rnd()*1.78
      }
      const shadow=g.createLinearGradient(0,y-170,0,y)
      shadow.addColorStop(0,'rgba(12,6,3,.88)');shadow.addColorStop(.47,'rgba(12,6,3,.02)')
      shadow.addColorStop(1,'rgba(12,6,3,.26)');g.fillStyle=shadow;g.fillRect(0,y-170,1024,170)
    }
  })
  books.emissive.setHex(0x625b51)
  books.bumpMap=books.map
  books.bumpScale=.005
  books.map.anisotropy=8
  const raisedSpine=new T.PlaneGeometry(1,1,3,1)
  for(let i=0;i<8;i++){
    const u=i%4
    raisedSpine.attributes.position.setX(i,[-.5,-.38,.38,.5][u])
    raisedSpine.attributes.position.setZ(i,[0,1,1,0][u])
    raisedSpine.attributes.uv.setX(i,[0,.07,.93,1][u])
  }
  raisedSpine.computeVertexNormals()
  const floorMap=painted(1536,2048,g=>{
    g.fillStyle='#4d3629';g.fillRect(0,0,1536,2048)
    for(let i=0;i<32;i++)for(let j=0;j<24;j++){
      const tone=105+((i+j)%2)*64+rnd()*17
      g.fillStyle='rgb('+tone+','+tone*.79+','+tone*.59+')'
      g.fillRect(j*64+1,i*64+1,62.4,62.4)
      g.fillStyle='rgba(251,219,167,.33)'
      g.fillRect(j*64+1,i*64+1,62.4,1.3);g.fillRect(j*64+1,i*64+1,1.2,62)
      g.fillStyle='#39221d'
      g.beginPath();g.moveTo(j*64-7,i*64);g.lineTo(j*64,i*64+7);g.lineTo(j*64+7,i*64);g.lineTo(j*64,i*64-7);g.fill()
    }
    const ramp=g.createLinearGradient(0,0,1536,0)
    ramp.addColorStop(0,'rgba(15,6,0,.87)');ramp.addColorStop(.21,'rgba(15,6,0,.45)')
    ramp.addColorStop(.32,'rgba(15,6,0,.03)');ramp.addColorStop(.68,'rgba(15,6,0,.03)')
    ramp.addColorStop(.79,'rgba(15,6,0,.45)');ramp.addColorStop(1,'rgba(15,6,0,.87)')
    g.fillStyle=ramp;g.fillRect(0,0,1536,2048)
    for(let i=0;i<46000;i++){
      g.fillStyle=rnd()<.5?'rgba(5,2,0,.06)':'rgba(255,211,177,.06)'
      g.fillRect(rnd()*1536,rnd()*2048,1+8*rnd(),1+rnd()*2)
    }
    const im=g.getImageData(0,0,1536,2048),d=im.data
    for(let j=0;j<2048;j++){
      const vein=sin(j*.041)*5+sin(j*.096)*1.7+sin(j*.012)*13
      for(let i=0;i<1536;i++){
        const k=(j*1536+i)*4
        const n=sin(i*.04+j*.023+vein*.17)
        const v=(rnd()-.5)*16+n*5-8*Math.max(0,n)**20
        d[k]+=v;d[k+1]+=v;d[k+2]+=v
      }
    }
    g.putImageData(im,0,0)
    function contact(x,z,w,h,density){
      g.save();g.translate((x+14)*(1536/28),(z+6)*(2048/38))
      g.scale(w*1536/28,h*2048/38)
      const ao=g.createRadialGradient(0,0,0,0,0,1)
      ao.addColorStop(0,'rgba(15,8,4,'+density+')')
      ao.addColorStop(.48,'rgba(15,8,4,'+density*.57+')')
      ao.addColorStop(1,'rgba(15,8,4,0)')
      g.fillStyle=ao;g.fillRect(-1,-1,2,2);g.restore()
    }
    for(const s of sides){
      contact(s*3,13,.84,.71,.73)
      for(const z of [1,7.5,14,20.5,27])contact(s*8,z,1.25,1.08,.7)
      for(const z of [17.9,25.6]){
        const x=s*5.23
        contact(x,z,2.75,3.63,.76)
        for(const a of sides)for(const b of sides){
          contact(x+.78*a,z+1.9*b,.49,.49,.88)
          contact(x+1.36*a,z+1.12*b,.74,.71,.54)
          for(const i of sides)for(const j of sides)contact(x+1.36*a+i*.28,z+1.12*b+j*.28,.17,.17,.81)
        }
      }
    }
  })
  floorMap.bumpMap=floorMap.map;floorMap.bumpScale=.021
  floorMap.color.setHex(0xbbc3bf)
  floorMap.emissive.setHex(0x383a3d)
  piece(floorMap,panelGeo,0,.036,13,28,38,1,-PI/2)
  box(rug,0,.048,22.38,3.52,.02,19.24)
  box(rug,0,6.035,-1.49,3.52,.025,5.14)
  function casework(x,y,z,angle){
    bevelEnabled=false
    const dx=sin(angle),dz=cos(angle)
    const plank=(m,u,v,t,w,h,d)=>box(m,x+u*dz+t*dx,y+v,z-u*dx+t*dz,w,h,d,0,angle)
    plank(ebony,0,2.52,-.23,2.8,5.05,.45)
    const shelfHeight=4.52/12
    const first=Math.floor(12*rnd()),stride=[1,5,7,11][rnd()*4|0]
    for(let shelf=0;shelf<12;shelf++){
      const row=(first+stride*shelf)%12,base=y+.24+shelf*shelfHeight
      const uv=panelGeo.attributes.uv
      for(let k=0;k<4;k++)uv.setY(k,1-(row+(k>>1))/12)
      panel(books,x+dx*.012,base+shelfHeight/2,z+dz*.012,2.74,shelfHeight,angle)
      const candidates=strips[row]
      const step=4+Math.floor(rnd()*3)
      for(let j=rnd()*step|0;j<candidates.length;j+=step){
        const [a,w,h]=candidates[j]
        const u=((a+w/2)/1024-.5)*2.74
        const height=h/2048*4.52-.017
        piece(bindings,raisedSpine,x+dx*.013+u*dz,base+.023+height/2,z+dz*.013-u*dx,
          2.74*(w-1.2)/1024,height,.025+rnd()**2*.115,0,angle,(rnd()-.5)*.26,rnd()*8|0,'standing')
      }
    }
    for(let k=0;k<4;k++)panelGeo.attributes.uv.setY(k,1-(k>>1))
    for(let i=0;i<=12;i++)plank(oak,0,.24+i*4.52/12,.065,2.78,.043,.14)
    for(const s of sides){
      plank(walnut,s*1.36,2.6,.12,.135,4.96,.26)
      plank(ebony,s*1.36,2.6,.26,.05,4.78,.04)
      for(const v of [.48,4.51])plank(gold,s*1.36,v,.12,.16,.085,.31)
    }
    for(const v of [.115,4.91]){
      plank(oak,0,v,.12,2.88,.24,.41)
      plank(gold,0,v+.062,.33,2.9,.026,.046)
    }
    bevelEnabled=true
  }
  // Balusters, turned newel posts and continuous gilt rails.
  function rails(x,y,z,u,v,b,count){
    line(ebony,x,y+.11,z,u,v+.11,b,.22,.19)
    line(walnut,x,y+1.1,z,u,v+1.1,b,.14,.21)
    line(gold,x,y+1.18,z,u,v+1.18,b,.025,.09)
    for(let i=0;i<=count;i++){
      const f=i/count,px=x+(u-x)*f,py=y+(v-y)*f,pz=z+(b-z)*f
      const main=i%6===0||i===count
      if(main){
        box(oak,px,py+.625,pz,.19,1.25,.19)
        shaft(gold,px,py+1.3,pz,.163,.18,gem)
        box(walnut,px,py+.23,pz,.26,.44,.26)
      }else{
        box(oak,px,py+.56,pz,.072,1,.072)
        shaft(walnut,px,py+.51,pz,.096,.21,gem)
      }
    }
  }
  // Bundled limestone piers and recessed Gothic arches. Two rings of
  // voussoirs step into each reveal, continuing the flutes of the shaft.
  function pointedBay(x,z,span,spring,rise,width,depth){
    for(const s of sides){
      for(let i=0;i<6;i++){
        const a=i/6,b=(i+1)/6
        const za=z+s*span*.5*(1-a*a),zb=z+s*span*.5*(1-b*b)
        const ya=spring+rise*(1.46*a-.46*a*a),yb=spring+rise*(1.46*b-.46*b*b)
        line(rib,x,ya,za,x,yb,zb,depth,width)
        line(limestone,x,ya-width*.46,za,x,yb-width*.46,zb,depth*1.13,width*.34)
      }
    }
  }
  for(const s of sides){
    rails(s*3,6,1,s*3,0,13,36)
    rails(s*3,6,1,s*8,6,1,15)
    rails(s*8,6,1,s*8,6,32,90)
    block(s*13.43,13,1.08,38)
    for(let j=0;j<6;j++){
      const z=-3.25+j*6.5
      for(const dx of sides){
        for(const y of [0,6])casework(s*13.34,y,z+dx*1.41,-s*PI/2)
      }
      // Double-sided stacks project into the aisles on both levels.
      if(j>0){
        for(const y of [0,6])for(const a of sides)casework(s*11.57,y,z-3+a*.47,a===1?0:PI)
        block(s*11.57,z-3,2.98,1.25)
      }
    }
    const bays=[-5.6,1,7.5,14,20.5,27,31.6]
    for(let i=0;i<bays.length-1;i++){
      const z=(bays[i]+bays[i+1])*.5,span=bays[i+1]-bays[i]
      pointedBay(8*s,z,span,2.98,2.36,.32,.47)
      pointedBay(8*s,z,span,11.72,4.78,.45,.55)
      // The high windows sit inside a second row of deep stone reveals.
      const center=-3.25+i*6.5
      pointedBay(13.67*s,center,4.98,14.48,2.83,.28,.59)
      box(limestone,13.64*s,11.22,center,.76,.21,5.52)
      box(rib,13.68*s,11.04,center,.6,.16,5.42)
      for(const a of sides){
        shaft(limestone,13.67*s,12.82,center+2.49*a,.235,3.31)
        shaft(limestone,13.79*s,12.95,center+.79*a,.078,3.7)
        for(const y of [11.48,14.44])shaft(rib,13.67*s,y,center+2.49*a,.303,.179)
      }
    }
    for(const z of bays){
      const x=8*s
      shaft(rib,x,8.75,z,.44,17.5)
      for(const a of sides){
        shaft(limestone,x+a*.32,8.65,z,.181,17.3)
        shaft(limestone,x,8.65,z+a*.32,.181,17.3)
      }
      for(const y of [.27,2.89,5.17,6.16,11.6,16.66]){
        shaft(rib,x,y,z,.558,.23)
        shaft(limestone,x,y+.152,z,.63,.089)
        shaft(limestone,x,y-.157,z,.534,.092)
      }
      box(limestone,x,.118,z,1.08,.236,1.08)
      // Oak hammer beams, curved ribs and dropped copper bosses.
      line(ebony,14*s,17.48,z,0,30.27,z,.64,.64)
      line(oak,14*s,16.39,z,4.61*s,16.39,z,.73,.64)
      line(oak,13.64*s,13.4,z,10.26*s,16.39,z,.28,.37)
      line(rib,8*s,11.86,z,4.6*s,16.39,z,.35,.43)
      line(oak,5*s,15.39,z,5*s,25.65,z,.59,.51)
      for(let i=0;i<6;i++){
        const f=i/6,g=(i+1)/6
        const ax=8*s*cos(f*PI/2),bx=8*s*cos(g*PI/2)
        const ay=13.7+10.6*sin(f*PI/2)+2*f,by=13.7+10.6*sin(g*PI/2)+2*g
        line(rib,ax,ay,z,bx,by,z,.59,.67)
        line(limestone,ax,ay-.29,z,bx,by-.29,z,.182,.48)
      }
      shaft(gold,5*s,15.14,z,.44,.65,gem)
      shaft(walnut,5*s,14.53,z,.22,.77)
      shaft(gold,5*s,14.06,z,.28,.47,gem)
      box(ebony,11*s,5.23,z,6,.4,.36)
    }
    for(const x of [4.8,8.2,11.6]){
      casework(s*x,6,-5.45,0)
      casework(s*x,0,-5.45,0)
      casework(s*x,0,31.46,PI)
      block(s*x,-5.55,2.86,.95);block(s*x,31.55,2.86,.95)
    }
    casework(s*1.4,0,-5.45,0)
    casework(s*1.4,0,.98,PI)
    for(const y of [5.29,16.43])box(limestone,8*s,y,13,.51,.38,38)
    for(const x of [0,3.75,7.5,11.25]){
      if(x===0&&s<0)continue
      box(walnut,x*s,30.14-.91*x,13,.35,.4,38)
    }
    // Wood lining beneath the slate roof.
    line(ebony,s*14.4,17.62,13,0,30.86,13,.22,38)
  }
  // Lamps and reading desks. Put the light sources on the outer group so the
  // light count stays stable when the player walks in through the arch.
  const halos=[]
  function lantern(x,y,z,k=1){
    const part=(m,h,r,a,g)=>shaft(m,x,y+h*k,z,r*k,a*k,g)
    part(ebony,.055,.25,.11)
    part(gold,.29,.046,.5)
    part(gold,.52,.24,.105)
    part(fire,.77,.172,.49)
    part(gold,1.13,.302,.31,cone)
    part(gold,1.33,.08,.12,gem)
    for(const sx of sides)for(const sz of sides){
      box(ebony,x+sx*.137*k,y+.77*k,z+sz*.137*k,.024*k,.51*k,.024*k)
    }
    if(parent===inside)halos.push([x,y+.77*k,z,2.18*k])
  }
  const beeswax=new T.MeshStandardMaterial({color:0xffcc61,emissive:0xc17011,roughness:.72})
  const wick=new T.MeshBasicMaterial({color:new T.Color(6.8,2.35,.22)})
  const amber=new T.MeshBasicMaterial({color:new T.Color(2.48,.61,.056)})
  const bronze=new T.MeshStandardMaterial({color:0x705338,metalness:.59,roughness:.37})
  const taper=new T.CylinderGeometry(.81,1,1,16)
  const body=new T.LatheGeometry([[0,.02],[.16,.02],[.16,.064],[.12,.088],[.076,.12],[.046,.15],[.038,.29],[.073,.33],[.056,.39],[.156,.43],[.156,.455],[0,.455]].map(([r,y])=>new T.Vector2(r,y)),8)
  const tongue=new T.LatheGeometry([[0,0],[.031,.024],[.036,.05],[.018,.097],[0,.154]].map(([r,y])=>new T.Vector2(r,y)),6)
  // Fourteen brackets and four desk lights on each side. Record the actual
  // flame centroid and output so spent tapers contribute no spill.
  const practicals=Array.from({length:36},()=>new T.Vector4(0,0,0,0))
  function candle(x,y,z,k=1,arms=true,burning=3,slot=-1){
    piece(bronze,body,x,y,z,k,k,k)
    shaft(gold,x,y+.081*k,z,.128*k,.023*k)
    const live=practicals[slot]
    const favoured=sin(z*1.3+x)>.0?1:-1
    for(const arm of arms?[-1,0,1]:[0]){
      const u=x+arm*.21*k,base=y+(arm?.368:.455)*k
      if(arm)line(bronze,x,y+.206*k,z,u,base,z,.039*k)
      shaft(gold,u,base,z,(arm?.094:.119)*k,.048*k)
      const lit=burning===3||(burning>0&&(arm===0||burning===2&&arm===favoured))
      const len=(arm?.242+.113*rnd():.42+.095*rnd())*k*(lit?.65+.35*rnd():.12+.31*rnd())
      const r=(arm?.047:.058)*k
      shaft(beeswax,u,base+len*.5,z,r,len,taper)
      for(let j=0;j<6;j++){
        const f=j*2.399,lenDrop=len*(.05+.13*(1+sin(f+z*3.)))
        shaft(beeswax,u+.84*r*cos(f),base+len-.5*lenDrop,z+.84*r*sin(f),r*.123,lenDrop,stud)
      }
      const top=base+len
      shaft(ebony,u,top+.023*k,z,.009*k,.047*k)
      if(!lit)continue
      const size=k*(.64+.52*rnd()),lean=.16*sin(x*.67+z)
      piece(amber,tongue,u,top+.021*k,z,size,size,size,0,0,lean)
      shaft(wick,u,top+.021*k+.04*size,z,.04*size,.052*size,gem)
      halos.push([u,top+.074*k,z,size*(arm?1.05:1.34)])
      if(live){
        live.x+=u;live.y+=top+.098*k;live.z+=z;live.w+=size*size*1.11
      }
    }
    if(live&&burning){
      live.x/=burning;live.y/=burning;live.z/=burning
    }
  }
  const vellum=lambert(0xe2c593,0x47311b)
  const script=painted(384,512,g=>{
    g.fillStyle='#e3cba1';g.fillRect(0,0,384,512)
    for(let j=0;j<2400;j++){
      g.fillStyle='rgba(89,46,10,.07)';g.fillRect(rnd()*384,rnd()*512,1+rnd()*4,1+rnd()*3)
    }
    g.strokeStyle='#8c5c33';g.lineWidth=2;g.strokeRect(26,26,332,460)
    g.strokeRect(31,31,322,450)
    g.fillStyle='#543526';g.font='italic bold 25px Georgia,serif';g.textAlign='center'
    g.fillText('De motu stellarum',192,68)
    g.strokeStyle='#aa8848';g.strokeRect(78,78,228,2)
    for(let r=2;r<18;r++){
      g.strokeStyle=r===0?'#a23624':'#493022';g.lineWidth=1.5
      const y=61+r*23
      g.beginPath();g.moveTo(48,y)
      for(let x=48;x<330;x+=6){
        if(rnd()<.16){g.moveTo(x+6,y);continue}
        g.quadraticCurveTo(x+rnd()*20,y-8-rnd()*17,x+6,y+3-rnd()*7)
      }
      g.stroke()
    }
    circlePath(g,288,422,32);g.fillStyle='#982f22';g.fill();g.stroke()
    circlePath(g,288,422,22);g.strokeStyle='#c77547';g.stroke()
    agePaper(g,384,512,rnd)
  })
  const ink=new T.MeshStandardMaterial({color:0x223841,metalness:.32,roughness:.16})
  const feather=painted(128,512,g=>{
    for(let i=0;i<210;i++){
      const x=60+19*sin(i*.019),y=425-i*1.95
      g.strokeStyle=i%4===0?'#926e45':'#ddc497';g.lineWidth=2.6
      g.beginPath();g.moveTo(x,y);g.lineTo(x+40*sin(i*PI/210),y-40);g.stroke()
      g.beginPath();g.moveTo(x,y);g.lineTo(x-30*sin(i*PI/210),y-35);g.stroke()
    }
    g.strokeStyle='#e9c586';g.lineWidth=4;g.beginPath();g.moveTo(52,512)
    g.bezierCurveTo(76,302,93,230,45,18);g.stroke()
  })
  feather.alphaTest=.35;feather.side=T.DoubleSide
  // Fore-edges have shifted signatures. Boards are cockled where the
  // original linen has separated from the pasteboard at the outer corner.
  const boards=Array.from({length:8},(_,j)=>{
    const geo=new T.BoxGeometry(1,1,1,4,1,5)
    const p=geo.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),t=Math.max(0,(x+.5)*.55+(z*(j%2?-1:1)+.5)*.45-.72)/.28
      p.setXYZ(i,x-.043*t*t,p.getY(i)+(.28+.078*j)*t*t+.084*Math.sin(z*5+j)*x,z+(j%2?1:-1)*.039*t)
    }
    geo.computeVertexNormals();return geo
  })
  function volume(x,y,z,edition,turn){
    const size=.79+.31*rnd(),thick=.72+.56*rnd()
    x+=(rnd()-.5)*.046;z+=(rnd()-.5)*.054
    turn+=.22*(rnd()-.5)
    function part(m,u,v,t,w,h,d,name){
      const shape=name==='board'&&v>.05?boards[edition]:cube
      piece(m,shape,x+size*(u*cos(turn)+t*sin(turn)),y+v*thick,z+size*(t*cos(turn)-u*sin(turn)),w*size,h*thick,d*size,0,turn,0,edition,name)
    }
    part(bindings,0,.047,0,.296,.068,.392,'pages')
    for(const v of [.031,.062]){
      if(rnd()<.27)continue
      part(bindings,.002,v,(rnd()-.5)*.012,.29+.025*rnd(),.003+rnd()*.005,.391+.013*rnd(),'pages')
    }
    for(const h of [.006,.089])part(bindings,0,h,0,.326,.016,.414,'board')
    part(bindings,-.154,.048,0,.031,.088,.409,'spine')
    for(const t of [-.183,-.15,.15,.183]){
      if(rnd()<.18)continue
      part(bronze,-.169,.028,t,.005,.039,.005)
      if(rnd()<.68)part(gold,-.169,.071,t,.005,.031,.005)
    }
    if(rnd()<.35)part(rug,.087,.042,.214,.027,.003,.073)
    return y+.097*thick
  }
  function table(x,z){
    const desk=(x<0?0:2)+(z>20?1:0)
    const tableWax=[[1,0],[2,1],[3,1],[0,3]][desk]
    const slot=(x<0?0:18)+14+(z>20?2:0)
    for(let i=-3;i<=3;i++){
      const X=x+i*.295,depth=4.553+rnd()*.077
      box(i%2?oak:walnut,X,.95,z,.291,.125,depth)
      for(const side of sides){
        const end=z+side*(depth/2-.03)
        const dx=(rnd()-.5)*.132,len=.097+.35*rnd()
        for(let k=0;k<5;k++){
          const a=X+dx+.009*sin(k*4),b=X+dx+.009*sin((k+1)*4)
          line(ebony,a,1.013,end-k*len*.2*side,b,1.013,end-(k+1)*len*.2*side,.002,.011-.002*k)
        }
        if(rnd()<.28){
          box(bronze,X,1.016,end-side*.136,.151,.008,.049)
          for(const a of sides)shaft(ebony,X+a*.054,1.021,end-side*.136,.011,.008,stud)
        }
      }
    }
    box(gold,x,.88,z,2.01,.035,4.54)
    box(ebony,x,.765,z,1.75,.19,4.25)
    block(x,z,3.75,4.65)
    for(const a of sides)for(const b of sides){
      box(oak,x+.78*a,.42,z+1.9*b,.18,.84,.18)
      box(walnut,x+.78*a,.09,z+1.9*b,.29,.18,.29)
      for(const h of [.21,.56,.712])shaft(walnut,x+.78*a,h,z+1.9*b,.148,.09)
      const u=x+(1.285+.139*rnd())*a,v=z+(.83+.46*rnd())*b
      const abandoned=desk===2&&a===-1&&b===1
      chairPose={at:new T.Vector3(u,0,v),turn:new T.Quaternion().setFromAxisAngle(
        T.Object3D.DEFAULT_UP,abandoned?.41:.32*(rnd()-.5))}
      box(oak,u,.53,v,.64,.18,.7)
      box(leather,u,.629,v,.59,.064,.66)
      box(ebony,u+.285*a,1.006,v,.085,.985,.68)
      box(leather,u+.234*a,1.103,v,.059,.626,.54)
      for(const t of sides){
        for(const l of sides){
          piece(oak,taper,u+.28*l,.24,v+.28*t,.038,.48,.049,PI)
          if(rnd()<.29)for(let p=0;p<3;p++)shaft(bronze,u+.28*l,.11+.015*p,v+.28*t,.052,.011)
        }
        const bx=u+.285*a,bz=v+.28*t
        shaft(walnut,bx,1.102,bz,.048,.76,cast)
        shaft(gold,bx,1.53,bz,.042,.06,stud)
        for(const h of [.805,1.413,1.469])shaft(gold,bx,h,bz,.053,.019,cast)
        for(let j=0;j<9;j++){
          shaft(gold,u+.2*a,.821+.071*j,v+.231*t,.008,.016,stud)
          if(j<7)shaft(gold,u+.20*a,1.1+.275*t,v+.065*(j-3),.008,.016,stud)
        }
        box(gold,bx-a*.044,1.104+t*.335,v,.019,.012,.56)
      }
      chairPose=null
      const turn=.56*(rnd()-.5)+a*PI*.5
      if((a+b+desk)%3!==0){
        // The corner of the desk has a loose packet of notes, with a few
        // edges protruding below the inked page.
        const px=x+(.52+rnd()*.08)*a
        const sheets=abandoned?5:1+(rnd()*3|0)
        for(let j=0;j<sheets;j++)box(vellum,px+.05*sin(j*4),1.017+.004*j,v+.04*sin(j*2.9),.49,.004,.61,0,turn+.38*sin(j))
        box(vellum,px,1.019+.004*sheets,v,.49,.005,.61,0,turn)
        piece(script,panelGeo,px,1.022+.004*sheets,v,.49,.61,1,-PI/2,0,turn)
      }
      const ix=x+a*(.71+.11*rnd()),iz=v-b*.45
      if(abandoned||rnd()>.27){
        shaft(ink,ix,1.081,iz,.084,.08,stud)
        for(const h of [1.026,1.051,1.115,1.143])shaft(bronze,ix,h,iz,.074,.009,cast)
        shaft(gold,ix,1.126,iz,.079,.008,cast)
        shaft(gold,ix,1.156,iz,.06,.024,cast)
        shaft(ink,ix,1.174,iz,.044,.029)
        piece(feather,panelGeo,ix-.12*a,1.442,iz,.149,.62,1,0,(.31+.63*rnd())*a,.42*a)
      }
      let h=1.015
      const count=abandoned?6:rnd()<.28?0:1+(rnd()*4|0)
      const pileX=x+a*(.34+.18*rnd()),pileZ=z+b*(1.74+.13*rnd())
      for(let i=0;i<count;i++)h=volume(pileX+.011*i*a,h,pileZ-.012*i*b,rnd()*8|0,rnd()-.5+b*PI*.5)
    }
    for(const [i,a] of sides.entries()){
      const group=tableWax[i]
      candle(x+.064*sin(z+i),1.02,z+a*(.85+.42*rnd()),.68+.16*rnd(),true,group,slot+i)
      if(group>1)candle(x+a*.33,1.02,z+a*.34,.49+.11*rnd(),false,1)
      if((desk+i)%2===0)candle(x-a*.88,1.02,z+a*2.08,.49,false,group?1:0)
    }
    let base=1.015
    for(let i=0;i<[3,1,5,0][desk];i++)base=volume(x-.014*i,base,z,(i*3+Math.floor(z))%8,i*.37)
  }
  for(const s of sides){
    const base=s<0?0:18
    for(const z of [17.9,25.6])table(s*5.23,z)
    for(const [i,z] of [1,7.5,14,20.5,27].entries()){
      for(const [j,y] of [2.3,8.25].entries()){
        line(oak,s*8,y-.53,z,s*7.18,y,z,.15)
        box(walnut,s*7.6,y,z,1.15,.18,.28)
        const wicks=s<0?[[0,3,1,0,3],[1,0,3,1,0]]:[[2,1,0,3,1],[0,2,0,1,3]]
        candle(s*7.18,y+.1,z,.89+.23*rnd(),true,wicks[j][i],base+4+5*j+i)
      }
    }
    for(let i=0;i<4;i++){
      const x=s*3,z=1+i*4,h=6-i*2
      shaft(ebony,x,h+1.22,z,.234,.36)
      for(const y of [1.07,1.34])shaft(gold,x,h+y,z,.245,.036)
      shaft(walnut,x,h+.86,z,.169,.4)
      candle(x,h+1.4,z,1.02+.16*rnd(),true,(s<0?[0,3,0,2]:[2,0,1,3])[i],base+i)
    }
    lantern(s*2.65,6.02,-4.2,1.52)
    // Library ladders lean into the upper shelves.
    for(const z of s>0?[5,16,24.5]:[3.5,19.2]){
      const x=s*11.81
      for(const k of sides)line(oak,x,6,z+.46*k,s*12.97,10.91,z+.46*k,.097)
      for(let k=1;k<=14;k++)box(walnut,x+k*.076*s,6+.319*k,z,.135,.055,.86)
      block(s*12.42,z,1.32,1.06)
    }
  }
  // Landscape miniatures in gilt frames on the stack ends, painted in layers
  // of mist, silhouettes, pigment flecks and a low sun.
  function painting(theme){
    return painted(512,384,g=>{
      const sky=g.createLinearGradient(0,0,0,384)
      sky.addColorStop(0,['#394856','#2a4554','#492b2b'][theme])
      sky.addColorStop(.52,['#f0b065','#9bb8b2','#ffa771'][theme])
      sky.addColorStop(1,'#493635');g.fillStyle=sky;g.fillRect(0,0,512,384)
      circlePath(g,161+theme*93,144,35);g.fillStyle='#fff5cb';g.fill()
      for(let i=0;i<600;i++){
        g.fillStyle='rgba(236,204,162,.064)'
        g.fillRect(rnd()*542-35,rnd()*174,14+rnd()*108,rnd()*5)
      }
      for(let j=0;j<6;j++){
        g.fillStyle=['#927762','#6a5346','#544439','#41382f','#2c2926','#201b18'][j]
        g.beginPath();g.moveTo(0,384)
        for(let i=0;i<=512;i+=2)g.lineTo(i,189+j*30+34*cos(i*.016+j*2+theme)+rnd()*12+8*sin(i*.07))
        g.lineTo(512,384);g.fill()
        if(j===2){
          for(let k=0;k<9;k++){
            const x=188+15*k,y=128+57*rnd()
            g.fillRect(x,y,19,142)
            g.beginPath();g.moveTo(x-4,y);g.lineTo(x+10,y-20-rnd()*61);g.lineTo(x+23,y);g.fill()
            for(let b=0;b<5;b++){
              g.fillStyle=rnd()>.68?'#ffd395':'#302523'
              g.fillRect(x+5,y+6+b*14,3,8)
            }
            g.fillStyle='#544439'
          }
        }
      }
      for(let i=0;i<5500;i++){
        g.fillStyle=rnd()<.5?'rgba(250,231,175,.06)':'rgba(32,15,8,.1)'
        g.fillRect(rnd()*512,rnd()*384,rnd()*13,1+rnd()*3)
      }
    })
  }
  const landscapes=[0,1,2].map(painting)
  for(const s of sides){
    for(let i=0;i<5;i++){
      const z=.25+6.5*i,x=9.93*s
      panel(landscapes[i%3],x,2.32,z,1.11,1.27,-s*PI/2)
      box(ebony,x+s*.102,2.32,z,.19,1.49,1.36)
      for(const u of sides){
        box(gold,x,2.32+.67*u,z,.1,.085,1.3)
        box(gold,x,2.32,z+.597*u,.1,1.36,.085)
      }
    }
  }
  // Brass armillary with rotating ecliptic planes and individual planets.
  const centreY=11.45,centreZ=10.5
  const orrery=new T.Group()
  inside.add(orrery)
  orrery.position.set(0,centreY,centreZ)
  shaft(ebony,0,22.11,centreZ,.065,15.93)
  shaft(gold,0,15.41,centreZ,.19,1.02)
  shaft(gold,0,15.03,centreZ,.32,.4,gem)
  shaft(gold,0,7.86,centreZ,.16,.86)
  shaft(gold,0,7.36,centreZ,.27,.64,gem)
  const planets=[]
  const sphere=new T.SphereGeometry(1,20,12)
  function celestial(parent,geometry,mat,x,y,z,r=1){
    const o=new T.Mesh(geometry,mat)
    o.scale.setScalar(r);o.position.set(x,y,z)
    parent.add(o)
    return o
  }
  const sunCore=new T.MeshBasicMaterial({color:new T.Color(2.9,1.48,.45)})
  celestial(orrery,sphere,sunCore,0,0,0,.62)
  halos.push([0,centreY,centreZ,5.8])
  const planetColors=[0x5f95a6,0xc68955,0x7b2524,0xf7dca3,0x2e7287]
  parent=orrery
  for(let j=0;j<5;j++){
    const arm=new T.Group(),r=1.23+j*.51
    orrery.add(arm);arm.rotation.y=j*.77;arm.rotation.x=.4+j*.39
    celestial(arm,new T.TorusGeometry(r,.029+j*.005,6,72),gold,0,0,0)
    const orbital=new T.Group()
    arm.add(orbital);planets.push(orbital)
    const ct=planetColors[j]
    const world=new T.MeshStandardMaterial({color:ct,emissive:new T.Color(ct).multiplyScalar(.34),metalness:.33,roughness:.45})
    celestial(orbital,sphere,world,r,0,0,.157+.042*j)
    celestial(orbital,new T.TorusGeometry(.182+.042*j,.018,6,28),gold,r,0,0).rotation.x=1.18
    if(j===3)celestial(orbital,new T.TorusGeometry(.446,.06,6,44),gold,r,0,0).rotation.x=1.18
  }
  for(let i=0;i<3;i++){
    const r=3.45+i*.122
    celestial(orrery,new T.TorusGeometry(r,i===1?.025:.058,6,96),gold,0,0,0)
  }
  for(let i=0;i<96;i++){
    const a=2*PI*i/96
    box(gold,3.56*sin(a),3.56*cos(a),0,.036,i%8===0?.53:.23,.061,0,0,-a)
    if(i%8===0)shaft(fire,3.55*sin(a),3.55*cos(a),0,.117,.15,gem)
  }
  parent=inside
  // Soft additive haloes for brass lamps, and slowly drifting flecks of dust.
  const glow=painted(128,128,g=>{
    const halo=g.createRadialGradient(64,64,0,64,64,64)
    for(const [r,a] of [[0,1],[.065,.81],[.16,.48],[.32,.22],[.56,.07],[1,0]])halo.addColorStop(r,'rgba(255,133,25,'+a+')')
    g.fillStyle=halo;g.fillRect(0,0,128,128)
  },1)
  glow.blending=T.AdditiveBlending;glow.transparent=true;glow.depthWrite=false
  const sprites=new T.InstancedMesh(panelGeo,glow,halos.length)
  sprites.frustumCulled=false
  inside.add(sprites)
  const flecks=[]
  for(let i=0;i<820;i++)flecks.push(13*rnd()-6.5,1+17*rnd(),-4+34*rnd())
  const dustShape=new T.BufferGeometry()
  dustShape.setAttribute('position',new T.Float32BufferAttribute(flecks,3))
  const dust=new T.Points(dustShape,new T.PointsMaterial({color:0xd9e7f1,size:.018,opacity:.44,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  inside.add(dust)
  const lightA=new T.PointLight(0xb3ccdc,109,19,1.76)
  const lightB=new T.PointLight(0xffbc70,13,9,1.83)
  lightA.position.set(-5.65,12.62,8.22);lightB.position.set(6.95,3.49,20.5)
  wing.add(lightA,lightB)
  // Sum the nearest desk, wall and staircase candle groups in library space.
  // This confines the amber pools to the library without charging the entire
  // castle for a set of per-candle point lights.
  const waxTime={value:0}
  for(const mat of [limestone,rib,bronze,oak,ebony,walnut,leather,gold,floorMap,rug,books,vellum,bindings,script,feather]){
    mat.customProgramCacheKey=()=>'west-library-tapers'
    mat.onBeforeCompile=shader=>{
      shader.uniforms.waxTime=waxTime
      shader.uniforms.burningWicks={value:practicals}
      shader.vertexShader='varying vec3 bayPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        bayPoint=(modelMatrix*vec4(transformed,1.)).xyz+vec3(50.,-40.,0.);
        #include <project_vertex>`)
      shader.fragmentShader=`
        uniform float waxTime;
        uniform vec4 burningWicks[36];
        varying vec3 bayPoint;
        vec2 lightFromWax(int index, vec3 N, vec3 V){
          vec4 source=burningWicks[index];
          float strength=source.w;
          if(strength<=0.)return vec2(0.);
          vec3 lamp=source.xyz;
          vec3 L=lamp-bayPoint;
          float d2=dot(L,L);
          if(d2>15.)return vec2(0.);
          L*=inversesqrt(max(.0001,d2));
          float falloff=(1.-smoothstep(1.2,15.,d2))/(.26+d2);
          float flicker=.94+.066*sin(waxTime*4.62+lamp.z)+.036*sin(waxTime*8.85+lamp.x*3.2);
          float soft=.18+.82*max(dot(N,L),0.);
          float highlight=pow(max(dot(N,normalize(L+V)),0.),31.);
          return vec2(soft,highlight)*strength*falloff*flicker;
        }
        // Project the west window's radial leading and timber shadow across
        // the opposing shelves, stair treads and polished reading desks.
        vec3 clerestory(vec3 N){
          vec3 toward=normalize(vec3(-19.92,14.84,-6.7));
          float plane=max(0.,bayPoint.x+13.92);
          vec2 yz=bayPoint.yz-vec2(14.04,3.25)+plane*vec2(.745,-.33635);
          float bay=clamp(floor(yz.y/6.5+.5),-1.,3.);
          yz.y-=bay*6.5;
          float gain=bay<-.5?.18:bay<.5?1.:bay<1.5?.11:bay<2.5?.76:.075;
          float penumbra=.12+.017*plane;
          float aperture=1.-smoothstep(1.89,2.64,length(yz*vec2(.88,1.)));
          vec2 lattice=abs(fract(yz*vec2(.81,.64)+vec2(.27,.5))-.5);
          float lead=smoothstep(.023,penumbra,min(lattice.x,lattice.y));
          float frame=smoothstep(.045,penumbra,abs(abs(yz.y)-.78));
          float gleam=aperture*(.23+.77*frame)*(.57+.43*lead);
          return vec3(.34,.64,.91)*gain*gleam*(.21+max(0.,dot(N,toward)));
        }
        `+shader.fragmentShader.replace('#include <opaque_fragment>',`
        if(bayPoint.y<13.5){
          vec3 LNormal=normalize(normal*mat3(viewMatrix));
          vec3 LView=normalize(cameraPosition+vec3(50.,-40.,0.)-bayPoint);
          int bank=bayPoint.x<0.?0:18;
          vec2 candleSum=vec2(0.);
          if(abs(bayPoint.x)<7.&&bayPoint.z<17.){
            int stair=int(clamp(floor((bayPoint.z-1.)*.25),0.,2.));
            candleSum+=lightFromWax(stair,LNormal,LView)+lightFromWax(stair+1,LNormal,LView);
            candleSum+=lightFromWax(18+stair,LNormal,LView)+lightFromWax(19+stair,LNormal,LView);
          }
          if(abs(bayPoint.x)>3.){
            int bay=bank+4+int(clamp(floor((bayPoint.z-1.)/6.5),0.,3.));
            candleSum+=lightFromWax(bay,LNormal,LView)+lightFromWax(bay+1,LNormal,LView);
            candleSum+=lightFromWax(bay+5,LNormal,LView)+lightFromWax(bay+6,LNormal,LView);
          }
          if(bayPoint.z>12.&&bayPoint.y<6.){
            candleSum+=lightFromWax(bank+14,LNormal,LView)+lightFromWax(bank+15,LNormal,LView);
            candleSum+=lightFromWax(bank+16,LNormal,LView)+lightFromWax(bank+17,LNormal,LView);
          }
          float eastShadow=smoothstep(-8.,3.,bayPoint.x)*smoothstep(3.,16.,bayPoint.z);
          float floorShade=1.-smoothstep(5.,13.5,bayPoint.y);
          outgoingLight*=1.-floorShade*(.27+.24*eastShadow);
          outgoingLight+=diffuseColor.rgb*clerestory(LNormal)*(1.-smoothstep(11.,13.5,bayPoint.y));
          outgoingLight+=vec3(1.,.457,.119)*(diffuseColor.rgb*candleSum.x+.035*candleSum.y);
        }
        #include <opaque_fragment>`)
    }
  }
  // Raking clerestory light. Integrate a soft volume through translucent
  // sections, letting the rails and other opaque surfaces clip each layer.
  const rayVertices=[],rayLocal=[],rayIndices=[]
  function shaftOfLight(origin,foot,width,light){
    const run=foot.clone().sub(origin).normalize()
    const depth=new T.Vector3(run.z,0,-run.x).normalize()
    const side=new T.Vector3().crossVectors(depth,run).normalize()
    for(let i=0;i<14;i++){
      const slice=(i+.5)/7-1,base=rayVertices.length/3
      for(const end of [0,1]){
        for(const u of sides){
          const r=end?width*1.55:width
          const vertex=(end?foot:origin).clone().addScaledVector(side,u*r).addScaledVector(depth,slice*r)
          rayVertices.push(vertex.x,vertex.y,vertex.z)
          rayLocal.push(u,slice,end,light)
        }
      }
      rayIndices.push(base,base+2,base+1,base+2,base+3,base+1)
    }
  }
  for(const [z,r,power] of [[-3.25,2.45,.27],[3.25,2.12,1.77],[9.75,2.36,.17],[16.25,2.47,1.28],[22.75,2.19,.13]]){
    shaftOfLight(new T.Vector3(-13.92,14.04,z),new T.Vector3(6,-.8,z+6.7),r,power)
  }
  const beams=new T.BufferGeometry()
  beams.setAttribute('position',new T.Float32BufferAttribute(rayVertices,3))
  beams.setAttribute('column',new T.Float32BufferAttribute(rayLocal,4))
  beams.setIndex(rayIndices)
  const shafts=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec4 column;
      varying vec4 ray;
      varying float distanceToEye;
      void main() {
        ray=column;
        vec4 eye=modelViewMatrix*vec4(position,1.);
        distanceToEye=-eye.z;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying vec4 ray;
      varying float distanceToEye;
      void main() {
        float r=length(ray.xy);
        float aperture=1.-smoothstep(.17,1.,r);
        float softness=1.-smoothstep(.08,.69,ray.z);
        float leading=.35+.65*smoothstep(.035,.14,abs(fract(ray.y*1.53+.5)-.5));
        leading*=.53+.47*smoothstep(.03,.15,abs(fract(ray.x*1.81)-.5));
        float falloff=smoothstep(.0,.14,ray.z)*(1.-smoothstep(.35,1.,ray.z));
        float strength=aperture*ray.w*falloff*mix(.86,leading,softness);
        strength*=smoothstep(1.,4.,distanceToEye);
        gl_FragColor=vec4(vec3(.00235,.00324,.00438)*strength,1.);
      }`
  })
  shafts.forceSinglePass=true
  inside.add(new T.Mesh(beams,shafts))
  // The circulating collection. A shared leather binding rides on each path.
  // A separate subdivided leaf rolls over its spine without stretching the
  // parchment. Its upper corner lags the fold as the page changes sides.
  flush()
  const manuscript=painted(384,512,g=>{
    const wash=g.createLinearGradient(0,0,384,0)
    wash.addColorStop(0,'#74533b');wash.addColorStop(.08,'#d6bd92')
    wash.addColorStop(.32,'#f4dfb8');wash.addColorStop(.92,'#dac494');wash.addColorStop(1,'#af9264')
    g.fillStyle=wash;g.fillRect(0,0,384,512)
    for(let i=0;i<3000;i++){
      g.fillStyle='rgba(90,68,46,.08)';g.fillRect(384*rnd(),512*rnd(),rnd()*3,rnd()*4)
    }
    g.strokeStyle='#7e5739';g.lineWidth=3;g.strokeRect(30,30,324,452)
    g.lineWidth=1;g.strokeRect(36,36,312,440)
    agePaper(g,384,512,rnd)
    g.translate(192,188)
    circlePath(g,0,0,120);g.fillStyle='#213245';g.fill()
    for(let i=0;i<170;i++){
      const angle=2*PI*rnd(),r=120*Math.sqrt(rnd())
      circlePath(g,r*sin(angle),r*cos(angle),.3+1.5*rnd())
      g.fillStyle=i%3?'#fff3cb':'#c8daf1';g.fill()
    }
    g.strokeStyle='#bf8d46'
    for(const r of [31,54,79,102,114]){circlePath(g,0,0,r);g.stroke()}
    g.save()
    for(let i=0;i<12;i++){
      g.rotate(PI/6);g.beginPath();g.moveTo(0,101);g.lineTo(0,120);g.stroke()
      if(i%3===0){g.beginPath();g.moveTo(-5,11);g.lineTo(0,62);g.lineTo(5,11);g.fill()}
    }
    g.restore()
    circlePath(g,0,0,13);g.fillStyle='#ecba65';g.fill()
    g.strokeStyle='#3e2f22';g.lineWidth=2
    for(let i=0;i<6;i++){
      const y=151+24*i;g.beginPath();g.moveTo(-136,y)
      for(let x=-134;x<130;x+=7){
        if(rnd()<.16)g.moveTo(x+7,y)
        else g.quadraticCurveTo(x+17*rnd(),y-19*rnd(),x+7,y+4*rnd())
      }
      g.stroke()
    }
  })
  manuscript.side=T.DoubleSide
  manuscript.emissive.setHex(0xbbbda8)
  const leftPage=script.clone()
  leftPage.emissive.setHex(0x999c8f)
  leftPage.side=T.DoubleSide
  const binding=new T.Group()
  parent=binding
  const hide=lambert(0x183344,0x101923)
  const fold=.33,leafW=.37,leafH=.49
  for(const s of sides){
    const a=-s*fold
    const slab=(m,u,v,t,w,h,d,name)=>piece(m,cube,s*u*cos(a)+sin(a)*t,v,-s*u*sin(a)+cos(a)*t,w,h,d,0,a,0,0,name)
    slab(bindings,.204,0,-.065,.406,.553,.032,'back')
    slab(bindings,.19,0,-.024,.378,.501,.05,'openPages')
    slab(gold,.379,0,-.082,.009,.51,.007)
    for(const sign of sides){
      slab(gold,.20,sign*.252,-.082,.37,.009,.007)
      slab(gold,.379,sign*.25,-.065,.062,.05,.036)
      slab(gold,.184,sign*.21,-.084,.29,.006,.005)
    }
    panel(s===1?manuscript:leftPage,s*.185*cos(fold),0,.185*sin(fold)+.005,leafW,leafH,a)
  }
  shaft(hide,0,0,-.048,.064,.56)
  for(const y of [-.235,-.166,.166,.235])shaft(gold,0,y,-.048,.066,.018)
  flush()
  parent=inside
  const flights=[
    [-2.5,3.2,21.15,1.17,.3],
    [3.04,4.85,17.6,1.12,2.8],
    [-4.74,6.93,11.1,1.32,5.4],
    [4.71,8.72,8.25,1.19,1.42],
    [-1.36,6.01,5.1,.94,4.88],
    [2.62,3.38,24.05,.94,3.84]
  ]
  const nx=15,ny=8
  const tomes=flights.map(([x,y,z,scale,phase],index)=>{
    const bindingCopy=binding.clone()
    const skin=bindingCopy.children.find(child=>child.material===bindings)
    skin.geometry=skin.geometry.clone()
    const tex=skin.geometry.attributes.uv
    for(let i=0;i<tex.count;i++)tex.setXY(i,tex.getX(i)+(index%4)*.25,tex.getY(i)-(index>>2)*.5)
    bindingCopy.scale.setScalar(scale)
    const flex=new T.PlaneGeometry(leafW,leafH,nx,ny)
    flex.attributes.position.setUsage(T.DynamicDrawUsage)
    const paper=new T.Mesh(flex,index%2?manuscript:leftPage)
    paper.frustumCulled=false
    bindingCopy.add(paper);inside.add(bindingCopy)
    return {x,y,z,phase,body:bindingCopy,flex}
  })
  function leafTurn(mesh,f,t){
    const pos=mesh.attributes.position
    for(let y=0;y<=ny;y++){
      const v=y/ny
      let x=0,z=.013
      for(let i=0;i<=nx;i++){
        const u=i/nx
        if(i!==0){
          const angle=fold+(PI-2*fold)*f+sin(f*PI)*(.81-1.43*u+.32*(v-.5)+.09*sin(5*t+v*3+u))
          x+=cos(angle)*leafW/nx;z+=sin(angle)*leafW/nx
        }
        const dogEar=Math.max(0,u-v-.73)/.27
        const curl=dogEar*dogEar
        pos.setXYZ(i+y*(nx+1),x*(1-.11*curl),(.5-v)*leafH-.033*curl,
          z+.055*curl+.007*u*u*(.7+.47*sin(v*14+t*1.6)))
      }
    }
    pos.needsUpdate=true
    mesh.computeVertexNormals()
  }
  function pathAt(q,t,v){
    const a=t*.56+q.phase
    return v.set(q.x+1.42*cos(a), q.y+.67*sin(a*1.5)+.17*sin(1.89*t+q.phase), q.z+1.85*sin(a))
  }
  const wispsPerBook=86, count=wispsPerBook*tomes.length
  const particles=new T.BufferGeometry(),particlesXYZ=new T.BufferAttribute(new Float32Array(count*3),3)
  const colors=new T.BufferAttribute(new Float32Array(count*3),3)
  particles.setAttribute('position',particlesXYZ);particles.setAttribute('color',colors)
  const fleck=painted(64,64,g=>{
    const glow=g.createRadialGradient(32,32,0,32,32,32)
    for(const [d,a] of [[0,1],[.13,.98],[.24,.68],[.45,.15],[1,0]])glow.addColorStop(d,'rgba(255,255,255,'+a+')')
    g.fillStyle=glow;g.fillRect(0,0,64,64)
  })
  const trails=new T.Points(particles,new T.PointsMaterial({map:fleck.map,vertexColors:true,size:.104,
    transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  trails.frustumCulled=false;inside.add(trails)
  const stepPoint=new T.Vector3()
  function drift(t){
    for(let i=0;i<tomes.length;i++){
      const q=tomes[i],a=t*.56+q.phase
      pathAt(q,t,q.body.position)
      q.body.rotation.set(-.87+.19*sin(a*2),.35*cos(a)+.05*q.x,.25*sin(a*1.7),'YXZ')
      const phase=(t*(.24+.012*i)+q.phase)%1
      const f=Math.min(1,phase*1.45)
      leafTurn(q.flex,f*f*(3-2*f),t+q.phase)
      for(let j=0;j<wispsPerBook;j++){
        const k=i*wispsPerBook+j,life=(j/wispsPerBook+t*.48)%1
        const v=pathAt(q,t-life*2.09,stepPoint),width=.056+.33*life
        particlesXYZ.setXYZ(k,v.x+width*sin(k*12.831+life*3.3),v.y+.05+width*cos(k*31.23+life*4)-.6*life*life,
          v.z+width*sin(k*27.46-life*2))
        const tone=(.5+.5*cos(k*6.7+t*4.2))**2
        const power=(1-life)**1.45*(.42+3.32*tone)
        colors.setXYZ(k,power*(j%3?.82:1.28),power,power*(j%3?1.21:.41))
      }
    }
    particlesXYZ.needsUpdate=colors.needsUpdate=true
  }
  parent=wing
  for(const s of sides){
    box(trim,4.12*s,1.78,33.16,.83,3.56,.79)
    box(trim,4.12*s,3.47,33.16,1.1,.27,1.15)
    lantern(4.12*s,3.62,33.32,1.29)
    block(4.12*s,33.16,.8,.82)
    box(ebony,3.05*s,2.1,32.06,.15,4.2,1.47)
    for(const y of [.52,2.1,3.63])box(gold,3.05*s,y,32.06,.17,.11,1.53)
    box(trim,9.62*s,.51,33.05,10.66,.98,.29)
  }
  flush()
  updates.push((t,dt,camera)=>{
    const c=camera.position
    inside.visible=c.x>-68&&c.x< -32&&c.y<73&&c.z<36&&c.z> -10 ||
      c.z>32&&c.z<88&&Math.abs(c.x+50)<(c.z-25)*.7&&c.y<60
    if(!inside.visible)return
    waxTime.value=t
    drift(t)
    dust.position.set(.22*sin(t*.23),.56*cos(t*.34),.34*sin(t*.18))
    orrery.rotation.y=t*.19
    planets.forEach((obj,i)=>obj.rotation.z=t*(.52-.08*i)+i*2.1)
    lightB.intensity=13+1.27*sin(t*2.7)+.57*cos(t*4.7)
    tmp.quaternion.copy(camera.quaternion)
    halos.forEach(([x,y,z,r],i)=>{
      const d=r*(1+.042*sin(2.7*t+i*15)+.017*cos(6.2*t+i))
      tmp.position.set(x,y,z);tmp.scale.set(d,d,1);tmp.updateMatrix()
      sprites.setMatrixAt(i,tmp.matrix)
    })
    sprites.instanceMatrix.needsUpdate=true
  })
}
