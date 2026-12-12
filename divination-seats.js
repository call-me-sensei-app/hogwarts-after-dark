// The upholstery is modelled at actual scale. Local +Z is the front edge.
// A shared set of cushion forms lets the whole room use instanced draws.
export function seats(ctx,kit,places){
  const {THREE:T}=ctx
  const {put,contact,painted,ebony,gilt,V}=kit
  const {sin,cos,PI,abs,exp,hypot}=Math,turn=2*PI
  let seed=51411
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)

  // A jacquard with worn-out warp threads, rubbed spots and runs in the pile.
  const nap=painted(512,512,(g,w,h)=>{
    g.fillStyle='#cec7c1';g.fillRect(0,0,w,h)
    for(let i=0;i<120;i++){
      const x=rand()*w,y=rand()*h,r=7+rand()**2*84
      const blot=g.createRadialGradient(x,y,.1,x,y,r)
      blot.addColorStop(0,i%3?'#5745404a':'#fff4d65c')
      blot.addColorStop(1,'#d4c19600')
      g.fillStyle=blot;g.fillRect(x-r,y-r,r*2,r*2)
    }
    for(let j=0;j<6;j++)for(let k=0;k<6;k++){
      g.save();g.translate((j+(k%2)*.5)*w/5,k*h/5)
      g.fillStyle='#725f5e56';g.strokeStyle='#ffe6b68f';g.lineWidth=1.7
      for(let i=0;i<8;i++){
        g.rotate(PI/4)
        g.beginPath();g.moveTo(0,3)
        g.bezierCurveTo(18,25,-7,17,0,i%2?26:47)
        g.bezierCurveTo(-2,18,-17,24,0,3);g.fill();g.stroke()
        g.beginPath();g.arc(9,22,2.2,0,turn);g.fill()
      }
      g.restore()
    }
    for(let i=0;i<w;i+=3){
      g.fillStyle='#53423d31';g.fillRect(i,0,1,h)
      g.fillStyle='#ffefd82f';g.fillRect(0,i,w,1)
    }
    for(let i=0;i<49000;i++){
      g.fillStyle=i%2?'#4d383145':'#fff7d948'
      g.fillRect(rand()*512,rand()*512,.6+rand()*2,1+rand()*3)
    }
    for(let j=0;j<12;j++){
      const x=rand()*w,y=rand()*h
      for(let i=0;i<150;i++){
        g.fillStyle=i%6?'#ffe6bc40':'#402c295c'
        g.fillRect(x+(rand()-.5)*12,y+(rand()-.5)*29,.65,rand()*12)
      }
    }
  })
  nap.wrapS=nap.wrapT=T.RepeatWrapping
  const velvet=new T.MeshPhysicalMaterial({map:nap,roughness:.88,bumpMap:nap,bumpScale:.0025,
    sheen:.37,sheenColor:0xdec69b,sheenRoughness:.89,vertexColors:true})
  const welt=new T.MeshStandardMaterial({roughness:.84})
  const nail=new T.SphereGeometry(1,6,4)
  const button=new T.SphereGeometry(1,10,6)
  const leg=new T.LatheGeometry([[0,0],[.66,0],[.79,.19],[.45,.4],[.92,.64],[1,.82],[.83,1],[0,1]].map(([x,y])=>new T.Vector2(x,y)),8)
  const line=(points,r,n,closed=true)=>new T.TubeGeometry(new T.CatmullRomCurve3(points,closed),n,r,5,closed)
  const loop=fn=>Array.from({length:48},(_,i)=>fn(i*turn/48))
  function round(t,power){
    const a=sin(t),b=cos(t),k=(abs(a)**power+abs(b)**power)**(-1/power)
    return [k*a,k*b]
  }

  // Compress all six sides onto a soft form and stitch their lighting normals
  // together. Warp the resulting upholstery around its real support.
  function pad(nx,ny,nz,power,warp){
    const geo=new T.BoxGeometry(2,2,2,nx,ny,nz)
    const {position,uv}=geo.attributes,at=new Map(),colors=[]
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
      const k=(abs(x)**power+abs(y)**power+abs(z)**power)**(-1/power)
      const [a,b,c,light]=warp(x*k,y*k,z*k)
      position.setXYZ(i,a,b,c)
      colors.push(light,light,light)
      const key=[x,y,z].join(',')
      if(!at.has(key))at.set(key,[])
      at.get(key).push(i)
      uv.setXY(i,uv.getX(i)*1.35,uv.getY(i)*1.35)
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.computeVertexNormals()
    const normal=geo.attributes.normal,sum=V(),tmp=V()
    for(const ids of at.values())if(ids.length>1){
      sum.set(0,0,0)
      for(const i of ids)sum.add(tmp.fromBufferAttribute(normal,i))
      sum.normalize()
      for(const i of ids)normal.setXYZ(i,sum.x,sum.y,sum.z)
    }
    return geo
  }
  const lower=pad(6,4,6,4,(x,y,z)=>[x*.303,.203+y*.115,z*.299,.72+.18*y])
  const top=pad(12,5,12,3.4,(x,y,z)=>{
    const r=hypot(x,z)
    const pinch=Math.max(y,0)*exp(-r*r*18)
    const crease=.006*sin(18*Math.atan2(x,z))*exp(-8*y*y)
    return [x*(.327+crease),.367+.094*y-.028*pinch,z*(.318+crease),.86+.23*y-.65*pinch]
  })
  const lowBack=pad(10,5,4,3.4,(x,y,z)=>[.304*x,.54+.174*y-.076*x*x,-.261+.136*x*x+.055*z,.88+.21*y])
  const cord=line(loop(a=>{const [x,z]=round(a,3.4);return V(x*.325,.39,z*.316)}),.005,32)
  const hem=line(loop(a=>{const [x,z]=round(a,4);return V(x*.298,.14,z*.293)}),.006,32)
  const palette=[0x594861,0x455f63,0x734c42,0x575364,0x8d7251,0x52453d,0x6e505d,0x494c5a]
  const gold=0xe0a44a,ochre=0xb67e33,dark=0x70502d
  const studRows=[]
  for(let row=0;row<3;row++)for(let i=-1;i<=1;i++)
    studRows.push([i*.48+(row%2?.15:0),-.33+row*.46])
  function backPoint(x,y,z){
    const curve=.156*x*x-.071*y
    const front=Math.max(z,0)
    let dip=0
    for(const [u,v] of studRows){
      const dx=x-u,dy=y-v
      dip+=exp(-92*(dx*dx+dy*dy))
    }
    const fold=.007*sin(24*x+3*y)*exp(-((y-.81)**2)*60)
    return [x*(.426+.028*y),.821+.424*y-.058*x*x,
      -.343+curve+.103*z-.048*front*dip+fold,.89+.15*y-.58*front*dip]
  }
  const back=pad(46,56,6,4,backPoint)
  const backCord=line(loop(a=>{const [x,y]=round(a,4);return V(...backPoint(x,y,0).slice(0,3))}),.0085,68)
  const apron=pad(12,5,10,6,(x,y,z)=>[.436*x,.226+.113*y,.013+.415*z,.83+.2*y])
  const seat=pad(20,7,18,4,(x,y,z)=>{
    const wear=exp(-3*(x*x+z*z))
    return [.365*x,.412+.106*y-.029*wear,.062+z*.388,.83+.17*y+.18*wear]
  })
  const chairCord=line(loop(a=>{const [x,z]=round(a,4);return V(.364*x,.432,.062+z*.387)}),.0065,48)
  const arm=pad(10,8,20,5,(x,y,z)=>[.081*x,.447+.182*y-.042*z,.017+.383*z,.8+.16*y])
  const roll=pad(14,14,22,2.45,(x,y,z)=>{
    const seam=.004*sin(31*z+6*x)*exp(-18*(y-.6)**2)
    return [(.111+seam)*x,.701+.105*y-.049*z,.023+z*.411,.99+.21*y]
  })
  const cap=pad(10,10,4,2.65,(x,y,z)=>[x*.094,.659+y*.091,.395+.053*z,1+.21*y])
  const rim=line(loop(a=>V(.077*sin(a),.659+.073*cos(a),.435)),.0065,32)
  const curl=line(Array.from({length:32},(_,i)=>{
    const a=i*.29,r=.067-.0018*i
    return V(r*sin(a),.654+r*cos(a),.447-.008*(r/.067)**2)
  }),.006,34,false)
  for(const [index,{x,y,z,yaw=0,large}] of places.entries()){
    const s=sin(yaw),c=cos(yaw)
    function place(m,g,a,b,d,w=1,h=1,l=1,tint){
      put(m,g,x+c*a+s*d,y+b,z-s*a+c*d,w,h,l,0,yaw,0,tint)
    }
    const width=large?1.42:1.02
    contact(x,y+.006,z,width,width)
    const dx=large?.35:.19,dz=large?.318:.183,r=large?.057:.038
    for(const i of [-1,1])for(const j of [-1,1]){
      place(ebony,leg,i*dx,0,j*dz,r,large?.168:.135,r)
      contact(x+c*i*dx+s*j*dz,y+.007,z-s*i*dx+c*j*dz,r*4,r*4)
    }
    if(!large){
      const tint=palette[(index+Math.floor(rand()*4))%palette.length]
      place(velvet,lower,0,0,0,1,1,1,tint)
      place(velvet,top,0,0,0,1,1,1,tint)
      place(welt,cord,0,0,0,1,1,1,index%3?0xa28457:0x695d45)
      place(welt,hem,0,0,0,1,1,1,0x614b37)
      place(ebony,button,0,.434,0,.026,.011,.026)
      if(index%3)place(velvet,lowBack,0,0,0,1,1,1,tint)
      for(let k=0;k<16;k++){
        const [a,d]=round(turn*k/16,4)
        place(gilt,nail,a*.304,.182,d*.299,.009,.009,.009)
      }
      continue
    }
    for(const [g,tint] of [[back,gold],[apron,ochre],[seat,gold]])place(velvet,g,0,0,0,1,1,1,tint)
    for(const g of [backCord,chairCord])place(welt,g,0,0,0,1,1,1,dark)
    for(const [a,b] of studRows){
      const [u,v,w]=backPoint(a,b,(1-a**4-b**4)**.25)
      place(welt,button,u,v,w+.004,.023,.023,.016,dark)
    }
    for(let k=-9;k<=9;k++){
      const t=k*.037
      place(gilt,nail,t,.22,.012+.416*(1-(t/.436)**6)**(1/6),.008,.008,.008)
    }
    for(const i of [-1,1]){
      place(velvet,arm,i*.394,0,0,1,1,1,ochre)
      place(velvet,roll,i*.399,0,0,1,1,1,gold)
      place(velvet,cap,i*.399,0,0,1,1,1,gold)
      place(welt,rim,i*.399,0,0,1,1,1,dark)
      place(welt,curl,i*.399,0,0,1,1,1,0x8e5d2f)
      for(let k=0;k<8;k++){
        const h=.31+.034*k
        place(gilt,nail,.395*i,h,.017+.383*(1-abs((h-.405)/.182)**5)**.2,.008,.008,.008)
      }
      for(let k=0;k<15;k++){
        const t=k*turn/15
        place(gilt,nail,.399*i+.079*sin(t),.658+.074*cos(t),.437,.008,.008,.008)
      }
    }
  }
}
