import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {Reflector} from 'three/addons/objects/Reflector.js'

export function basin(ctx){
 const {THREE:T,scene}=ctx
 const {PI,sin,cos}=Math, sector=PI/4
 const tower=new T.Group(), slides=[]
 tower.name='The eight fonts'
 scene.add(tower)
 let seed=4327
 const grain=new T.DataTexture(Uint8Array.from({length:128*128},()=>((seed=Math.imul(16807,seed)>>>0)>>>13)&255),128,128,T.RedFormat)
 grain.minFilter=T.LinearMipmapLinearFilter;grain.magFilter=T.LinearFilter;grain.generateMipmaps=true
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.needsUpdate=true
 function finish(color,roughness,metalness=0){
  const mat=new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide})
  mat.onBeforeCompile=s=>{
   s.uniforms.grit={value:grain}
   s.vertexShader='varying vec3 localStone;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalStone=(modelMatrix*vec4(position,1.)).xyz;')
   s.fragmentShader='varying vec3 localStone; uniform sampler2D grit;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 p=localStone.xy+vec2(.673,-.615)*localStone.z;
    float scale=texture2D(grit,p*.08).r;
    float drip=texture2D(grit,p*vec2(.62,.036)).r;
    float speck=texture2D(grit,p*1.83).r;
    float patina=smoothstep(.54,.84,scale*.46+drip*.32+speck*.22);
    diffuseColor.rgb*=mix(vec3(.85+.2*speck),mix(vec3(.53,.495,.4),vec3(.22,.59,.53),metalness),patina);
    `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor+=.19*patina+.075*speck;')
  }
  return mat
 }
 const china=finish(0xe4ded1,.18), limestone=finish(0xb5afa1,.46),shadow=finish(0x716960,.52),
       brass=finish(0xaa804a,.21,.63),gilt=finish(0xe0b566,.19,.5),lead=finish(0x302925,.29,.38),glass=finish(0x686866,.11,.72)
 const batch=new Map()
 function part(g,m,x=0,y=0,z=0){
  if(!batch.has(m))batch.set(m,[])
  batch.get(m).push((g.index?g.toNonIndexed():g).translate(x,y,z))
 }
 function bake(parent){
  for(const [mat,list] of batch){
   const mesh=new T.Mesh(mergeGeometries(list),mat)
   mesh.castShadow=mesh.receiveShadow=true
   parent.add(mesh)
  }
  batch.clear()
 }
 const box=(mat,x,y,z,w,h,d)=>part(new T.BoxGeometry(w,h,d),mat,x,y,z)
 const orb=(mat,x,y,z,a,b=a,c=a)=>part(new T.SphereGeometry(1,12,8).scale(a,b,c),mat,x,y,z)
 const pipe=(mat,r,points,n=12)=>part(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),n,r,7,false),mat)
 function turn(mat,profile,x=0,z=0,count=16){
  part(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),count,count===8?-PI/8:0),mat,x,0,z)
 }
 turn(shadow,[[0,0],[1.15,0],[1.15,.19],[.846,.25],[.846,2.69],[1.13,2.84],[1.13,3.5],[0,3.5]],0,0,8)
 turn(limestone,[[.83,.16],[.91,.22],[.91,.27],[.89,.29],[.865,.31],[.865,1.29],[.916,1.32],[.916,1.37],[.87,1.39],[.87,2.68],[.92,2.7],[.92,2.73],[1.08,2.8],[1.115,2.83],[1.15,2.85],[1.15,2.89],[1.19,2.9],[1.19,2.96],[1.16,2.98],[1.16,3.59],[1.19,3.6],[1.19,3.63],[1.23,3.67],[1.23,3.73],[1.21,3.75],[0,3.75]],0,0,8)
 bake(tower)
 const bay=new T.Group(),drawer=new T.Group()
 function arch(x,y,z,w,h,mat,r){
  for(const s of [-1,1]){
   box(mat,x+s*w,y+h*.31,z,r*2,h*.62,r*2)
   pipe(mat,r,[[x+s*w,y+h*.62,z],[x+s*w*.88,y+h*.79,z],[x+s*w*.45,y+h*.92,z],[x,y+h,z]],8)
  }
 }
 for(const s of [-1,1]){
  const x=.315*s
  turn(china,[[.077,.225],[.077,.31],[.063,.34],[.049,.36],[.049,1.27],[.077,1.32],[.077,1.39],[.095,1.4],[.095,1.47],[.084,1.5],[.067,1.51],[.065,1.55],[.054,1.56],[.054,2.55],[.071,2.57],[.071,2.6],[.095,2.63],[.105,2.66],[.105,2.71],[.135,2.73],[.135,2.78]],x,.81)
  box(shadow,s*.172,.586,.807,.017,.62,.025)
  box(china,s*.194,.586,.811,.022,.62,.03)
 }
 box(shadow,0,2.04,.811,.475,1.19,.025)
 arch(0,1.46,.84,.231,1.23,china,.022)
 arch(0,1.48,.841,.195,1.16,limestone,.012)
 for(const s of [-1,1])pipe(china,.015,[[s*.196,2.32,.85],[s*.104,2.38,.85],[s*.086,2.51,.85],[0,2.578,.85]])
 box(glass,0,2.046,.846,.332,.516,.036)
 for(const s of [-1,1]){
  box(brass,s*.17,2.046,.864,.017,.55,.02)
  box(brass,0,2.046+s*.265,.864,.35,.016,.02)
  box(china,s*.19,2.046,.841,.029,.58,.047)
 }
 box(china,0,1.747,.856,.449,.049,.114)
 for(let i=0;i<4;i++){
  const x=(i-1.5)*.214
  box(shadow,x,3.27,1.073,.181,.523,.013)
  box(limestone,x,3.199,1.086,.129,.322,.022)
  arch(x,3.024,1.108,.096,.544,china,.016)
  arch(x,3.037,1.105,.071,.482,limestone,.011)
  box(china,x,3.024,1.106,.193,.024,.028)
 }
 bake(bay)
 // Segmented granite apron, with lead joints between the sliding wedges.
 for(const offset of [-1,0,1]){
  const g=new T.LatheGeometry([[.57,.015],[1.62,.015],[1.65,.054],[1.65,.134],[1.62,.16],[.88,.265],[.57,.265],[.57,.015]].map(p=>new T.Vector2(...p)),5,(offset-.49)*sector/3,.98*sector/3)
  part(g,limestone)
 }
 const vertices=[],indices=[],uv=[]
 const rings=[[0,.86],[.67,.86],[.72,.89],[.93,1.065],[.976,1.112],[1,1.175],[1,1.208],[.983,1.232],[.944,1.246],[.863,1.246],[.817,1.22],[.789,1.175],[.65,1.045],[.53,.992],[.32,.959],[0,.95]]
 const N=48
 for(const [k,[r,y]] of rings.entries())for(let j=0;j<N;j++){
  const a=2*PI*j/N,q=v=>Math.sign(v)*Math.abs(v)**.47,z=1.188+.383*r*q(cos(a))
  vertices.push(.398*z*r*q(sin(a)),y,z)
  uv.push(j/N,k/rings.length)
  const n=N*k+j,b=N*k+(j+1)%N
  if(k)indices.push(n-N,b-N,b,b,n,n-N)
 }
 const bowl=new T.BufferGeometry()
 bowl.setAttribute('position',new T.Float32BufferAttribute(vertices,3));bowl.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 bowl.setIndex(indices);bowl.computeVertexNormals()
 part(bowl,china)
 turn(brass,[[.07,.95],[.07,.958],[.055,.966],[0,.966]],0,1.19)
 for(let i=0;i<7;i++)orb(lead,.033*sin(i*2*PI/7),.966,1.19+.033*cos(i*2*PI/7),.008,.001,.008)
 turn(brass,[[.086,1.213],[.086,1.259],[.073,1.275],[.046,1.288],[.043,1.327],[.029,1.336],[.029,1.455],[.044,1.464],[.043,1.49],[.021,1.5],[.021,1.557],[0,1.557]],0,.922)
 pipe(brass,.032,[[0,1.4,.922],[0,1.434,.998],[0,1.452,1.094],[0,1.418,1.162],[0,1.345,1.18]],20)
 turn(brass,[[.026,1.317],[.041,1.317],[.041,1.346],[.033,1.355]],0,1.18)
 orb(lead,0,1.318,1.18,.026,.002,.026)
 for(let i=0;i<4;i++){
  const x=.084*sin(i*PI/2),z=.084*cos(i*PI/2)
  pipe(brass,.012,[[0,1.548,.922],[x,1.548,.922+z]],3)
  orb(gilt,x,1.548,.922+z,.02)
 }
 orb(china,0,1.566,.922,.033,.014,.033)
 bake(drawer)
 for(let i=0;i<8;i++){
  const side=bay.clone(),panel=drawer.clone()
  tower.add(side);side.rotation.y=i*sector
  side.add(panel);slides.push(panel)
 }
 // The chased serpent coils round just one spout.
 const coil=[]
 for(let i=0;i<=50;i++){
  const t=i/50,a=t*PI*4+.74
  coil.push([.034*sin(a),1.427+.03*sin(PI*t)-.02*t+.032*cos(a),.969+t*.201])
 }
 coil.push([0,1.43,1.197],[0,1.396,1.212])
 pipe(gilt,.0075,coil,56)
 orb(gilt,0,1.393,1.212,.015,.024,.01)
 for(const s of [-1,1])orb(lead,s*.008,1.394,1.22,.0026)
 bake(slides[0])
 // Give the closest panel a live silvered surface. Avoid recursive water passes.
 const mirror=new Reflector(new T.PlaneGeometry(.32,.506),{color:0x998d7b,textureWidth:192,textureHeight:288,clipBias:.003})
 mirror.position.set(0,2.046,.865)
 const render=mirror.onBeforeRender
 mirror.onBeforeRender=function(renderer,world,camera,...args){
  if(camera!==ctx.camera)return
  render.call(this,renderer,world,camera,...args)
 }
 ctx.updates.push(()=>{
  const {x,z}=ctx.camera.position
  const i=((Math.round((Math.atan2(x,z)-tower.rotation.y)/sector)%8)+8)%8
  const side=slides[i].parent
  mirror.visible=Math.hypot(x,z)<6&&tower.position.y>-.2
  if(mirror.parent!==side)side.add(mirror)
 })
 return (open=0)=>{
  const ease=t=>T.MathUtils.smootherstep(t,0,1)
  for(let i=0;i<8;i++)slides[i].position.z=-.283*ease((open-.009*i)/.242)
  const drop=ease((open-.315)/.685)
  tower.position.y=-3.91*drop-17*ease((open-.785)/.215)
  tower.rotation.y=-sector*ease((open-.19)/.81)
  tower.visible=open<1
 }
}
