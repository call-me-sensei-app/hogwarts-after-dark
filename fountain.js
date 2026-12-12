import {Reflector} from 'three/addons/objects/Reflector.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// The two courts have independent cisterns. Distances here are measured
// from the foot of each fountain, so the stonework and water share one origin.
export function fountain({THREE:T,scene,materials,circle,updates},x,z,west){
 const {sin,cos,PI}=Math,tau=2*PI
 const root=new T.Group()
 root.name=west?'Armillary fountain':'Fountain of the east cloister'
 root.position.set(x,40,z);scene.add(root)
 const n=west?8:12,R=west?3.5:2.71,H=west?.97:.79
 const t={value:0},N=west?8:12
 circle(x,z,R+.55)
 let seed=west?4229:7893
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const batch=new Map()
 function put(m,g){
  if(!batch.has(m))batch.set(m,[])
  batch.get(m).push(g.index?g.toNonIndexed():g)
 }
 const v=(r,y,a)=>new T.Vector3(sin(a)*r,y,cos(a)*r)
 const stone=materials.trim.clone(),slate=materials.dark.clone()
 const gold=new T.MeshStandardMaterial({color:0xc69957,metalness:.69,roughness:.27,emissive:0x1d1206})
 const metal=gold.clone();metal.color.set(0x5b8078);metal.roughness=.42;metal.emissive.set(0x071611)
 const flame=new T.MeshBasicMaterial({color:new T.Color(3.16,1.88,.61)})
 const leaf=new T.MeshLambertMaterial({color:0x556842,side:T.DoubleSide,map:stone.map})
 for(const m of [stone,slate]){
  m.side=T.DoubleSide
  m.customProgramCacheKey=()=>`fountain/${H}`
  m.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 fountainP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n fountainP=position;')
   shader.fragmentShader='varying vec3 fountainP;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 plane=fountainP.xz+.113*fountainP.y;
    float dirt=texture2D(map,.32*plane).r;
    float tarnish=texture2D(map,plane*1.192).g;
    float mineral=smoothstep(.21,.76,dirt*.78+tarnish*.44);
    float line=abs(fountainP.y-${H.toFixed(3)}+.09*tarnish);
    float ring=1.-smoothstep(.02,.18,line);
    float soaked=1.-smoothstep(.22,1.54,fountainP.y+.23*dirt);
    diffuseColor.rgb*=mix(vec3(.39,.52,.47),vec3(.97,.98,1.),mineral);
    diffuseColor.rgb*=1.-.41*soaked;
    diffuseColor.rgb+=vec3(.21,.24,.17)*ring*mineral;
    diffuseColor.rgb*=.67+.33*smoothstep(.09,.44,fountainP.y);
   `).replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    const float gap=${(tau/n).toFixed(6)};
    float lightA=(floor(atan(fountainP.x,fountainP.z)/gap)+.5)*gap;
    vec3 lamp=vec3(${(R+.228).toFixed(3)}*sin(lightA),${(H+.353).toFixed(3)},${(R+.228).toFixed(3)}*cos(lightA));
    float falloff=length(fountainP-lamp);
    totalEmissiveRadiance+=vec3(1.,.491,.13)*exp(-falloff*4.83)*(.67+.59*mineral);
   `)
  }
 }
 function turn(m,path,sides=n*4){
  const g=new T.LatheGeometry(path.map(([r,y])=>new T.Vector2(r,y)),sides)
  const uv=g.attributes.uv
  for(let i=0;i<uv.count;i++){
   const [r,y]=path[i%path.length]
   uv.setXY(i,uv.getX(i)*tau*path[0][0],y+r*.69)
  }
  put(m,g)
 }
 function ball(m,p,r,h=r,w=r,angle=0){
  put(m,new T.SphereGeometry(1,10,7).scale(r,h,w).rotateY(angle).translate(...p))
 }
 const tube=(m,rad,y,w)=>put(m,new T.TorusGeometry(rad,w,7,n*6).rotateX(PI*.5).translate(0,y,0))
 const flare=new T.MeshBasicMaterial({color:new T.Color(.33,.86,.97)})
 // Cyma mouldings, a recessed bronze frieze, and a chamfered rim.
 turn(stone,[[R+.6,.0],[R+.6,.15],[R+.51,.24],[R+.32,.24],[R+.22,.36],[R+.21,H-.17],[R+.35,H-.08],[R+.35,H+.095],[R+.27,H+.156],[R+.032,H+.156],[R,H+.108],[R,H-.22]],n*4)
 turn(slate,[[R+.23,.33],[R+.235,H-.18]])
 tube(gold,R+.232,.395,.022);tube(gold,R+.234,H-.19,.023);tube(gold,R+.12,H+.156,.015)
 const lower=west?1.29:1.55,lip=west?2.87:2.5
 turn(stone,[[1.07,.45],[1.07,H+.17],[.99,H+.26],[.82,H+.27],[.66,H+.54],[.56,lip-.65],[.7,lip-.59],[lower-.17,lip-.34],[lower,lip-.21],[lower,lip-.038],[lower-.05,lip],[.18,lip]])
 turn(metal,[[.85,H+.26],[.84,H+.31],[.76,H+.35],[.54,lip-.57],[.51,lip-.57]])
 for(const [r,y,b] of [[.99,H+.2,.042],[.66,H+.51,.053],[.62,lip-.61,.07],[lower,lip-.18,.042],[lower,lip-.032,.044]])tube(gold,r,y,b)
 if(west){
  turn(metal,[[.53,lip],[.37,3.19],[.29,3.5],[.65,3.57],[.66,3.7],[.29,3.77],[.19,4.06],[0,4.08]])
  for(const y of [3.59,3.7])tube(gold,.67,y,.037)
  const sphere=new T.Group();root.add(sphere);sphere.position.y=5.15
  for(let k=0;k<5;k++){
   const band=new T.Mesh(new T.TorusGeometry(1.19-.147*k,k===0?.049:.027,8,80),k%2?metal:gold)
   band.rotation.set(k*.68+.5,k*1.21,k*.91);sphere.add(band)
   const moon=new T.Mesh(new T.SphereGeometry(k%2?.069:.094,12,9),k%2?flare:flame)
   moon.position.x=1.19-.147*k;band.add(moon)
   if(k===0){
    const marks=new T.InstancedMesh(new T.BoxGeometry(1,1,1),gold,72)
    for(let i=0;i<72;i++){
     const a=tau*i/72
     marks.setMatrixAt(i,new T.Matrix4().makeRotationZ(a).scale(new T.Vector3(.014,i%6?.105:.184,.12)).setPosition(-sin(a)*1.19,cos(a)*1.19,0))
    }
    band.add(marks)
   }
  }
  ball(flame,v(0,5.15,0),.249)
  updates.push(clock=>sphere.rotation.set(.18*sin(clock*.27),clock*.237,.19))
 }else{
  turn(stone,[[.66,lip],[.38,lip+.31],[.34,3.17],[.82,3.44],[.9,3.55],[.9,3.75],[.21,3.75],[.18,4.13],[0,4.33]])
  tube(gold,.9,3.58,.044);tube(gold,.9,3.727,.038)
  ball(flame,v(0,4.22,0),.185)
  turn(gold,[[.26,4.32],[.13,4.49],[.14,4.58],[.001,4.99]])
 }
 for(let j=0;j<n*3;j++){
  const a=j*tau/(n*3)
  // Fluted basin lobes, radial scallops and bronze spouting mouths.
  ball(stone,v(.63,lip-.413,a),.117,.206,.43,a)
  ball(gold,v(.66,H+.62,a),.034,.29,.046,a)
  if(j%3===0){
   ball(metal,v(lower,lip-.118,a),.159,.144,.19,a)
   ball(gold,v(lower+.12,lip-.106,a),.105,.091,.109,a)
  }
  const b=a+PI/n
  if(j%3===0){
   ball(stone,v(R+.266,H*.63,b),.25,.215,.16,b)
   for(let k=0;k<8;k++){
    const q=k*tau/8
    const pt=v(R+.4,H*.63+.12*cos(q),b).add(v(.12*sin(q),0,b+PI/2))
    ball(gold,pt,.043,.053,.032,b)
   }
   ball(metal,v(R+.42,H*.63,b),.078,.095,.055,b)
   ball(gold,v(R+.228,H+.205,b),.15,.075,.15,b)
   ball(flame,v(R+.228,H+.353,b),.068,.106,.068,b)
   ball(metal,v(R+.228,H+.468,b),.115,.06,.115,b)
  }
  if(j%4===2){
   const stem=[],length=14+Math.floor(rand()*9)
   for(let k=0;k<length;k++){
    const side=k%2?1:-1,y=H+.158-k*.036
    const curve=b+.115+.015*sin(k*.51)
    const A=curve+side*(.014+.01*rand())
    const depth=.238+.121*Math.min(1,Math.max(0,(y-H+.224)*9))
    stem.push(v(R+depth,y,curve))
    const P=v(R+depth+.013+.023*rand(),y,A)
    const g=new T.OctahedronGeometry(.082).scale(.81,1.51,.17).rotateZ(side*(.49+.31*rand())).rotateY(A).translate(...P)
    put(leaf,g)
   }
   put(leaf,new T.TubeGeometry(new T.CatmullRomCurve3(stem),length,.012,4))
  }
 }
 const jet=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{clock:t},
  vertexShader:`varying vec2 tex;varying vec3 eye,n;
    void main(){
     tex=uv;n=normalMatrix*normal;
     vec4 p=modelViewMatrix*vec4(position,1.);
     eye=-p.xyz;
     gl_Position=projectionMatrix*p;
    }`,
  fragmentShader:`varying vec2 tex;varying vec3 eye,n; uniform float clock;
   void main(){
    float u=tex.x-.81*clock;
    float a=tex.y*6.283;
    float gloss=sin(a*3.+u*47.)*.25+.17*cos(2.*a-121.*u)+.58;
    float fres=pow(1.-abs(dot(normalize(n),normalize(eye))),2.);
    float glitter=pow(gloss,6.);
    vec3 c=vec3(.079,.241,.29)+vec3(.26,.55,.58)*fres+glitter*vec3(2.,2.13,1.92);
    gl_FragColor=vec4(c,.37+.46*fres+.1*gloss);
   }`
 })
 const particles=[],falls=[]
 function flow(a,r,y,dr,dy,vy){
  const path=new T.QuadraticBezierCurve3(v(r,y,a),v(r+dr*.5,y+vy*.5,a),v(r+dr,y-dy,a))
  put(jet,new T.TubeGeometry(path,25,.033,7))
  const seconds=Math.sqrt((dy+vy)/4.905)
  falls.push({a,r,y,dr,dy,vy,seconds})
  for(let j=0;j<55;j++)particles.push([falls.length-1,rand(),.25+rand(),rand()*tau,j>=24])
 }
 for(let j=0;j<N;j++){
  const a=j*tau/N
  flow(a,lower+.192,lip-.084,(west?2.91:2.31)-lower-.192,lip-.084-H,west?2.34:1.43)
  if(!west)flow(a,.88,3.69,.432,3.69-lip,1.27)
 }
 for(const [mat,parts] of batch){
  const mesh=new T.Mesh(mergeGeometries(parts),mat)
  mesh.castShadow=mesh.receiveShadow=mat!==flame&&mat!==jet
  root.add(mesh)
 }
 pool(T,root,t,R,H,N,west?2.91:2.31)
 if(!west)pool(T,root,t,1.51,lip+.013,N,1.312,false)
 const drops=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(particles.length*3),3)
 drops.setAttribute('position',pos)
 const spray=new T.Points(drops,new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{clock:t},
  vertexShader:`varying float spark;uniform float clock;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    spark=.11+.75*pow(.5+.5*sin(float(gl_VertexID)*4.73+clock*17.),3.);
    gl_PointSize=clamp((7.+spark*14.)/max(.35,-p.z),1.,14.);
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`varying float spark;
   void main(){
    float a=1.-smoothstep(.04,.49,length(gl_PointCoord-.5));
    gl_FragColor=vec4(vec3(.91,1.29,1.43),a*spark);
   }`
 }))
 spray.frustumCulled=false;root.add(spray)
 updates.push((clock,dt,camera)=>{
  t.value=clock
  const near=root.position.distanceTo(camera.position)
  root.visible=near<320;spray.visible=near<54
  if(!spray.visible)return
  particles.forEach(([j,seed,size,dir,splash],i)=>{
   const {a,r,y,dr,dy,vy,seconds}=falls[j]
   const duration=splash?.34*size:seconds
   const q=(clock/duration+seed)%1
   const u=splash?1:q
   const drift=splash?q*size*.34:q*q*.104*size
   const rad=r+dr*u
   const h=y+vy*u-(dy+vy)*u*u+(splash?4.905*duration*duration*q*(1-q):drift*sin(dir))
   pos.setXYZ(i,rad*sin(a)+drift*cos(dir),h,rad*cos(a)+drift*sin(dir))
  })
  pos.needsUpdate=true
 })
}

// Distort the reflected court in the moving normals of the impact rings.
function pool(T,root,t,r,y,n,landing,mirror=true){
 const shader={
  uniforms:{tDiffuse:{value:null},color:{value:null},textureMatrix:{value:new T.Matrix4()},enabled:{value:0},clock:t},
  vertexShader:`uniform mat4 textureMatrix; varying vec4 proj; varying vec2 tile; varying vec3 world;
  void main(){
   tile=vec2(position.x,-position.y);
   proj=textureMatrix*vec4(position,1.);
   world=(modelMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`,
  fragmentShader:`uniform sampler2D tDiffuse; uniform float enabled,clock;
  varying vec4 proj; varying vec2 tile; varying vec3 world;
  void main(){
   const float sector=${(2*Math.PI/n).toFixed(6)};
   float a=floor(atan(tile.x,tile.y)/sector+.5)*sector;
   vec2 d=tile-${landing.toFixed(4)}*vec2(sin(a),cos(a));
   float dist=length(d);
   vec2 w=sin(tile*12.+cos(tile.yx*7.+clock*1.89)+clock*1.56);
   float phase=dist*42.-clock*12.+.61*w.x;
   vec2 slope=d/max(.001,dist)*cos(phase)*.143*exp(-dist*2.25)+w*.033;
   slope+=.025*cos(tile.yx*23.+w*1.3-clock*2.1);
   vec3 normal=normalize(vec3(slope.x,1.,slope.y));
   vec3 eye=normalize(cameraPosition-world);
   vec3 ray=reflect(-eye,normal);
   float f=pow(clamp(1.-dot(eye,normal),0.,1.),3.);
   vec3 reflected=vec3(.19,.33,.46)*(.47+.53*ray.y);
   if(enabled>.0)reflected=texture2D(tDiffuse,clamp(proj.xy/max(.001,proj.w)+slope*.091,.002,.998)).rgb;
   float caustic=pow(1.-abs(sin(w.x+w.y+cos(phase)*.07)),6.);
   vec3 c=vec3(.014,.089,.104)*(.64+.63*caustic);
   c*=.37+.63*smoothstep(.0,.28,${r.toFixed(3)}-length(tile));
   c=mix(c,reflected,.31+.58*f);
   c+=vec3(.51,.83,.92)*exp(-dist*10.)*(.97+.67*sin(phase));
   vec3 lamp=normalize(vec3(-tile.x,4.,-tile.y));
   c+=vec3(2.,1.61,.89)*pow(max(dot(ray,lamp),0.),113.);
   c+=vec3(.88,1.17,1.41)*pow(max(dot(ray,normalize(vec3(.7,.42,-.5))),0.),137.);
   gl_FragColor=vec4(c,1.);
  }`
 }
 const shape=new T.CircleGeometry(r+.013,96)
 const water=mirror?new Reflector(shape,{textureWidth:512,textureHeight:512,multisample:0,clipBias:.0001,shader}):new T.Mesh(shape,new T.ShaderMaterial(shader))
 water.rotation.x=-Math.PI*.5;water.position.y=y;root.add(water)
 water.material.uniforms.clock=t
 if(!mirror)return
 const render=water.onBeforeRender, lastView=new T.Matrix4()
 let lastTime=-1
 water.onBeforeRender=function(renderer,scene,camera,...args){
  const enabled=water.material.uniforms.enabled
  enabled.value=0
  if(camera.position.y<=y+root.position.y||camera.position.distanceTo(root.position)>19)return
  if(!lastView.equals(camera.matrixWorld)||Math.abs(t.value-lastTime)>.09){
   const hidden=[]
   scene.traverse(o=>{if(o.isReflector&&o!==this&&o.visible){hidden.push(o);o.visible=false}})
   try{render.call(this,renderer,scene,camera,...args)}
   finally{for(const o of hidden)o.visible=true}
   lastView.copy(camera.matrixWorld);lastTime=t.value
  }
  enabled.value=1
 }
}
