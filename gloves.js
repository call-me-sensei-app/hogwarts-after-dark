import {MarchingCubes} from 'three/addons/objects/MarchingCubes.js'
// The grip and garment patterns are drafted in millimetres. A single continuous
// skin surface joins the thenar pad, palm, wrist, knuckles and curling digits.
export function makeHands(T) {
  const pair=new T.Group(),pi=Math.PI,tau=pi*2,{sin,cos,pow,abs}=Math
  pair.name='Rider · curled hands and striped college cuffs'
  let seed=30065
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const v=(...a)=>new T.Vector3(...a),colour=a=>new T.Color(a)
  function texture(fabric){
    const w=512,pixels=new Uint8Array(w*w*4)
    const r=Float32Array.from({length:w*w},rnd)
    const freq=(x,y,m)=>{
      const X=Math.floor(x/m),Y=Math.floor(y/m),u=x/m-X,b=y/m-Y,n=w/m
      const get=(a,c)=>r[(a%n)+w*(c%n)]
      return (get(X,Y)*(1-u)+get(X+1,Y)*u)*(1-b)+(get(X,Y+1)*(1-u)+get(X+1,Y+1)*u)*b
    }
    for(let y=0;y<w;y++)for(let x=0;x<w;x++){
      const k=x+y*w, i=k*4
      let l=fabric?150+22*sin(x*tau*.25)+18*sin(y*pi*.5+x*pi*.25)+38*r[k]+45*freq(x,y,32):
        64+51*r[k]+67*freq(x,y,4)+63*freq(x,y,32)+78*freq(x,y,64)
      if(!fabric)l-=Math.max(0,1-10*abs(freq(x,y,8)-.5))*65
      pixels[i]=pixels[i+1]=pixels[i+2]=Math.max(15,Math.min(252,l))
      pixels[i+3]=Math.min(255,115*freq(x,y,32)+83*freq(x,y,8)+57*r[k])
    }
    const map=new T.DataTexture(pixels,w,w)
    map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
    map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true
    map.anisotropy=6;map.needsUpdate=true
    return map
  }
  const cloth=texture(true)
  const batch=(name,map,roughness,metalness,bumpScale)=>({
    m:new T.MeshStandardMaterial({name,vertexColors:true,map,roughness,metalness,
      bumpMap:map,bumpScale,roughnessMap:map,side:T.DoubleSide}),
    pos:[],uv:[],col:[],idx:[]
  })
  const clothwork=batch('Brushed herringbone and ribbed wool',cloth,.9,0,.00036)
  const wool=colour(0x1f2431),crimson=colour(0x922d38),thread=colour(0xe7aa5c)
  const charcoal=colour(0x4a505b),pale=colour(0xc3bbae)
  clothwork.m.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.9);
      outgoingLight+=vec3(.04,.053,.065)*edge+diffuseColor.rgb*.28;
      #include <opaque_fragment>`)
  }
  // Form connected cross sections about the tangent, using the projection of
  // a fixed lateral axis to keep the wrist, fingers and sleeve free of twist.
  function loft(B,c,path,planes=18,sides=18,axis=v(0,0,1),deform=null,wear=null){
    const points=path.map(a=>v(a[0],a[1],a[2]))
    const centerline=new T.CatmullRomCurve3(points)
    const first=B.pos.length/3
    const u0=rnd(),v0=rnd()
    let last,dist=0
    const at=(t,a)=>{
      const D=centerline.getTangent(t),O=centerline.getPoint(t)
      const N=axis.clone().cross(D).normalize(),L=D.clone().cross(N)
      const q=t*(path.length-1),k=Math.min(path.length-2,Math.floor(q)),blend=q-k
      const interp=j=>path[k][j]*(1-blend)+path[k+1][j]*blend
      const f=deform?deform(t,a):1
      const r=interp(3)*f,w=interp(4)*f
      return [O.clone().addScaledVector(N,cos(a)*r).addScaledVector(L,sin(a)*w),
        O,r,w,f]
    }
    for(let i=0;i<=planes;i++){
      const t=i/planes
      for(let j=0;j<=sides;j++){
        const a=tau*j/sides,[p,o,r,w,f]=at(t,a)
        if(!j){if(last)dist+=o.distanceTo(last);last=o}
        const l=(.64+.34*Math.max(.0,cos(a))+.07*sin(a*3.)+.08*rnd())*Math.min(1,f*f)
        const patina=wear?wear(t,a)*(.17+.83*rnd()):0
        B.col.push(c.r*l+.139*patina,c.g*l+.094*patina,c.b*l+.056*patina)
        B.pos.push(p.x*.001,p.y*.001,p.z*.001)
        B.uv.push(u0+dist/128,v0+a*(r+w)*.5/128)
        if(i&&j){
          const b=first+i*(sides+1)+j,d=b-sides-1
          B.idx.push(d-1,d,b,b,b-1,d-1)
        }
      }
    }
    return (t,a=0)=>at(t,a)[0].toArray()
  }

  const dermis=new T.MeshStandardMaterial({color:0xffede5,vertexColors:true,roughness:.57,bumpMap:cloth,bumpScale:.000058})
  dermis.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      float eyeLight=max(0.,dot(normal,normalize(vec3(-.23,.88,.38))));
      float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.7);
      // Red light escaping at the fine edges of the fingers.
      outgoingLight+=diffuseColor.rgb*(.16+.31*eyeLight)*vec3(.9,1.,1.12);
      outgoingLight+=vec3(.088,.039,.028)*rim*eyeLight;
      #include <opaque_fragment>`)
  }
  const size=88,span=170,unit=span/size,offset=[34,0,12]
  const mold=new MarchingCubes(size,dermis,false,false,56000)
  mold.isolation=0;mold.field.fill(-40)
  function form(path,k){
    for(let j=1;j<path.length;j++){
      const a=path[j-1],b=path[j],r=Math.max(a[3],b[3])+k+5
      const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
      const mag=1/(dx*dx+dy*dy+dz*dz)
      const lo=offset.map((o,i)=>Math.max(0,Math.floor((Math.min(a[i],b[i])-r-o)/unit+size/2)))
      const hi=offset.map((o,i)=>Math.min(size-1,Math.ceil((Math.max(a[i],b[i])+r-o)/unit+size/2)))
      for(let z=lo[2];z<=hi[2];z++)for(let y=lo[1];y<=hi[1];y++)for(let x=lo[0];x<=hi[0];x++){
        const X=(x-size/2)*unit+offset[0]-a[0],Y=(y-size/2)*unit+offset[1]-a[1],Z=(z-size/2)*unit+offset[2]-a[2]
        const t=Math.min(1,Math.max(0,(X*dx+Y*dy+Z*dz)*mag))
        const f=a[3]+(b[3]-a[3])*t-Math.sqrt((X-t*dx)**2+(Y-t*dy)**2+(Z-t*dz)**2)
        const i=x+size*(y+size*z),g=mold.field[i],q=Math.max(0,k-Math.abs(g-f))
        mold.field[i]=Math.max(f,g)+q*q/(4*k)
      }
    }
  }
  form([[89,-7,46,22],[67,-1,30,23],[49,3,15,24],[43,-1,-8,21]],9)
  form([[38,3,-26,15],[36,0,27,16],[46,0,37,14]],8)
  form([[50,-10,24,16],[29,-16,1,13],[31,-13,-24,13]],7)
  // The thumb runs over the wood, opposing the four curled fingers below.
  form([[47,6,16,17],[35,16,4,16],[19,26,-5,13],[5,31,-15,11.6],[-10,30,-23,10.9],[-20,23,-26,9.4]],5)
  const digits=[]
  for(let i=0;i<4;i++){
    const z=-30+20.3*i,r=[10.3,10.8,10.1,8.9][i],reach=[.14,.29,.17,-.14][i]
    const path=[[36,-5,z,13],[29,-18,z,11.8]]
    for(let j=0;j<=12;j++){
      const t=j/12,a=.65+(Math.PI+reach-.65)*t
      const width=r*(1.02-.19*t+.065*cos(4*pi*t))
      const radius=20.1+width
      path.push([radius*cos(a),-radius*sin(a),z+3*t-.53*i*t,width])
    }
    form(path,2.6)
    digits.push(path.at(-1))
  }
  mold.update()
  const shape=new T.BufferGeometry(),count=mold.count
  const pts=mold.positionArray.slice(0,count*3),normals=mold.normalArray.slice(0,count*3)
  const tone=[],uv=[]
  for(let i=0;i<count;i++){
    const j=i*3,x=pts[j]*span*.5+34,y=pts[j+1]*span*.5,z=pts[j+2]*span*.5+12
    pts[j]=x*.001;pts[j+1]=y*.001;pts[j+2]=z*.001
    // Compressing the grip blanches the skin along the contact edge. The
    // underside picks up the cool dark timber and a trace of reflected light.
    const occlusion=.27+.73*smooth((Math.hypot(x,y)-19)/13)
    const l=occlusion*(.56+.43*smooth((y+26)/54))*(.97+.05*rnd())
    const flush=.6*Math.exp(-((x+27)**2)/116)+.3*Math.exp(-((x-30)**2)/230)
    tone.push(l*.77,l*(.451-.13*flush),l*(.322-.09*flush))
    uv.push((x+.4*y)/62,(z-.6*y)/62)
  }
  function smooth(t){return t<0?0:t>1?1:t*t*(3-2*t)}
  shape.setAttribute('position',new T.BufferAttribute(pts,3))
  shape.setAttribute('normal',new T.BufferAttribute(normals,3));shape.normalizeNormals()
  shape.setAttribute('color',new T.Float32BufferAttribute(tone,3))
  shape.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  mold.geometry.dispose()

  const A=v(63,0,30),D=v(.76,-.21,.68).normalize()
  const pos=t=>A.clone().addScaledVector(D,t)
  const section=(t,r)=>[...pos(t).toArray(),r,r*1.08]
  function band(c,from,to,r0,r1=r0){
    const b=Math.min(1,(to-from)*.2)
    return loft(clothwork,c,[section(from,r0-2),section(from+b,r0),section(to-b,r1),section(to,r1-2)],10,96,
      v(0,0,1),(t,a)=>1+.016*sin(6*a+.024*(from+t*(to-from)))+.005*cos(42*a-1.3*t))
  }
  // Soft pleats lie down the forearm. A narrow shirt edge peeks out between
  // the wrist and the dark ribbed cuff. Continuous raised rows catch the key.
  loft(clothwork,wool,[
    [44,34],[60,43],[76,53],[93,57],[112,62],[149,61],[180,68],[236,77],[350,86],[500,97]
  ].map(([t,r])=>section(t,r)),88,64,v(0,0,1),(t,a)=>
    1+.049*cos(7*a-3*t)+.073*sin(5*a+2*t)+.041*cos(12*a+sin(9*t))+.045*cos(36*t+1.6*sin(a*2)))
  band(pale,2,19,27.5,31)
  band(charcoal,13,55,32,43)
  band(crimson,43,70,42,51)
  band(thread,49,52,45,46)
  band(thread,60,61.8,49,49.7)
  band(wool,65,79,52,57)
  const B=clothwork
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(B.pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(B.uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(B.col,3))
  g.setIndex(B.idx);g.computeVertexNormals()
  const nail=new T.MeshStandardMaterial({color:0xcfa096,roughness:.49,emissive:0x452d25})
  const pad=new T.SphereGeometry(1,14,10)
  for(const side of [1,-1]){
    const arm=new T.Group()
    arm.scale.x=side
    arm.position.z=side===1?-.090:.048
    arm.rotation.z=side===1?-.035:.07
    arm.add(new T.Mesh(shape,dermis),new T.Mesh(g,B.m))
    for(const [x,y,z,r] of digits){
      const n=new T.Mesh(pad,nail)
      n.position.set((x-r*.88)*.001,(y-2)*.001,z*.001)
      n.scale.set(.0013,.0055,.0054)
      arm.add(n)
    }
    const n=new T.Mesh(pad,nail)
    n.position.set(-.023,.030,-.026)
    n.rotation.z=.56
    n.scale.set(.0069,.0018,.006)
    arm.add(n)
    pair.add(arm)
  }
  return pair
}
