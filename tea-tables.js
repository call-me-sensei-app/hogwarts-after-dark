// Two independent layers of fabric, cut as a circle and a square. The short
// damask sits on the nap of the velvet and hangs longest at its four corners.
export function teaTables(ctx,kit,places){
  const {THREE:T}=ctx
  const {put,ball,band,bar,cyl,solid,painted,contact,book,gilt,ebony,brassWire,copper,tick,V}=kit
  const {sin,cos,PI,pow,max,abs}=Math,tau=PI*2
  let seed=83547
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function wear(g,w,h){
    for(let i=0;i<115;i++){
      const x=rnd()*w,y=rnd()*h,r=6+rnd()**2*w*.11
      const d=g.createRadialGradient(x,y,0,x,y,r)
      d.addColorStop(0,i%3?'#170e1444':'#f0c8945c')
      d.addColorStop(1,'#a3887600')
      g.fillStyle=d;g.fillRect(x-r,y-r,2*r,2*r)
    }
    for(let x=0;x<w;x+=2){
      g.fillStyle=x%6?'#3824212c':'#fff0cf30'
      g.fillRect(x,0,1,h);g.fillRect(0,x,w,1)
    }
    for(let i=0;i<62000;i++){
      g.fillStyle=i%3?'#0a040d3e':'#ffe6cc44'
      g.fillRect(rnd()*w,rnd()*h,.6+rnd()*2,.45+rnd()*1.7)
    }
  }
  function flower(g,x,y,r){
    g.save();g.translate(x,y);g.scale(r,r)
    for(let j=0;j<8;j++){
      g.rotate(PI/4)
      g.beginPath();g.moveTo(0,.13)
      g.bezierCurveTo(.29,.37,.26,.61,0,j%2?.89:1.14)
      g.bezierCurveTo(-.26,.61,-.29,.37,0,.13)
      g.fill()
    }
    g.beginPath();g.arc(0,0,.22,0,tau);g.fill()
    g.restore()
  }
  const shawlMap=painted(1024,1024,(g,w,h)=>{
    g.fillStyle='#b37a49';g.fillRect(0,0,w,h)
    for(let i=0;i<12;i++)for(let j=0;j<12;j++){
      const x=116+72*i,y=116+72*j
      g.strokeStyle='#7a442f';g.lineWidth=3
      g.beginPath();g.moveTo(x-36,y);g.quadraticCurveTo(x,y+69,x+36,y)
      g.quadraticCurveTo(x,y-69,x-36,y);g.stroke()
      g.fillStyle=(i+j)%2?'#e7bd75':'#693631'
      flower(g,x,y,25)
      g.fillStyle='#f2cb83';flower(g,x-36,y-36,10)
    }
    for(const [inset,l,color] of [[36,72,'#6f4739'],[5,6,'#ddb678'],[16,3,'#d5ad66'],[58,4,'#e4b978'],[71,8,'#54342d'],[79,3,'#d7aa61']]){
      g.strokeStyle=color;g.lineWidth=l
      g.strokeRect(inset,inset,w-2*inset,h-2*inset)
    }
    for(let k=0;k<4;k++){
      g.fillStyle='#eac780'
      for(let i=0;i<25;i++)flower(g,37+38*i,37,i%2?8:16)
      g.translate(w,0);g.rotate(PI/2)
    }
    // Faint evaporated rings in the cloth under the cups.
    for(let i=0;i<14;i++){
      const a=rnd()*tau,r=265+(rnd()-.5)*102
      g.strokeStyle='#32181036';g.lineWidth=1+4*rnd();g.beginPath()
      g.arc(512+r*cos(a),512+r*sin(a),27+rnd()*11,a,a+5*rnd());g.stroke()
    }
    wear(g,w,h)
  })
  const velvetMap=painted(512,512,(g,w,h)=>{
    g.fillStyle='#d4cbd3';g.fillRect(0,0,w,h)
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      const x=i*64+32,y=j*64+32
      g.fillStyle='#a78eaa66';flower(g,x,y,23)
      g.fillStyle='#c59f7a44';flower(g,x,y,10)
    }
    wear(g,w,h)
  })
  velvetMap.wrapS=T.RepeatWrapping
  const textile=(map,color,sheen)=>new T.MeshPhysicalMaterial({map,color,vertexColors:true,side:T.DoubleSide,
    roughness:.89,bumpMap:map,bumpScale:.0017,sheen,sheenColor:new T.Color(0xb99886),sheenRoughness:.73})
  const shawl=textile(shawlMap,0xffffff,.13)
  const velvet=textile(velvetMap,0xffffff,.23)
  const tassel=solid(0xbb8450)
  const silk=[0x713248,0x453353,0x594255,0x38405b,0x63404f]
  const dyes=[0xffefbf,0xcb9cb9,0xe8b8a2,0xffe9d5,0xbcb0c5]
  function drape(short){
    const count=112,n=short?13:11
    const p=[],uv=[],indices=[],fibres=[],colors=[]
    for(let j=0;j<=n;j++)for(let i=0;i<=count;i++){
      const a=tau*i/count,c=cos(a),s=sin(a)
      const limit=1.093/max(abs(c),abs(s))
      const t=j<4?0:(j-4)/(n-4)
      const flat=j<4?[.0001,.51,.89,.97][j]:1
      const length=short?(limit-1)*.71:.753
      const dz=t*length
      const pleat=sin(17*a+3*sin(3*a)+1.71*dz)+.52*cos(23*a-3.4*dz)+.19*sin(41*a)
      const y=short?.81:.795
      const droop=short?dz*(1+.036*sin(13*a)):(dz+.028*t*sin(7*a)+.023*t*cos(17*a))
      const h=max(.003,y-droop-.011*t+.004*sin(9*a)*flat**5+.006*sin(18*a)*flat**9)
      const flare=short?.075:.041+pow(t,8)*.055
      const r=flat*(short?1.029:1)+dz*(flare+.098*pleat)+.015*sin(8*a)*flat**8
      p.push(c*r,h,r*s)
      // The undercloth receives less light in each hollow and directly
      // below the hanging corners. Keep a narrow shadow at the floor.
      const hollow=Math.min(1,max(0,-pleat)*.64)
      const ground=.43+.57*Math.min(1,h*7.8)
      const overhang=short?1:.55+.45*Math.min(1,max(0,(dz-(limit-1)*.71)*6))
      const occlusion=(1-hollow*.5*Math.min(1,dz*6))*ground*overhang
      colors.push(occlusion,occlusion,occlusion)
      const u=j<4?flat:1+t*(limit-1)
      if(short)uv.push(.5+c*u/2.19,.5-s*u/2.19)
      else uv.push(i*4/count,1-t)
      if(i<count&&j<n){
        const k=i+j*(count+1),l=k+count+1
        indices.push(k,k+1,l,l,k+1,l+1)
      }
      if(short&&j===n&&i>0){
        const last=p.length-6
        for(let k=0;k<3;k++){
          const l=.023+.051*rnd()+(i%28===14?.05:0),q=a-tau/count*k/3
          const root=b=>p[last+b]*k/3+p[last+3+b]*(1-k/3)
          const x=root(0),y=root(1),z=root(2)
          const dx=.011*sin(7*q)-.011*s,dz=.011*cos(8*q)+.011*c
          fibres.push(x-.004*s,y+.002,z+.004*c,x+.004*s,y+.002,z-.004*c,x+dx,y-l,z+dz)
        }
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setIndex(indices);geo.computeVertexNormals()
    const normal=geo.getAttribute('normal')
    for(let j=0;j<=n;j++){
      const lo=j*(count+1),hi=lo+count
      const avg=new T.Vector3().fromBufferAttribute(normal,lo).add(new T.Vector3().fromBufferAttribute(normal,hi)).normalize()
      for(const index of [lo,hi])normal.setXYZ(index,avg.x,avg.y,avg.z)
    }
    const fringe=new T.BufferGeometry()
    fringe.setAttribute('position',new T.Float32BufferAttribute(fibres,3))
    fringe.computeVertexNormals()
    return [geo,fringe]
  }
  const [skirt]=drape(false),[mantle,fringe]=drape(true)
  tassel.side=T.DoubleSide
  // Two dielectric interfaces. Reflect the lancets onto the convex surface
  // and bend the inverted far wall through the sphere. No external cube map.
  const crystal=new T.SphereGeometry(1,36,22)
  const glass=new T.ShaderMaterial({
    uniforms:{clock:{value:0}},
    vertexShader:`
      varying vec3 P,N;
      void main(){
        mat4 toWorld=modelMatrix*instanceMatrix;
        vec4 world=toWorld*vec4(position,1.);
        P=world.xyz;N=normalize(mat3(toWorld)*normal);
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      varying vec3 P,N;
      uniform float clock;
      vec3 room(vec3 d){
        float y=d.y;
        vec3 dark=mix(vec3(.075,.043,.034),vec3(.027,.023,.032),smoothstep(-.55,.52,y));
        vec3 local=P-vec3(0.,.22,0.);
        vec3 q=local+d*((sign(d.x)*6.88-local.x)/max(abs(d.x),.001)*sign(d.x));
        vec2 st=vec2(mod(q.z+2.,4.)-2.,q.y-3.44);
        float arch=1.-smoothstep(1.52,1.66,abs(st.y)+.39*abs(st.x));
        float glass=arch*(1.-smoothstep(1.17,1.29,abs(st.x)))*(1.-smoothstep(8.,10.,abs(q.z)));
        glass*=.41+.59*smoothstep(.029,.105,abs(st.x));
        float glint=pow(max(0.,dot(d,normalize(vec3(-.68,.58,.43)))),256.);
        float wick=pow(max(0.,dot(d,normalize(vec3(.36,.81,-.28)))),190.);
        return dark+glass*vec3(2.83,3.,3.26)+vec3(4.7,3.2,1.9)*(glint+wick);
      }
      void main(){
        vec3 n=normalize(N),i=normalize(P-cameraPosition);
        float c=clamp(dot(-i,n),0.,1.);
        vec3 r=reflect(i,n),path=refract(i,n,.659);
        vec3 exitN=normalize(n-2.*dot(n,path)*path);
        vec3 through=refract(path,-exitN,1.517);
        float fresnel=.066+.934*pow(1.-c,4.);
        float haze=.5+.5*sin(5.*path.x+4.*n.y+3.*sin(n.z*5.+.12*clock));
        float rim=pow(1.-c,2.);
        float focus=pow(max(0.,dot(n,normalize(vec3(.31,-.65,.38)-i))),27.);
        vec3 fog=vec3(.106,.13,.142)*(.43+.46*haze+rim);
        vec3 col=mix(fog+room(through)*.178,room(r),fresnel);
        col+=rim*vec3(.41,.45,.5)+focus*vec3(.76,.81,.94);
        gl_FragColor=vec4(col,1.);
      }`})
  tick.push(t=>glass.uniforms.clock.value=t)
  const turn=(arr,n=22)=>new T.LatheGeometry(arr.map(([x,y])=>new T.Vector2(x,y)),n)
  const base=turn([[0,0],[.12,0],[.128,.009],[.124,.017],[.098,.026],[.071,.051],[.086,.062],[.094,.07],[.09,.083],[.063,.065],[0,.064]])
  const porcelain=solid(0xffffff,{roughness:.24,map:painted(512,256,(g,w,h)=>{
    g.fillStyle='#f1e9d9';g.fillRect(0,0,w,h)
    for(let j=0;j<16;j++){
      g.fillStyle=j%2?'#858b93':'#455871'
      flower(g,16+j*32,182+sin(j*PI*.5)*10,j%2?7:15)
    }
    for(const y of [129,136,224]){
      g.fillStyle='#987141';g.fillRect(0,y,w,4)
    }
  })})
  const cup=turn([[.001,.014],[.03,.014],[.032,.023],[.049,.032],[.063,.052],[.069,.081],[.066,.082],[.06,.052],[.042,.033],[.002,.029]],20)
  const handle=new T.TorusGeometry(.021,.0047,5,14)
  const saucer=turn([[0,0],[.051,.001],[.084,.01],[.102,.023],[.099,.026],[.063,.014],[0,.014]],20)
  const tea=solid(0x4f2815,{roughness:.11}),milk=solid(0xd7cbbb,{roughness:.29})
  const spoon=solid(0xb2a790,{metalness:.36,roughness:.28})
  const rim=new T.TorusGeometry(1,.017,4,24)
  for(const [i,{x,y,z,r}] of places.entries()){
    const rot=rnd()*tau,top=y+.811
    const tint=dyes[(i*3+(rnd()*3|0))%dyes.length]
    put(velvet,skirt,x,y,z,r,1,r,0,rot,0,silk[(i*2)%silk.length])
    put(shawl,mantle,x,y,z,r,1,r,0,rot,0,tint)
    put(tassel,fringe,x,y,z,r,1,r,0,rot,0,tint)
    const ax=x+.123*(rnd()-.5),az=z+.13*(rnd()-.5)
    contact(ax,top,az,.58,.58)
    put(copper,base,ax,top,az,1,1,1)
    band(gilt,ax,top+.015,az,.12,true)
    band(brassWire,ax,top+.069,az,.093,true)
    for(let k=0;k<5;k++){
      const a=k*tau/5
      ball(ebony,ax+.09*cos(a),top+.065,az+.09*sin(a),.014,.036,.014)
    }
    const size=.148+.023*rnd()
    put(glass,crystal,ax,top+size+.053,az,size,size,size)
    for(const s of [-1,1]){
      if((i===4&&s>0)||(i===7&&s<0)||(i===11&&s>0))continue
      const a=rnd()*.74-.37,d=s*r*(.62+.046*cos(i*3.41+s)),X=x+d*cos(a),Z=z+d*sin(a)
      contact(X,top,Z,.345,.347)
      put(milk,saucer,X,top,Z,1,1,1)
      put(brassWire,rim,X,top+.025,Z,.099,.099,.099,PI/2)
      put(porcelain,cup,X,top,Z,1,1,1)
      put(brassWire,rim,X,top+.081,Z,.068,.068,.068,PI/2)
      put(milk,handle,X+s*.073,top+.055,Z,.89,1,1)
      if(rnd()<.79)cyl(tea,X,top+.061,Z,.061,.004)
      else for(let j=0;j<9;j++){
        const angle=4*rnd()+i
        ball(tea,X+.036*cos(angle),top+.032,Z+.036*sin(angle),.0035,.002,.005)
      }
      bar(spoon,V(X-.06,top+.025,Z+.059),V(X+.094,top+.026,Z+.114),.003)
      ball(spoon,X-.06,top+.025,Z+.059,.019,.004,.012)
      ball(spoon,X+.094,top+.026,Z+.114,.014,.003,.006)
    }
    if(i%3!==1){
      const bx=x+(rnd()-.5)*.095,bz=z+(i%2?-1:1)*r*.63
      contact(bx,top,bz,.56,.47)
      book(bx,top,bz,.329,.236)
    }
    // Three isolated flames retained by the last readers. The light and
    // the candle use the same coordinates, on the free side of the cloth.
    if(i===2||i===5||i===11){
      const h=i===2?.244:i===5?.137:.189
      const X=x+.062*sin(i),Z=z+(i%2?1:-1)*r*.625
      kit.candle(X,top,Z,h,.032)
      kit.light(X,top+h+.176,Z,0xffb469,i===2?3.21:i===5?1.29:2.23,3.87,.078)
    }
  }
}
