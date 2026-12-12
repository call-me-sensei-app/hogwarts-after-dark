// Linear HDR render, contact shading, a five-level optical glow, and final film curve.
// Each target stays on the GPU. The scene, canvas and export all use the same output.
export function build(ctx){
 const {THREE:T,camera,renderer,scene}=ctx
 const view=new T.OrthographicCamera(-1,1,1,-1,0,1), screen=new T.Scene()
 const plane=new T.Mesh(new T.PlaneGeometry(2,2));plane.frustumCulled=false;screen.add(plane)
 const vtx='varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}'
 const makeTarget=(d=false)=>new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,depthBuffer:d,depthTexture:d?new T.DepthTexture(2,2,T.UnsignedIntType):null,samples:d?4:0})
 const image=makeTarget(true),blur=Array.from({length:5},()=>makeTarget())
 const shader=(uniforms,fragmentShader)=>new T.ShaderMaterial({uniforms,vertexShader:vtx,fragmentShader:'varying vec2 at;\n'+fragmentShader,depthWrite:false,depthTest:false})
 const bloom=shader({base:{value:null},stepSize:{value:new T.Vector2()},first:{value:false}},`
 uniform sampler2D base;
 uniform vec2 stepSize;
 uniform bool first;
 vec3 light(vec2 offset){
  vec3 c=texture2D(base,at+stepSize*offset).rgb;
  if(first){
   float peak=max(max(c.r,c.g),c.b);
   return min(vec3(6.),c)*smoothstep(.6,1.68,peak);
  }
  return c;
 }
 void main(){
  vec3 x=light(vec2(0.))*.25;
  x+=(light(vec2(-1.,-1.))+light(vec2(-1.,1.))+light(vec2(1.,-1.))+light(vec2(1.,1.)))*.125;
  x+=(light(vec2(-2.,0.))+light(vec2(2.,0.))+light(vec2(0.,-2.))+light(vec2(0.,2.)))*.0625;
  gl_FragColor=vec4(x,1.);
 }`)
 const uniforms={
  base:{value:image.texture},zmap:{value:image.depthTexture},
  pixels:{value:new T.Vector2()},proj:{value:new T.Vector2()},beam:{value:new T.Vector3()},
  clip:{value:new T.Vector2(camera.near,camera.far)},phase:{value:0},sunset:{value:1},moon:{value:0},
  outside:{value:0},lens:{value:0},shutter:{value:1},windClock:{value:0}
 }
 blur.forEach((a,i)=>uniforms['b'+i]={value:a.texture})
 // Integrate shaft radiance along the camera ray using the same shadow
 // comparison texture that lights the masonry. Half-resolution scattering
 // is depth-weighted on composition to preserve the edges of the spires.
 const vapor=makeTarget()
 const lightField=shader({
  zmap:{value:image.depthTexture},shafts:{value:null},toWorld:{value:camera.matrixWorld},toLight:{value:ctx.sun.shadow.matrix},
  proj:uniforms.proj,clip:uniforms.clip,phase:uniforms.phase,sunset:uniforms.sunset,moon:uniforms.moon,
  outside:uniforms.outside,windClock:uniforms.windClock,
  assembly:ctx.hallAssembly??{value:0},toward:ctx.atmosphere.source,grain:ctx.atmosphere.field,passage:{value:0}
 },`
 uniform sampler2D zmap,grain;
 uniform highp sampler2DShadow shafts;
 uniform mat4 toWorld,toLight;
 uniform vec2 proj,clip;
 uniform vec3 toward;
 uniform float assembly,passage,outside,windClock;
 uniform float phase,sunset,moon;
 ${ctx.galleryShadow}
 void main(){
  float z=texture2D(zmap,at).r;
  float depth=clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
  vec3 eye=toWorld[3].xyz;
  vec3 D=mat3(toWorld)*vec3((2.*at-1.)/proj,-1.);
  float range=min(depth*length(D),480.);
  vec3 dir=normalize(D);
  vec3 A=(toLight*vec4(eye,1.)).xyz;
  vec3 B=mat3(toLight)*dir;
  float delta=range/48.;
  float t=delta*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float forwardScatter=pow(max(0.,dot(dir,toward)),6.);
  vec3 hue=mix(vec3(.38,.61,.79),vec3(1.,.57,.235),sunset);
  float power=(.12+.88*forwardScatter)*mix(.00092,.00086,sunset);
  float light=0.;
  float banks=0.;
  vec2 wind=vec2(.0027,-.0013)*windClock;
  for(int j=0;j<48;j++){
   vec3 p=A+B*t;
   vec3 unit=abs(p-.5);
   float limit=max(unit.x,max(unit.y,unit.z));
   if(limit<.5){
    float vis=texture(shafts,p);
    vec3 x=eye+t*dir;
    float plume=textureLod(grain,x.xz*.000084+vec2(x.y*.000092,0.),0.).r;
    float height=1.-smoothstep(16.,115.,x.y);
    light+=vis*height*(.14+.86*plume)*(1.-smoothstep(.42,.50,limit));
    if(outside>.5 && moon>.5){
      // The two moving banks cross the crags at different altitudes. Sample
      // along each ray up to the first opaque wall, retaining mountain depth.
      vec2 uv=(x.xz+vec2(.32,-.66)*x.y)*.000044+wind;
      vec2 coarse=textureLod(grain,uv,0.).rg;
      float tuft=textureLod(grain,uv*2.67+vec2(.002*x.y,0.)-wind*1.18,0.).b;
      float veil=smoothstep(.35,.81,.65*coarse.x+.35*tuft);
      float low=exp(-.036*abs(x.y-10.-18.*coarse.y));
      float high=exp(-.051*abs(x.y-66.-23.*coarse.x));
      banks+=smoothstep(9.,44.,t)*veil*(low+.42*high)*(.24+.76*vis);
    }
   }
   t+=delta;
  }
  vec3 scatter=hue*light*delta*power*(1.-moon*.13);
  scatter+=vec3(.29,.375,.49)*banks*delta*(.00039+.00049*forwardScatter);
  if(passage>.5){
   // Trace the two rose windows back through the suspended dust. Their
   // mullions divide each shaft and the oblique rays break up the symmetry.
   vec3 shaftsRGB=vec3(0.);
   float reach=min(42.,range);
   float stride=reach/48.;
   float jolt=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   for(int j=0;j<48;j++){
    vec3 q=eye+dir*stride*(float(j)+jolt);
    float flight=18.-abs(q.z);
    vec2 source=q.xy+vec2(.192,.384)*flight;
    float edge=(1.-smoothstep(1.96,2.33,abs(source.x)))*smoothstep(.75,1.2,source.y)*
      (1.-smoothstep(6.5,7.75,source.y+.44*abs(source.x)));
    float lead=.17+.83*smoothstep(.09,.46,abs(cos(source.x*2.23)));
    float rose=1.-smoothstep(1.13,1.54,distance(source,vec2(0.,5.18)));
    float glass=texture2D(grain,source*.0051+vec2(.0173,-.0004*phase)).b;
    float dust=texture2D(grain,q.xz*.0023+vec2(.00017*phase,.00091*q.y)).r;
    float gain=edge*mix(lead,1.24,rose)*(.33+.67*glass)*(.48+.71*dust)*(q.z>0.?.39:1.17);
    shaftsRGB+=vec3(.31,.53,.72)*gain*exp(-flight*.124);
   }
   scatter=.021*stride*shaftsRGB*(passage==2.?.31:1.);
  }
  if(abs(eye.x+27.5)<3.2 && abs(eye.z-11.5)<22. && eye.y>40. && eye.y<48.5){
    // The light between the piers comes from the very same glass openings
    // that project the lead pattern onto the floor, including the occlusions.
    vec3 localEye=eye+vec3(27.5,-40.08,0.);
    float stride=min(42.,range)/42.;
    float offset=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    float dust=0.;
    for(int j=0;j<42;j++){
      vec3 q=localEye+dir*stride*(float(j)+offset);
      if(abs(q.x)>2.735||q.y>7.06||q.z>33.||q.z< -10.)break;
      float lint=textureLod(grain,q.xz*.00181+vec2(.00023*windClock,.0011*q.y),0.).r;
      dust+=fromGallery(q)*(.41+lint)*exp(-.24*(q.x+2.73));
    }
    scatter=vec3(.29,.58,.74)*.0195*dust*stride;
  }
  ${ctx.hallLight ?? ''}
  gl_FragColor=vec4(scatter,depth);
 }`)
 uniforms.mist={value:vapor.texture}
 uniforms.focus={value:0}
 uniforms.exposureTime={value:0}
 uniforms.previousView={value:new T.Matrix4()}
 const lastView=new T.Matrix4(),lastPos=new T.Vector3()
 let lastTime=0,ride=false,prevCut=-2
 const grade=shader(uniforms,`
 uniform sampler2D base,zmap,b0,b1,b2,b3,b4,mist;
 uniform float focus,exposureTime,outside,lens,shutter;
 uniform mat4 previousView;
 uniform vec2 pixels,proj,clip;
 uniform vec3 beam;
 uniform float phase,sunset,moon;
 float hash(vec2 xy){return fract(52.982*fract(dot(xy,vec2(.06711056,.00583715))));}
 float linearDepth(vec2 p){
  float z=texture2D(zmap,p).x;
  return clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
 }
 vec3 positionAt(vec2 p){
  float d=linearDepth(p);
  return vec3((2.*p-1.)*d/proj,-d);
 }
 float ambient(vec3 P,float rnd){
  vec3 dx=dFdx(P),dy=dFdy(P);
  if(P.z < -550.) return 1.;
  vec3 normal=normalize(cross(dx,dy));
  float dist=-P.z;
  float rad=clamp(dist*.024,.5,6.5);
  vec2 r=clamp(rad*proj/(2.*dist),pixels*3.,pixels*56.);
  float ang=6.283*rnd;
  vec2 dir=vec2(cos(ang),sin(ang));
  float ao=0.;
  for(int i=0;i<14;i++){
   float t=(float(i)+.6)/14.;
   vec3 offset=positionAt(at+dir*r*(t*t*.91+.09))-P;
   float d=length(offset);
   ao+=max(0.,dot(offset,normal)/max(.00001,d)-.108)*(1.-smoothstep(.05,1.,d/rad));
   dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  return max(.34,1.-ao*.132);
 }
 void main(){
  float rnd=hash(gl_FragCoord.xy);
  vec3 P=positionAt(at);
  float ao=ambient(P,rnd);
  vec3 raw=texture2D(base,at).rgb;
  // Reproject stationary scenery through the preceding camera. A finite
  // exposure lets nearby arches streak by while the gloves stay in focus.
  if(exposureTime>0. && -P.z>1.32){
   vec4 old=previousView*vec4(P,1.);
   vec2 v=(.5+.5*old.xy/max(.1,old.w)-at)*exposureTime;
   v*=.55+.45*smoothstep(.05,.5,length(at-.5));
   v*=min(1.,.041/max(.000001,length(v)));
   if(length(v)>pixels.y*.42){
    float w=1.;
    for(int j=0;j<9;j++){
      vec2 point=at+v*((float(j)+rnd)/9.-.42);
      float dist=linearDepth(point);
      float k=smoothstep(.26,.91,dist/(-P.z))*step(1.35,dist);
      raw+=texture2D(base,point).rgb*k;
      w+=k;
    }
    raw/=w;
   }
  }
  // Finite lens aperture with a separate focal plane for every shot.
  if(focus>0.){
   float coc=clamp(abs(1./-P.z-1./focus)*lens,0.,.0078/pixels.y);
   if(coc>.55){
    vec2 dir=vec2(sin(6.283*rnd),cos(6.283*rnd));
    vec3 spoke=raw;float total=1.;
    for(int j=0;j<16;j++){
     vec2 uv=at+dir*pixels*vec2(1.,1.26)*coc*sqrt((float(j)+.5)/16.);
     float depth=linearDepth(uv);
     float weight=smoothstep(.14,.70,depth/-P.z);
     vec3 sampleColor=texture2D(base,uv).rgb;
     float bright=max(sampleColor.r,max(sampleColor.g,sampleColor.b));
     weight*=1.+.94*smoothstep(.54,2.,bright);
     spoke+=weight*sampleColor;total+=weight;
     dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
    }
    raw=mix(raw,spoke/total,smoothstep(.55,1.45,coc));
   }
  }
  vec3 c=raw*mix(ao,1.,smoothstep(.25,1.32,max(raw.r,max(raw.g,raw.b))));
  vec3 glow=texture2D(b0,at).rgb*.11+texture2D(b1,at).rgb*.16+texture2D(b2,at).rgb*.21+texture2D(b3,at).rgb*.27+texture2D(b4,at).rgb*.32;
  // Halation spreads from a hot practical onto neighbouring dark surfaces.
  vec3 warmGlow=max(vec3(0.),glow-glow.b*.83);
  c+=glow*(.149+moon*.079)+warmGlow*vec3(.062,.029,.009);
  vec4 aerial=texture2D(mist,at);
  c+=aerial.rgb*clamp((-P.z+4.)/(aerial.w+4.),.15,1.);
  vec3 streaks=vec3(0.);
  for(int i=-8;i<=8;i++){
   float stepX=float(i)/8.;
   vec3 src=texture2D(b1,at+vec2(stepX*.075,0.)).rgb;
   streaks+=max(vec3(.0),src-.88)*(1.-abs(stepX));
  }
  c+=streaks*vec3(.0075,.0047,.002);

  if(beam.z>0.){
   vec2 diff=beam.xy-at;
   float u=length(diff/proj);
   float streak=0.;
   if(u<.53){
    float decay=1.;
    for(int i=0;i<21;i++){
     vec2 sampleUV=at+diff*((float(i)+rnd)*.038);
     streak+=step(.999985,texture2D(zmap,sampleUV).r)*decay;
     decay*=.95;
    }
   }
   c+=vec3(1.,.48,.145)*sunset*.0067*streak*(1.-smoothstep(.07,.53,u));
   c+=vec3(1.,.43,.185)*sunset*exp(-u*13.)*.16*smoothstep(28.,135.,-P.z);
  }
  vec3 luma=vec3(.2126,.7152,.0722);
  float lum=dot(c,luma);
  float warmth=smoothstep(1.0,2.4,c.r/max(c.b,.0001));
  float flame=smoothstep(.048,.81,lum);
  float cold=moon*(1.-warmth*flame);
  // Bypass some of the colour in the silver image while keeping amber
  // sources distinct. The blue channel rolls towards grey in skylight.
  c=mix(vec3(lum),c,.89-.24*cold-.22*warmth*(1.-flame));
  vec3 shadows=mix(vec3(.78,.99,1.12),vec3(.59,.92,1.10),moon);
  c*=mix(shadows,vec3(.98,1.,1.01),smoothstep(.003,.21,lum));
  c*=mix(vec3(1.),vec3(.83,.98,1.04),warmth*(1.-flame));
  c*=1.-moon*mix(.245,.075,outside);
  c+=vec3(.00042,.00115,.00166)*moon;
  vec2 edge=at-.5;
  c*=1.078-1.10*dot(edge,edge);
  gl_FragColor=vec4(max(vec3(.0007),c),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  vec3 printRGB=gl_FragColor.rgb;
  float d=dot(printRGB,luma);
  // Soft toe and shoulder. Neutral silver above the darker blue-green mids.
  printRGB=mix(printRGB,vec3(d),.10*moon+.12*smoothstep(.6,1.,d));
  printRGB+=moon*mix(vec3(-.023,.009,.006),vec3(-.006,-.011,.013),outside)*smoothstep(.06,.28,d)*(1.-smoothstep(.48,.89,d));
  printRGB=printRGB*1.04-.033*smoothstep(.0,.15,d)+vec3(.009,.013,.015);
  float seed=floor(phase*24.);
  float grain=hash(gl_FragCoord.xy+vec2(seed*1.31,seed*.778))+hash(gl_FragCoord.yx-vec2(seed*.718,seed*1.38))-1.;
  printRGB+=grain*(.012+.019*sqrt(max(.0,d*(1.-d))));
  gl_FragColor.rgb=clamp(printRGB,0.,1.)*shutter;
 }`)
 ctx.resize=(width,height)=>{
  image.setSize(width,height);vapor.setSize(Math.ceil(width*.5),Math.ceil(height*.5))
  uniforms.pixels.value.set(1/width,1/height)
  blur.forEach((v,i)=>v.setSize(Math.ceil(width/(2<<i)),Math.ceil(height/(2<<i))))
 }
 ctx.resize(innerWidth,innerHeight)
 const projected=new T.Vector3()
 ctx.render=t=>{
  renderer.setRenderTarget(image);renderer.render(scene,camera)
  const dt=t-lastTime,meters=camera.position.distanceTo(lastPos)
  const moving=ride&&ctx.riding&&dt>0&&dt<.1&&meters<9
  const continuous=ctx.shot>=0&&prevCut===ctx.shot&&dt>0&&dt<.095&&meters<5
  prevCut=ctx.shot
  ctx.airspeed=moving?meters/dt:0
  uniforms.exposureTime.value=moving?(.013+.006*T.MathUtils.smoothstep(ctx.airspeed,16,41))/dt:continuous?Math.min(2.25,.0178/dt):0
  uniforms.previousView.value.multiplyMatrices(lastView,camera.matrixWorld)
  lastView.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  lastPos.copy(camera.position);lastTime=t;ride=ctx.riding
  ctx.tris=renderer.info.render.triangles
  let src=image
  plane.material=bloom
  for(let i=0;i<blur.length;i++){
   bloom.uniforms.base.value=src.texture;bloom.uniforms.first.value=i===0
   bloom.uniforms.stepSize.value.set(1/src.width,1/src.height)
   renderer.setRenderTarget(blur[i]);renderer.render(screen,view);src=blur[i]
  }
  const mat=camera.projectionMatrix.elements
  uniforms.clip.value.set(camera.near,camera.far)
  uniforms.proj.value.set(mat[0],mat[5])
  uniforms.phase.value=t%31
  uniforms.windClock.value=t
  const p=camera.position
  const inside=p.x>-67&&p.x<34&&p.z>-11&&p.z<42&&p.y>=40&&p.y<74
  uniforms.outside.value=+(!ctx.room&&!inside)
  uniforms.shutter.value=ctx.shutter??1
  uniforms.lens.value=(ctx.aperture??.013)*image.height*Math.pow(mat[5]/1.8,1.25)
  if(ctx.atmosphere){
   const sky=ctx.atmosphere
   projected.copy(sky.source.value).multiplyScalar(2000).add(camera.position).project(camera)
   const x=.5+.5*projected.x,y=.5+.5*projected.y
   uniforms.beam.value.set(x,y,+(x>-.05&&x<1.05&&y>-.05&&y<1.05&&projected.z<1))
   uniforms.sunset.value=1-sky.night.value-sky.day.value
   uniforms.moon.value=sky.night.value
  }
  uniforms.focus.value=ctx.focus??0
  const shadow=(ctx.room?ctx.interiorSun:ctx.sun).shadow
  lightField.uniforms.shafts.value=shadow.map.depthTexture
  lightField.uniforms.toLight.value=shadow.matrix
  lightField.uniforms.passage.value=ctx.room?.file==='arcade'?ctx.room.variant+1:0
  renderer.setRenderTarget(vapor);plane.material=lightField;renderer.render(screen,view)
  renderer.setRenderTarget(null);plane.material=grade;renderer.render(screen,view)
 }
}
