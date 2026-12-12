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
    float axisD=length(fountainP-vec3(0.,${west?'5.15':'4.22'},0.));
    totalEmissiveRadiance+=vec3(.49,.335,.187)*diffuseColor.rgb/(.42+axisD*axisD);
    totalEmissiveRadiance+=vec3(.03,.038,.05)*diffuseColor.rgb*(.6+mineral);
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
 // Rings are sampled at equal flight times rather than equal arc length.
 // With constant discharge, the stream's area varies inversely with speed.
 const skyLight=scene.children.find(l=>l.isHemisphereLight)
 const light={value:new T.Color(.34,.49,.66)}
 const jet=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{clock:t,skylight:light},
  vertexShader:`attribute vec4 travel; attribute vec3 sideways;
    varying vec3 world,n; varying vec4 wave;
    uniform float clock;
    void main(){
     float u=travel.x, phase=travel.y-clock, a=uv.y*6.2831853;
     float s=sin(phase*47.+sin(phase*22.)),c=cos(phase*79.+s);
     float tear=smoothstep(.17,.97,u);
     float neck=.46*s+.27*c+.27*sin(phase*137.+.7*s);
     float r=travel.z*(1.+(.06+tear*.64)*neck+.079*sin(3.*a+phase*31.));
     vec3 jitter=sideways*(.013*s+.018*cos(phase*26.))
                +vec3(.007*c,.013*sin(phase*37.),.006*s);
     vec3 pt=position+normal*r+jitter*tear;
     wave=vec4(phase,a,u,neck);
     n=normal;
     world=(modelMatrix*vec4(pt,1.)).xyz;
     gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
  fragmentShader:`varying vec3 world,n; varying vec4 wave;
   uniform vec3 skylight;
   void main(){
    float t=wave.x, a=wave.y, u=wave.z;
    float grain=sin(3.*a+t*97.+1.64*cos(t*68.));
    float gloss=cos(t*154.+grain*2.+2.*a);
    float rib=cos(a*5.+t*22.+.7*grain);
    vec3 eye=normalize(cameraPosition-world);
    vec3 facet=normalize(cross(dFdx(world),dFdy(world)));
    vec3 normal=normalize(mix(n,facet,.12+.27*u)+vec3(grain,rib,gloss)*(.075+.135*u));
    float facing=clamp(dot(eye,normal),0.,1.);
    vec3 ray=reflect(-eye,normal);
    float f=.0204+.9796*pow(1.-facing,5.);
    float foam=smoothstep(.51,1.,u)*smoothstep(-.44,.86,grain*.61+gloss*.5-wave.w*.5);
    float sky=smoothstep(.06,.69,ray.y);
    float window=pow(max(.0,1.-abs(ray.y-.32)),8.)*pow(.5+.5*ray.x,3.);
    float glint=pow(max(dot(ray,normalize(vec3(-.77,.31,-.61))),0.),40.);
    float sparkle=smoothstep(.74,1.,.58*gloss+.42*grain);
    vec3 tint=skylight*(.051+.23*sky+.49*foam+.35*f+.85*sparkle);
    tint+=vec3(1.,.89,.7)*window*(.11+.56*f);
    tint+=skylight*glint*(1.+f);
    float lead=sin(12.*atan(ray.x,ray.z)+.16*grain);
    float pane=smoothstep(.45,.97,lead)*smoothstep(-.14,.21,ray.y)*(1.-smoothstep(.52,.91,ray.y));
    tint+=vec3(.8,.79,.73)*pane*(.37+.45*f+.32*gloss);
    float coverage=.34+.33*(1.-facing)+.20*foam+.24*sparkle+.11*gloss;
    coverage*=1.-smoothstep(.66,1.,u)*smoothstep(.12,.74,-wave.w);
    gl_FragColor=vec4(tint,clamp(coverage,0.,.88));
   }`
 })
 const particles=[],falls=[]
 function flow(a,r,y,dr,dy,vy){
  const seconds=Math.sqrt((dy+vy)/4.905)
  const phase=rand()*7, radius=(y>3?.026:.032)*(.95+.19*rand())
  const speed=Math.hypot(dr,vy)
  const g=new T.BufferGeometry(),points=[],normals=[],uv=[],travel=[],across=[],idx=[]
  const slices=64,sides=10
  const side=v(1,0,a+PI*.5)
  for(let i=0;i<=slices;i++){
   const u=i/slices,vertical=vy-2*(dy+vy)*u
   const center=v(r+dr*u,y+vy*u-(dy+vy)*u*u,a)
   const axis=v(-vertical,dr,a).normalize()
   const rad=radius*Math.sqrt(speed/Math.hypot(dr,vertical))
   for(let k=0;k<=sides;k++){
    const b=tau*k/sides
    points.push(...center);across.push(...side)
    normals.push(...side.clone().multiplyScalar(cos(b)).addScaledVector(axis,sin(b)))
    travel.push(u,seconds*u+phase,rad,0);uv.push(u,k/sides)
    const p=i*(sides+1)+k,q=p+sides+1
    if(i<slices&&k<sides)idx.push(p,p+1,q,q,p+1,q+1)
   }
  }
  for(const [name,values,size] of [['position',points,3],['normal',normals,3],['uv',uv,2],['travel',travel,4],['sideways',across,3]])
    g.setAttribute(name,new T.Float32BufferAttribute(values,size))
  g.setIndex(idx);put(jet,g)
  falls.push({a,r,y,dr,dy,vy,seconds,phase})
  for(let j=0;j<111;j++)particles.push([falls.length-1,rand(),.27+rand()**2*.92,rand()*tau,j>=61])
 }
 for(let j=0;j<N;j++){
  const a=j*tau/N
  flow(a,lower+.192,lip-.084,(west?2.91:2.31)-lower-.192,lip-.084-H,(west?2.34:1.43)*(.88+rand()*.23))
  if(!west)flow(a,.88,3.69,.432,3.69-lip,1.27*(.91+rand()*.18))
 }
 for(const [mat,parts] of batch){
  const mesh=new T.Mesh(mergeGeometries(parts),mat)
  mesh.castShadow=mesh.receiveShadow=mat!==flame&&mat!==jet
  root.add(mesh)
 }
 pool(T,root,t,R,H,N,west?2.91:2.31)
 if(!west)pool(T,root,t,1.51,lip+.013,N,1.312,false)
 const drops=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(particles.length*3),3).setUsage(T.DynamicDrawUsage)
 const weight=new T.BufferAttribute(new Float32Array(particles.length),1).setUsage(T.DynamicDrawUsage)
 drops.setAttribute('position',pos);drops.setAttribute('weight',weight)
 const spray=new T.Points(drops,new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{clock:t,skylight:light},
  vertexShader:`attribute float weight; varying float spark,size;uniform float clock;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    size=weight;
    spark=pow(.5+.5*sin(float(gl_VertexID)*4.73+clock*18.),5.);
    gl_PointSize=clamp(projectionMatrix[1][1]*(4.+size*8.)/max(.35,-p.z),1.,11.);
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`varying float spark,size;uniform vec3 skylight;
   void main(){
    vec2 xy=(gl_PointCoord-.5)*vec2(1.33,1.);
    float a=1.-smoothstep(.08,.5,length(xy));
    gl_FragColor=vec4(skylight*(.45+spark*1.29),a*size*(.74+.23*spark));
   }`
 }))
 spray.renderOrder=2;spray.frustumCulled=false;root.add(spray)
 updates.push((clock,dt,camera)=>{
  t.value=clock
  if(skyLight)light.value.copy(skyLight.color).multiplyScalar(skyLight.intensity)
  const near=root.position.distanceTo(camera.position)
  root.visible=near<320;spray.visible=near<54
  if(!spray.visible)return
  particles.forEach(([j,seed,size,dir,splash],i)=>{
   const {a,r,y,dr,dy,vy,seconds,phase}=falls[j]
   const duration=splash?.11+.21*size:seconds
   const q=((clock-phase)/duration+seed+60)%1
   const u=splash?1:q
   const drift=splash?.034+q*size*.27:q*q*(.032+.086*size)
   const rad=r+dr*u
   const h=y+vy*u-(dy+vy)*u*u+(splash?4.905*duration*duration*q*(1-q):drift*sin(dir))
   pos.setXYZ(i,rad*sin(a)+drift*cos(dir),h,rad*cos(a)+drift*sin(dir))
   weight.setX(i,size*(splash?Math.min(1,5*(1-q)):Math.min(1,2.35*q*q)))
  })
  pos.needsUpdate=weight.needsUpdate=true
 })
}

function pool(T,root,t,r,y,n,landing,mirror=true){
 // Shared microstructure for entrained air, the bed of the basin and the
 // capillary waves. Mip levels suppress crawling highlights at grazing angles.
 const noise=new Uint8Array(128*128*4)
 let seed=1723+n
 for(let i=0;i<noise.length;i++)noise[i]=(seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>24
 const field=new T.DataTexture(noise,128,128)
 field.wrapS=field.wrapT=T.RepeatWrapping
 field.magFilter=T.LinearFilter;field.minFilter=T.LinearMipmapLinearFilter
 field.generateMipmaps=true;field.needsUpdate=true
 const rings=`
   uniform float clock;
   varying vec2 tile;
   varying vec3 world;
   const float sector=${(2*Math.PI/n).toFixed(8)};
   const float impact=${landing.toFixed(5)};
   const float radius=${r.toFixed(5)};
   const float column=${mirror?'1.07':'.46'};
   vec2 radial(float a){return vec2(sin(a),cos(a));}
   float angleAt(vec2 p){return floor(atan(p.x,p.y)/sector+.5)*sector;}
   // The first two components give metres of height per metre of surface,
   // the third is the displaced height. Each stream drives a slightly
   // different pair of damped waves at sqrt(g*k) angular frequencies.
   vec3 packet(vec2 p,float a,vec2 resolved){
     vec2 d=p-impact*radial(a);
     float l=length(d);
     float seed=dot(radial(a),vec2(13.74,25.2));
     vec2 k=vec2(27.8,52.7);
     vec2 phase=k*l-vec2(16.514,22.737)*clock+seed
                +.64*sin(vec2(2.3,1.96)*clock+vec2(a,seed));
     float rate=.75+.25*cos(clock*4.2+seed-3.*l);
     vec2 amp=vec2(.0045,.00167)*exp(-vec2(1.97,3.28)*l)*resolved*rate;
     float mask=smoothstep(.018,.119,l);
     float slope=dot(amp,k*cos(phase))*mask;
     return vec3(d*(slope/max(.001,l)),dot(amp,sin(phase))*mask);
   }
 `
 const shader={
  uniforms:{tDiffuse:{value:null},color:{value:null},textureMatrix:{value:new T.Matrix4()},enabled:{value:0},clock:t,grain:{value:null}},
  vertexShader:rings+`
  void main(){
   tile=vec2(position.x,-position.y);
   float a=angleAt(tile);
   vec2 d=tile-radial(a)*impact;
   float l=length(d);
   float depth=packet(tile,a,vec2(1.,.42)).z;
   // The jet pushes down a small cavity, lifting a broken lip around it.
   float crown=l-.098+.009*sin(clock*11.+dot(d,vec2(41.,58.)));
   depth+=.017*exp(-680.*crown*crown)-.017*exp(-390.*l*l);
   depth*=smoothstep(.0,.047,radius-length(tile));
   world=(modelMatrix*vec4(position.xy,depth,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`,
  fragmentShader:rings+`
  uniform sampler2D tDiffuse,grain;
  uniform mat4 textureMatrix;
  uniform float enabled;
  vec4 detail(vec2 p){return texture2D(grain,(p+.5)/128.)-.5;}
  void main(){
   float a=angleAt(tile);
   vec2 d=tile-impact*radial(a);
   float dist=length(d);
   float rim=radius-length(tile),shore=min(rim,length(tile)-column);
   float footprint=max(length(dFdx(tile)),length(dFdy(tile)));
   vec2 resolved=1.-smoothstep(vec2(.036,.019),vec2(.12,.066),vec2(footprint));
   vec2 slope=packet(tile,a,resolved).xy;
   slope+=packet(tile,a+sector,resolved).xy+packet(tile,a-sector,resolved).xy;
   vec2 advance=d/max(.065,dist);
   float boil=1.-smoothstep(.055,.28,dist);
   vec4 swell=detail(tile*5.5+clock*vec2(.39,-.81));
   vec4 curl=detail(tile*15.8+swell.rg*.79-clock*vec2(1.72,.56));
   vec4 bubbles=detail(tile*57.+curl.gb*1.7+vec2(3.1,4.2)*clock);
   vec4 fizz=detail(tile*139.+swell.gb*3.2-advance*1.28-clock*vec2(4.2,7.3));
   slope+=swell.rg*.059+curl.ba*.046+bubbles.rg*.026;
   slope+=boil*(curl.rg*.27+bubbles.ba*.32+fizz.rg*.19);
   slope+=advance*boil*.22*sin(36.*dist-1.8+curl.r);
   slope*=smoothstep(.0,.068,shore);
   vec3 normal=normalize(vec3(-slope.x,1.,-slope.y));
   vec3 eye=normalize(cameraPosition-world);
   vec3 ray=reflect(-eye,normal);
   float f=.0204+.9796*pow(clamp(1.-dot(eye,normal),0.,1.),5.);
   vec3 reflected=vec3(.027,.039,.051)*(.48+.52*ray.y);
   if(enabled>0.){
     // Project the perturbed reflection ray through the same camera matrix
     // as the court. Lower rays hit close masonry and distort less.
     float run=mix(.77,4.83,smoothstep(.02,.63,ray.y));
     vec4 hit=textureMatrix*vec4(tile.x+ray.x*run,-tile.y-ray.z*run,ray.y*run,1.);
     vec2 uv=hit.xy/max(.001,hit.w);
     vec2 edge=min(uv,1.-uv);
     float visible=smoothstep(.0,.025,min(edge.x,edge.y));
     vec2 feather=vec2(.00048,.0013)*(1.+boil*2.);
     vec3 col=texture2D(tDiffuse,uv).rgb*.56;
     col+=.22*(texture2D(tDiffuse,uv-feather).rgb+texture2D(tDiffuse,uv+feather).rgb);
     reflected=mix(reflected,col*vec3(.87,.92,.96),enabled*visible);
   }
   // Refract into a dark stone bed. Truncate the path at the cistern
   // wall and use the path length for wavelength-dependent absorption.
   vec3 inside=refract(-eye,normal,1./1.333);
   float path=min(${mirror?'.42':'.135'}/max(.63,-inside.y),max(0.,shore)*1.73+.038);
   vec2 bed=tile+path*inside.xz;
   vec4 rock=detail(bed*9.1);
   float patina=.83+.44*rock.r+.35*detail(bed*34.2).b;
   float penumbra=smoothstep(.0,.33,shore);
   vec3 floorLight=vec3(.042,.050,.052)*patina*(.20+.80*penumbra);
   float lampAngle=(floor(atan(tile.x,tile.y)/sector)+.5)*sector;
   float nearLamp=length(tile-(radius+.228)*radial(lampAngle));
   floorLight+=vec3(.113,.066,.027)*exp(-3.9*nearLamp)*patina;
   vec3 transmission=exp(-path*vec3(2.89,1.57,1.24));
   vec3 bedLight=mix(vec3(.006,.022,.024),floorLight,transmission);
   vec3 c=mix(bedLight,reflected,f);
   // Thin, discontinuous rafts of bubbles only at the turbulent impact.
   float fleck=.16*swell.b+.14*curl.r+.08*bubbles.b;
   float froth=(1.-smoothstep(.056,.212,dist+fleck))*smoothstep(.014,.094,dist+.036*curl.a);
   float air=smoothstep(.14,.84,froth+.75*bubbles.a+.76*fizz.g)*boil;
   vec3 foam=vec3(.158,.194,.211)*(.77+.58*fizz.a+.37*bubbles.b);
   c=mix(c,foam,min(.84,air*.8+.12*boil));
   gl_FragColor=vec4(max(c,vec3(.0004)),1.);
  }`
 }
 // Concentrate vertices around the splash ring. Leave only a few spans
 // across the quiet water underneath the bowls.
 const shape=new T.RingGeometry(mirror?1.016:.32,r+.013,n*24,28)
 const p=shape.attributes.position
 for(let j=0;j<=28;j++){
   const dr=(j-14)/14,limit=dr<0?landing-(mirror?1.016:.32):r+.013-landing
   const rad=landing+.14*dr+(limit-.14)*dr**3
   for(let i=0;i<=n*24;i++){
     const index=j*(n*24+1)+i,theta=i*Math.PI*2/(n*24)
     p.setXY(index,rad*Math.cos(theta),rad*Math.sin(theta))
   }
 }
 const resolution=mirror?640:288
 const water=new Reflector(shape,{textureWidth:resolution,textureHeight:resolution,multisample:0,clipBias:.0001,shader})
 water.rotation.x=-Math.PI*.5;water.position.y=y;root.add(water)
 water.material.uniforms.clock=t
 water.material.uniforms.grain.value=field
 const render=water.onBeforeRender, lastView=new T.Matrix4()
 let lastTime=-1
 water.onBeforeRender=function(renderer,scene,camera,...args){
  const enabled=water.material.uniforms.enabled
  enabled.value=0
  const dist=camera.position.distanceTo(root.position),range=mirror?19:9
  if(camera.position.y<=y+root.position.y||dist>range)return
  if(!lastView.equals(camera.matrixWorld)||Math.abs(t.value-lastTime)>.039){
   const hidden=[]
   scene.traverse(o=>{if(o.isReflector&&o!==this&&o.visible){hidden.push(o);o.visible=false}})
   try{render.call(this,renderer,scene,camera,...args)}
   finally{for(const o of hidden)o.visible=true}
   lastView.copy(camera.matrixWorld);lastTime=t.value
  }
  enabled.value=1-T.MathUtils.smoothstep(dist,range*.81,range)
 }
}
