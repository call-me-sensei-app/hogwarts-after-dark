// Scottish Highlands. Metres, Y up. The same height function drives walking,
// vegetation, and the continuous mesh from the loch to the mountain skyline.
const {abs, min, max, sqrt, floor, imul, sin, cos} = Math
function hash(x,z) {
  let v=imul(x,374761393)+imul(z,668265263)|0
  v=imul(v^v>>>13,1274126177)
  return ((v^v>>>16)>>>0)/2147483648-1
}
function unit(t){return t<0?0:t>1?1:t}
function smooth(t){return t*t*(3-2*t)}
function ramp(a,b,t){return smooth(unit((t-a)/(b-a)))}
function mix(a,b,f){return a+(b-a)*f}
function n(x,z,scale=1) {
  x=x/scale+54.32;z=z/scale+8.85
  const i=floor(x),j=floor(z),u=smooth(x-i),v=smooth(z-j)
  return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)
}
function distance(x,z){return sqrt(x*x+z*z)}
function pasture(x,z){
  return distance((x-234)/66,(z+80)/116)
}
// Route coordinates are in the basis of the trail between each pair of
// landmarks. Signed offsets interpolate even across coarse hillside triangles.
function trails(x,z){
  if(x<0){
    const d=distance(70.5,131),t=(-(x+76)*70.5-(z-6)*131)/d/d
    return [((x+76)*131-(z-6)*70.5)/d+5*sin(t*12.566)+4*sin(t*6.283),t]
  }
  const d=distance(110,102),t=((x-76)*110-(z-22)*102)/d/d
  return [((x-76)*102+(z-22)*110)/d-6*sin(t*6.283)-9*sin(t*12.566),t]
}
export function trailDistance(x,z){
  const [off,t]=trails(x,z)
  return distance(off,150*(unit(t)-t))
}
// Folded watershed spurs with a smooth summit and branching gullies. The
// broad folds carry the silhouette, finer turbulence only erodes the sides.
function mountain(x,z,r) {
  const u=x*.86+z*.51, v=z*.86-x*.51
  const p=u+65*n(x,z,273)+19*n(z,x,94)+4*n(v,u,34)
  const q=v+49*n(z,x,203)+12*n(u,-v,88)
  const rise=r+n(u,v,256)*94+25*n(q,p,104)
  const a=n(p*.77,q,285),b=n(q,p*.84,152)
  const basin=1-sqrt(.013+a*a)
  const fold=ramp(.1,1.14,basin)
  const banks=.48+.52*n(p,q,408)
  const shoulder=.6+.45*n(x,-z,330)
  const spine=.35+.66*fold+.29*banks
  const fault=n(p*.61+139,q,94)
  const cut=n(q*.52,p,49)+.31*n(p,q,21)
  const flutes=(1-abs(fault))*(.75-.59*abs(cut))
  const wrinkles=34*flutes+12*n(q,p,48)+5*n(q,p,23)+2.8*n(x,z,13)
  const foothills=ramp(330,555,rise)*ramp(864,570,rise)
  const middle=ramp(510,810,rise)*ramp(1220,910,rise)
  const high=ramp(834,1350,rise)
  const hills=foothills*(109*shoulder*spine+wrinkles+14*b)
  const massif=middle*(130*spine+38*b+wrinkles+27*n(p,q,195))
  const peaks=high*(118+119*fold+48*b+47*n(p+170,q,331)+wrinkles)
  const y=hills+massif+peaks
  // A saddle just beneath the evening sun seen from the opening lake shot.
  const dx=x-153,dz=z-301,d=distance(dx,dz)
  const gap=ramp(.14,.025,abs(dx*.721-dz*.693)/max(1,d))*ramp(-500,-850,dz)
  return mix(y,min(y,46+d*.149+wrinkles*.26),gap)
}
export function height(x,z) {
  if(x>=-76&&x<=76&&z>=-65&&z<=72) return 40
  const r=distance(x,z)
  if(r>710) return 8+mountain(x,z,r)
  const p=pasture(x,z)
  if(p<1) return 18
  const hut=distance(x+145,z+139)
  if(hut<28) return 24
  const outcrop=distance(x-22,z-222)
  if(outcrop<=32&&z<=225) return 40
  const low=n(x,z,82),medium=n(x,z,27),high=n(x,z,9)
  const rock=medium*4+high*2+n(x,z,3)*1.2
  let y=23+low*16+medium*6+high*1.4+max(-z-180,0)*.09
  // South-facing headland, laid back at the sides, sheer at the bridge.
  const edge=max(abs(x)-76,-65-z,z-72)
  const coast=72+45*ramp(86,210,x)+42*ramp(-85,-193,x)+low*28+medium*12
  let water=ramp(coast-25,coast+19,z)*(1-ramp(340,570,r+low*70))
  y=mix(y,-12+rock,water)
  const endSlope=ramp(210,292,z+rock*1.5)
  const crags=rock+high*1.5+n(x,z,4)*1.35
  const broken=ramp(32,50+crags*1.5+endSlope*88,outcrop)
  y=mix(40-crags*ramp(32,43,outcrop)*.92-16*endSlope,y,broken)
  const cliff=ramp(5,61,z)
  const shelf=mix(112,18+rock*1.5,cliff)
  const shore=mix(y,min(y,4+rock),cliff*ramp(78,92,z)*ramp(135,106,z))
  y=mix(40,shore,ramp(0,shelf,edge))
  y+=rock*cliff*ramp(0,6,edge)*ramp(32,12,edge)
  y=mix(24,y,ramp(28,62,hut))
  y=mix(18,y,ramp(1,1.48,p))
  if(z>-145&&z<72&&abs(x)>76&&abs(x)<195){
    const [off,t]=trails(x,z)
    const road=mix(40,x<0?24:18,ramp(.055,.773,t))
    const influence=ramp(22,3,abs(off))*ramp(-.08,.05,t)*ramp(1.08,.9,t)
    y=mix(y,road+high*.27*ramp(.06,.25,t)*ramp(.76,.66,t),influence)
  }
  y=mix(y,8,ramp(510,710,r))
  y+=r>300?mountain(x,z,r):0
  // A ridge behind the viaduct descends to a bowl on the southern shore.
  // Interpolate before meshing so every part of the route works on foot.
  if(z>190&&abs(x-22)<180){
    const slope=40-9*unit((z-225)/75)
    const radius=mix(16,90,ramp(238,305,z))
    const bluff=(abs(x-22)-radius)/(36+9*low+6*medium)
    const bank=(1-ramp(0,1,bluff))*ramp(190,194,z)*(1-ramp(446,507,z))
    y=mix(y,slope,bank)
  }
  return y
}
function axis(){
  const a=[0]
  for(let i=1.625;i<=65;i+=1.625)a.push(i)
  for(let i=66;i<=100;i++)a.push(i)
  for(let i=103;i<=340;i+=3)a.push(i)
  for(let i=347;i<=645;i+=7)a.push(i)
  for(let i=656;i<=1216;i+=16)a.push(i)
  for(let i=1236;i<=1860;i+=20)a.push(i)
  return [...a.slice(1).reverse().map(x=>-x),...[...new Set([...a,194,225,300,305,442])].sort((u,v)=>u-v)]
}
export function build({scene,THREE:T}){
  const coords=axis(),size=coords.length,N=size*size
  const pos=new Float32Array(N*3),colors=new Float32Array(N*3)
  // One continuous normal field, split into cullable sectors after smoothing.
  const span=Math.ceil((size-1)/6)
  const sectors=Array.from({length:36},()=>({faces:[],bounds:new T.Box3()}))
  const point=new T.Vector3()
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const k=j*size+i,x=coords[i],z=coords[j],y=height(x,z)
    pos[k*3]=x;pos[k*3+1]=y;pos[k*3+2]=z
    if(i&&j&&max(y,pos[(k-size)*3+1],pos[(k-1)*3+1],pos[(k-size-1)*3+1])>-3){
      const a=k-size-1,b=k-size,c=k-1
      const {faces,bounds}=sectors[floor((j-1)/span)*6+floor((i-1)/span)]
      bounds.expandByPoint(point.set(x,y,z))
      bounds.expandByPoint(point.fromArray(pos,a*3))
      bounds.expandByPoint(point.fromArray(pos,b*3))
      bounds.expandByPoint(point.fromArray(pos,c*3))
      if(abs(y-pos[a*3+1])<abs(pos[b*3+1]-pos[c*3+1]))faces.push(a,c,k,k,b,a)
      else faces.push(a,c,b,b,c,k)
    }
  }
  const faces=[]
  for(const sector of sectors){
    sector.first=faces.length
    for(const index of sector.faces)faces.push(index)
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.BufferAttribute(pos,3));geom.setIndex(faces)
  geom.computeVertexNormals()
  const normals=geom.attributes.normal,tracks=new Float32Array(N*2)
  const grass=new T.Color(0x526339),earth=new T.Color(0x99824f),stone=new T.Color(0x625e57)
  const slate=new T.Color(0x46444b),far=new T.Color(0x494958),snow=new T.Color(0xd0d0ce)
  const col=new T.Color(),rock=new T.Color()
  for(let k=0;k<N;k++){
    const x=pos[k*3],y=pos[k*3+1],z=pos[k*3+2]
    const [off,t]=trails(x,z)
    tracks[k*2]=off;tracks[k*2+1]=t
    const s=normals.getY(k),r=distance(x,z)
    const m=n(x,z,48),d=n(x,z,14),q=n(x,z,3)
    const cover=ramp(.48,1.12,s+.13*d+.08*q)
    col.copy(grass).lerp(earth,unit(.32+.55*m+.23*d+.16*q))
    rock.copy(slate).lerp(stone,unit(.45+.35*d+.15*q))
    col.lerp(rock,1-cover*ramp(-1,7,y))
    col.lerp(far,ramp(360,1020,r)*.85)
    col.lerp(snow,ramp(240,390,y+d*27+m*39)*ramp(.2,.92,s))
    col.multiplyScalar((.94+.19*d+.14*q+.13*m)*mix(.54,1,ramp(-1,4,y)))
    const forest=min(max(-340-x,x+202,-395-z,z-96),max(-330-x,x-83,-395-z,z+175))
    col.multiplyScalar(1-ramp(14,-12,forest+13*d)*(.53+.17*q+.08*m))
    col.toArray(colors,k*3)
  }
  geom.setAttribute('color',new T.BufferAttribute(colors,3))
  geom.setAttribute('trail',new T.BufferAttribute(tracks,2))
  const detail=grain(T)
  const surface=highlandMaterial(T,detail,true)
  for(const sector of sectors){
    if(!sector.faces.length)continue
    const tile=new T.BufferGeometry()
    for(const [key,attribute] of Object.entries(geom.attributes))tile.setAttribute(key,attribute)
    tile.setIndex(geom.index)
    tile.setDrawRange(sector.first,sector.faces.length)
    tile.boundingBox=sector.bounds
    tile.boundingSphere=sector.bounds.getBoundingSphere(new T.Sphere())
    const mesh=new T.Mesh(tile,surface)
    mesh.name='Highlands and headlands'
    mesh.castShadow=mesh.receiveShadow=true
    scene.add(mesh)
  }
  escarpments(T,scene,detail)
  faultFaces(T,scene,detail)
}

// A rock face is allowed to fold back on itself, unlike a height field. Sweep
// successive contours from the waterline to the shoulder, preserving the same
// primary faults across their full height. Bedding planes and broken ledges
// cut across them on a shallower diagonal.
function faultFaces(T,scene,detail){
  const material=highlandMaterial(T,detail,false)
  const grey=new T.Color(0x68666a),bracken=new T.Color(0x635e42)
  const tint=new T.Color()
  const stems=[],hues=[]
  let state=4638
  const random=()=>((state=imul(state,1664525)+1013904223>>>0)/4294967296)
  // Heather, tufts of sedge and moor grass take root on exposed ledges.
  function tuft(x,y,z,scale){
    const amber=random()>.74
    const bottom=amber?[.086,.055,.019]:[.036,.051,.018]
    const top=amber?[.43,.283,.09]:[.19,.229,.061]
    for(let j=0;j<8;j++){
      const a=j*2.399+random()*.8,S=sin(a),C=cos(a)
      const h=scale*(.45+random()*.53)
      const reach=scale*(.15+random()*.56)
      const w=h*(.032+random()*.05)
      const X=x+reach*.26*C,Z=z+reach*.26*S
      const t0=[X-S*w,y-.12,Z+C*w],t1=[X+S*w,y-.12,Z-C*w]
      const mid=[x+reach*.54*C+w*S,y+h*.77,z+reach*.54*S-w*C]
      const tip=[x+reach*C+h*.11,y+h,z+reach*S]
      stems.push(...t0,...t1,...mid,...mid,...tip,...t0)
      hues.push(...bottom,...bottom,...top,...top,...top,...bottom)
    }
  }
  function panel(name,length,cols,rows,seed,edge){
    const positions=[],colors=[],faces=[],relief=[]
    const stride=cols+1
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const t=j/rows,s=i*length/cols
      const bed=s+seed
      const u=bed+1.8*n(bed,34,10)+2.3*t
      const cap=39+1.35*n(u,4,7)+.61*n(u,9,3)
      const y=mix(-3,cap,t)
      const fold=u+n(u,y,4)*.49+n(u,y,1.3)*.18
      const v=y+.18*u+1.16*n(bed,y,12)+.39*n(bed,y,3)
      const seam=abs(n(fold,v*.22,4.3))
      const cracks=1-ramp(.035,.186,seam)
      const ledge=1-abs(n(fold*.5,v,3.9))
      const shelf=ramp(.45,.71,ledge)
      const strike=n(u,v*.26,6)
      const fine=n(u,v,.86)+.33*n(v,u,.453)
      const macro=n(u,v*.38,12)
      const weather=2.6*strike-1.44*cracks+1.8*shelf+.82*n(fold,v*.7,2.1)+.42*fine
      const wear=(.58+.42*ramp(0,12,s)*ramp(length,length-9,s))
      const bench=6+17*(1-t)**1.24+7*n(bed,89,13)*(1-t)
      let d=bench+(weather+4.6*macro)*wear
      d=mix(d,-3.1,ramp(.81+.09*macro+.04*strike,1,t))
      const p=edge(s,d,y+.17*fine,t)
      positions.push(...p)
      relief.push([cracks,ledge,macro,fine,strike])
      const k=j*stride+i
      if(i&&j){
        const a=k-stride-1,b=k-stride,c=k-1
        if(hash(i,j)<0)faces.push(a,b,k,k,c,a)
        else faces.push(a,b,c,b,k,c)
      }
    }
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geom.setIndex(faces)
    geom.computeVertexNormals()
    const normals=geom.attributes.normal
    for(let i=0;i<relief.length;i++){
      const [cracks,ledge,macro,fine,strike]=relief[i]
      const y=positions[i*3+1]
      const ambient=.87+.16*macro+.18*strike+.09*fine+.14*ledge
      const runoff=.52+.48*ramp(.1,5.3,y)
      const moss=ramp(-.05,.83,normals.getY(i)+.22*fine+.18*macro)
      tint.copy(grey).lerp(bracken,moss).multiplyScalar(1.32*ambient*runoff*(1-.56*cracks))
      colors.push(tint.r,tint.g,tint.b)
      const x=positions[i*3],z=positions[i*3+2]
      if(normals.getY(i)>.71&&y>6&&y<39.75&&z>58&&!(z<120&&x>42&&x<76)
          &&abs(x-22)>6.5&&random()<.17&&n(x,y,4)>-.18){
        tuft(x,y,z,.28+random()*.84)
      }
    }
    geom.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    const rock=new T.Mesh(geom,material)
    rock.name=name
    rock.castShadow=rock.receiveShadow=true
    scene.add(rock)
  }
  panel('The north shore · black schist',169,337,71,478,(s,d,y,t)=>{
    const x=s-84.5
    const walk=ramp(42,45,x)*ramp(78,74,x)
    const span=ramp(12,6,abs(x-22))
    d=mix(d,min(d,8+10*(1-t)),walk)
    d=mix(d,min(d,4+13*(1-t)),span)
    const apron=ramp(76,84.5,abs(x))
    return [mix(x,Math.sign(x)*75,apron),mix(y,15,apron),mix(72+d,69,apron)]
  })
  panel('The eastern crags',67,134,58,9,(s,d,y,t)=>{
    const z=82-s
    const blend=ramp(23,56,z)*ramp(82,75,z)
    return [76+d*blend,mix(9,y,blend),z]
  })
  panel('The western spur',52,107,57,892,(s,d,y)=>{
    const z=24+s
    const blend=ramp(32,54,z)*ramp(76,70,z)
    return [-76-d*blend,mix(9,y,blend),z]
  })
  panel('The south shore · ledges',114,238,72,140,(s,d,y,t)=>{
    const a=s/32-.21
    if(abs(a-1.571)<.38)d=mix(d,min(d,3+14*(1-t)),ramp(.38,.16,abs(a-1.571)))
    const r=32+d
    return [22+cos(a)*r,y,222-sin(a)*r]
  })
  const scrub=new T.BufferGeometry()
  scrub.setAttribute('position',new T.Float32BufferAttribute(stems,3))
  scrub.setAttribute('color',new T.Float32BufferAttribute(hues,3))
  scrub.computeVertexNormals()
  const grass=new T.Mesh(scrub,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  grass.name='Tufts of sedge in the rock seams'
  grass.receiveShadow=grass.castShadow=true
  scene.add(grass)
}

// Each ridge is built up from asymmetric, leaning, fractured pillars. Changes in
// taper and dip break the symmetry, while the waterline stains each rock equally.
function escarpments(T,scene,detail){
  const positions=[],colors=[]
  let seed=2983
  const random=()=>((seed=imul(seed,1664525)+1013904223>>>0)/4294967296)
  const slate=new T.Color(0x39393e),quartz=new T.Color(0x827668),lichen=new T.Color(0x6c693c)
  const stone=new T.Color(),tint=new T.Color()
  function shard(cx,cz,rx,rz,base,peak){
    if((cx+rx*1.35>44 && cx-rx*1.35<74 && cz+rz*1.55>76 && cz-rz*1.5<110) ||
      (abs(cx-22)<6+rx*1.4 && cz+rz>76 && cz-rz<185))return
    const segments=5+floor(random()*3),azimuth=6.28*random(),fall=random()-.5
    const dx=rx*(random()-.5)*.58, dz=rz*(random()-.5)*.65
    const cuts=peak-base>9?[0,.47,.78,.96]:[0,.89]
    const rings=[]
    const cap=[cx+dx,peak,cz+dz]
    for(let i=0;i<segments;i++){
      const a=azimuth+(i+random()*.32)*6.283/segments
      const radius=.78+random()*.32
      const column=[]
      for(let j=0;j<cuts.length;j++){
        const lift=cuts[j]
        const size=radius*(1.17-.58*lift+(random()-.5)*.34)
        const rise=lift*(.94+.084*random()+.12*fall*sin(a))
        column.push([cx+dx*lift+rx*cos(a)*size,mix(base,peak,rise),cz+dz*lift+rz*sin(a)*size])
      }
      column.push(cap)
      rings.push(column)
    }
    stone.copy(slate).lerp(quartz,.14+.58*random())
    function triangle(a,b,c,shade,moss){
      for(const v of [a,b,c]){
        const k=.55+.45*ramp(.15,2.7,v[1])
        const ao=mix(.47,1,ramp(base,peak,v[1]))
        tint.copy(stone).lerp(lichen,moss).multiplyScalar(k*shade*ao)
        colors.push(tint.r,tint.g,tint.b)
        positions.push(...v)
      }
    }
    for(let i=0;i<segments;i++){
      const left=rings[i],right=rings[(i+1)%segments]
      for(let j=0;j<cuts.length;j++){
        const shade=.91+.21*random()
        const cap=j===cuts.length-1
        const moss=(cap?.76:.29)*random()**2
        triangle(left[j],left[j+1],right[j],shade,moss)
        if(!cap)triangle(right[j],left[j+1],right[j+1],shade*.95,moss)
      }
    }
  }
  // Dykes descending towards the lake. Groups of smaller shards at the base.
  for(let i=0;i<45;i++){
    const east=i>=58
    const x=east?79+random()*8:-82+random()*164
    const z=east?47+random()*38:76+random()*6+n(x,77,13)*3
    const r=2.7+random()*5.7
    const reach=5+random()*15+6*n(x,z,16)
    const crest=15.3+4.7*n(x,z,8)+4.7*random()
    const run=1+floor(reach/3.2)
    for(let j=0;j<run;j++){
      const t=j/run
      const a=x+(east?reach*t:random()*3)
      const b=z+(east?random()*3:reach*t)
      const h=crest*(1-t**1.24)+random()*t*4
      const radius=r*(1-t*.61)
      shard(a,b,radius,radius*(.45+1.2*random()),-3,h)
      shard(a+radius*.6,b+radius*.7,radius*.65,radius*.42,-2,h*(.46+.42*random()))
    }
  }
  for(let i=0;i<164;i++){
    const a=random()*4.31-.56
    const r=46+18*random(),x=22+r*cos(a),z=222-r*sin(a)
    const y=height(x,z)
    if(y>21)continue
    shard(x,z,1+random()*5,2+random()*3,-4,max(0,y)+1+random()*5)
  }
  for(let i=0;i<940;i++){
    const a=random(),r=.23+3.4*random()**2
    const x=a<.53?-115+230*random():a<.73?76+random()*34:-120+random()*380
    const z=a<.53?91+8*n(x,70,19)+28*random()**2:a<.73?30+random()*68:49+random()*59
    const y=height(x,z)
    if(y>8||y<-11&&r<1.4)continue
    const foot=max(0,y)
    shard(x,z,r,r*(.71+random()*.5),min(-2,foot-2*r),foot+r*(.31+random()*.92))
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geom.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geom.computeVertexNormals()
  const mesh=new T.Mesh(geom,highlandMaterial(T,detail,false))
  mesh.name='Fractured schist and waterline scree'
  mesh.castShadow=mesh.receiveShadow=true
  scene.add(mesh)
}
// A seamless rock, soil and heather detail map. Octaves wrap in lattice space
// so mipmapping keeps the loch shoreline stable during long camera moves.
function grain(T){
  const s=512, texels=new Uint8Array(s*s*4)
  function octave(x,z,p){
    x*=p/s;z*=p/s
    const i=floor(x),j=floor(z),k=(i+1)%p,l=(j+1)%p
    return mix(mix(hash(i,j),hash(k,j),smooth(x-i)),mix(hash(i,l),hash(k,l),smooth(x-i)),smooth(z-j))
  }
  // Distance to the nearest boundary between neighbouring mineral grains.
  // A second warped octave fractures large plates into smaller pieces.
  function cracks(x,z,tiles){
    const u=x*tiles/s+tiles,v=z*tiles/s+tiles,ix=floor(u),iz=floor(v)
    let a=6,b=6
    for(let j=iz-1;j<=iz+1;j++)for(let i=ix-1;i<=ix+1;i++){
      const uu=i%tiles,vv=j%tiles
      const dx=i+.5+.44*hash(uu,vv+113)-u
      const dz=j+.5+.44*hash(vv,uu+37)-v
      const d=dx*dx+dz*dz
      if(d<a){b=a;a=d}
      else if(d<b)b=d
    }
    return sqrt(b)-sqrt(a)
  }
  for(let x=0;x<s;x++)for(let z=0;z<s;z++){
    const offset=(x+s*z)*4
    const a=octave(x,z,6),b=octave(x,z,16),c=octave(x,z,40),d=octave(x,z,104),e=hash(x,z)
    texels[offset]=255*unit(.5+.3*a+.18*b+.15*c+.1*d+.16*e)
    texels[offset+1]=255*unit(.44+.24*e+.27*d+.14*c+.12*b)
    texels[offset+2]=255*unit(.24+.34*(1-abs(a+b*.65))+.31*c+.25*d)
    const u=x+11*a+3*c+d,v=z+8*b+2*d
    const split=cracks(u,v,8)
    const faults=ramp(.001,.093,split)*.42+ramp(.015,.5,split)*.34
    texels[offset+3]=255*unit(faults+.17*ramp(.0,.2,cracks(v,u,19))+.13*c+.09*d+.06*e)
  }
  const tex=new T.DataTexture(texels,s,s)
  tex.name='Moors · mineral and heather speckle'
  tex.generateMipmaps=true; tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;tex.needsUpdate=true
  return tex
}
function highlandMaterial(T,detail,paths){
  const mat=new T.MeshLambertMaterial({vertexColors:true})
  mat.customProgramCacheKey=()=>paths?'Highlands':'Escarpment'
  mat.onBeforeCompile=shader=>{
    shader.uniforms.moor={value:detail}
    const vary='varying vec3 vLand; varying vec3 vSlope; '+(paths?'varying vec2 vTrail; ':'')
    shader.vertexShader=vary+(paths?'attribute vec2 trail; ':'')+'\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      'vLand=position;vSlope=normal;'+(paths?'vTrail=trail;':'')+'\n#include <begin_vertex>')
    shader.fragmentShader=vary+'uniform sampler2D moor;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      vec3 face = pow(abs(vSlope),vec3(4.0));
      face /= max(0.01,dot(face,vec3(1.)));
      vec4 field = texture2D(moor,vLand.zy*.078) * face.x
                + texture2D(moor,vLand.xz*.078) * face.y
                + texture2D(moor,vLand.xy*.078) * face.z;
      vec3 detail=field.rgb;
      vec3 scree = texture2D(moor, (vLand.xz + vLand.y * vec2(.55,-.64))*.38).rgb;
      `+(paths?`
      if(abs(vLand.x)>65.0 && abs(vLand.x)<203.0 && abs(vLand.z)<135.){
        float footway = abs(vTrail.x+detail.r-.5);
        float rim= 1.-smoothstep(1.35, 3.7, footway+detail.b-.5);
        float rut = smoothstep(.1,.96,abs(footway-1.05));
        float fades = smoothstep(-.023,.02,vTrail.y)*(1.-smoothstep(.988,1.015,vTrail.y));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.301,.199,.094)*(1.05-rut*.16),rim*fades);
      }`:'')+`
      float strata = smoothstep(.2,.78,detail.b*.6+detail.r*.4);
      diffuseColor.rgb *= .46+detail.r*.55+detail.g*.32+strata*.24+scree.g*.21;
      diffuseColor.rgb += vec3(.011,.014,.0014)*smoothstep(.68,.8,detail.r)*face.y;
      float reliefFactor = `+(paths?'1.0-smoothstep(.52,.95,vSlope.y)':'1.0')+`;
      vec2 bedding = vec2(.072*vLand.x-.058*vLand.z,.107*vLand.y+.015*vLand.x+.023*vLand.z);
      vec4 fracture = texture2D(moor,bedding+vec2(.006*detail.g,.014*detail.r));
      float joint = min(field.a*1.37,fracture.a);
      float pore = smoothstep(.07,.49,joint);
      float lichen = smoothstep(.43,.68,vSlope.y*.48 + fracture.r*.54 + scree.g*.31-.08);
      float seam = smoothstep(.3,.72,field.a*fracture.b+.36*scree.r);
      vec3 gneiss = diffuseColor.rgb * (.48+.63*pore+.29*seam);
      gneiss *= mix(vec3(.78,.92,.98),vec3(1.34,1.13,.95),smoothstep(.28,.62,field.r));
      gneiss = mix(gneiss,vec3(.138,.151,.058)*(.48+detail.b+.52*scree.g),lichen*.71);
      diffuseColor.rgb = mix(diffuseColor.rgb,gneiss,reliefFactor);
      float scarpRelief = (.11*field.a+.095*fracture.a+.031*detail.b+.008*scree.r)*reliefFactor;
      if(vLand.z>279.){
        float cover=smoothstep(296.,316.,vLand.z+14.*(field.g-.5)+4.*(scree.b-.5))
          *smoothstep(.35,.94,vSlope.y+field.g*.14)*smoothstep(8.,25.,vLand.y);
        vec3 frost=vec3(.78,.836,.912)*(.71+.21*scree.r+.31*detail.g+.10*detail.r);
        diffuseColor.rgb=mix(diffuseColor.rgb,frost,cover);
        scarpRelief+=cover*(.067*detail.g+.029*detail.b+.015*scree.g);
      }
      `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      if(vLand.y<40.01 && vLand.y>7. && vLand.z>43. && vLand.z<111. && abs(vLand.x)<110.){
        vec3 n=normal*mat3(viewMatrix);
        vec3 lampPos=vec3(round((vLand.x+9.)/34.)*34.-9.,39.,83.);
        vec3 L=lampPos-vLand;
        float dl=length(L);
        float ca=max(0.,dot(n,normalize(L)));
        float scattered=(.12+ca)*pow(1.-smoothstep(.5,21.,dl),3.);
        outgoingLight+=diffuseColor.rgb*vec3(1.3,.776,.339)*scattered;
      }
      #include <opaque_fragment>
    `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 dxRock = dFdx(-vViewPosition);
      vec3 dyRock = dFdy(-vViewPosition);
      vec3 axRock = cross(dyRock,normal);
      vec3 ayRock = cross(normal,dxRock);
      float detRock = dot(axRock,dxRock);
      vec3 rockGrad = sign(detRock)*(dFdx(scarpRelief)*axRock+dFdy(scarpRelief)*ayRock);
      normal = normalize(normal-rockGrad / max(.00001,abs(detRock)+length(rockGrad)*.98));
    `)
  }
  return mat
}
