// A slowly advected sky dome made from ray-marched, light-sampled 3D cloud
// densities. Integrate once per lighting cue, then sample as the camera moves.
export function cloudDome(T,renderer,uni){
 const size=128,data=new Uint8Array(size**3)
 let seed=296161
 for(let i=0;i<data.length;i++)data[i]=(seed=Math.imul(seed,1664525)+1013904223>>>0)>>>24
 const noise=new T.Data3DTexture(data,size,size,size)
 noise.format=T.RedFormat;noise.type=T.UnsignedByteType;noise.minFilter=noise.magFilter=T.LinearFilter
 noise.wrapS=noise.wrapT=noise.wrapR=T.RepeatWrapping;noise.needsUpdate=true
 const sky=new T.WebGLRenderTarget(3072,768,{type:T.HalfFloatType,depthBuffer:false})
 sky.texture.wrapS=T.RepeatWrapping
 const world=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const material=new T.ShaderMaterial({uniforms:{...uni,volume:{value:noise}},depthTest:false,
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`
 varying vec2 v;
 uniform highp sampler3D volume;
 uniform vec3 source;
 uniform float day,night;
 float fog(vec3 p){
   return texture(volume,p/128.).r;
 }
 float density(vec3 p,float detail) {
   float h=clamp(p.y-1.,0.,1.);
   float band=smoothstep(.0,.20,h)*(1.-smoothstep(.45,.99,h));
   vec3 q=p*vec3(5.1,3.2,5.1)+vec3(21.58,14.03,27.8);
   // Rising billows push the thin edges of the layer into the wind.
   // Keep the large folds identical for the camera and light marches.
   float billow=fog(q*.69);
   q+=night*(billow-.5)*vec3(.59,-1.26,.38);
   float a=billow*.47+fog(q*1.87)*.235+fog(q*4.5)*.145;
   if(detail>.5) a+=fog(q*11.4)*.099+fog(q*25.3)*.051;
   else a+=.075;
   float arc=smoothstep(.0,.38,length(normalize(p)-source));
   return max(.0,a-.489-(1.-band)*.31+arc*(.073-night*.014));
 }
 // Two fronts meet above the ridge. Distances are in fractions of the
 // altitude of the front, in the tangent frame of the incoming moonlight.
 // The upper bank is farther away and rolls behind the lower billows.
 float billows(vec3 p,bool fine){
   vec3 q=p*vec3(13.,18.,15.)+vec3(38.23,84.52,59.3);
   float swell=fog(q);
   float lean=fog(q.yzx*1.51);
   q+=vec3(lean-.5,swell-.5,lean-swell)*.65;
   float erosion=(fog(q*2.75)-.5)*.050+(fog(q*6.15)-.5)*.025;
   if(fine)erosion+=(fog(q*13.6)-.5)*.014+(fog(q*28.4)-.5)*.007;
   p.y+=.06*(lean-.5)+.021*sin(p.x*16.+p.z*8.);
   float lower=.113-length((p-vec3(-.145,-.147,-.04))*vec3(.48,1.,.89));
   lower=max(lower,.158-length((p-vec3(.245,-.125,.018))*vec3(.79,1.,1.1)));
   lower=max(lower,.078-length(p-vec3(.152,-.036,-.040)));
   lower=max(lower,.125-length((p-vec3(.51,-.18,.011))*vec3(.41,1.,1.)));
   float upper=.153-length((p-vec3(-.136,.267,.06))*vec3(.68,1.,1.));
   upper=max(upper,.11-length((p-vec3(-.239,.095,.023))*vec3(.84,1.,1.)));
   upper=max(upper,.213-length((p-vec3(.315,.323,.047))*vec3(.52,1.,1.5)));
   float surface=max(lower,upper)+erosion+.088*(swell-.5);
   return smoothstep(-.009,.025,surface);
 }
 vec4 breakInStorm(vec3 ray,float jitter){
   vec3 right=normalize(cross(source,vec3(0.,1.,0.)));
   vec3 up=cross(right,source);
   vec2 uv=vec2(dot(ray,right),dot(ray,up))/max(.1,dot(ray,source));
   float gap=length(uv);
   vec3 silver=vec3(.68,.793,1.);
   // Narrow forward lobe through the opening. The much wider second lobe
   // gives the thin shells of the billows their silver lining.
   vec3 clearSky=vec3(.012,.018,.044)+silver*(.009+.078*exp(-gap*16.));
   float back=.058+1.19*exp(-gap*8.)+.32*exp(-gap*3.7);
   float T=1.;
   vec3 sum=vec3(0.);
   for(int j=0;j<68;j++){
     float z=(float(j)+jitter)*.0066-.217;
     vec3 p=vec3(uv*(1.+z),z);
     float d=billows(p,true);
     if(d<.005)continue;
     // Trace the optical depth to the light from each occupied sample.
     // A broad secondary cone admits skylight into sheltered folds.
     float direct=billows(p+vec3(.0,.0,.009),false)
       +1.54*billows(p+vec3(.0,.0,.026),false)
       +2.52*billows(p+vec3(.0,.0,.06),false)
       +3.04*billows(p+vec3(.0,.0,.117),false);
     float diffuse=billows(p+vec3(.0,.026,-.004),false)
       +billows(p+vec3(-.046,.053,.012),false);
     float scatter=exp(-direct*.745)*.87+.13*exp(-direct*.215);
     float bounce=.016+.166*exp(-diffuse*2.15);
     float a=1.-exp(-d*.54);
     sum+=T*a*(vec3(.49,.64,.9)*bounce*(.38+.62*exp(-gap*3.))
       +silver*back*(scatter+.038*exp(-diffuse)));
     T*=1.-a;
     if(T<.008)break;
   }
   return vec4(sum*vec3(.92,.94,1.14)+T*clearSky,T);
 }
 void main(){
  float phi=(v.x-.5)*6.2831853,theta=v.y*1.5707963;
  vec3 rd=vec3(sin(phi)*cos(theta),sin(theta),cos(phi)*cos(theta));
  float h=max(rd.y,.052);
  float alignSun=max(0.,dot(rd,source)), u=length(source-rd);
  float glow=exp(-u*5.2);
  vec3 air=mix(vec3(.006,.025,.055),vec3(.143,.282,.36),exp(-h*6.));
  air=mix(air,vec3(.94,.393,.122),exp(-h*9.)*.82);
  air+=vec3(1.91,.65,.126)*glow;
  air=mix(air,mix(vec3(.019,.139,.36),vec3(.72,1.,1.4),exp(-h*4.5)),day);
  vec3 steel=vec3(.006,.013,.022)+vec3(.079,.115,.139)*exp(-h*4.9);
  steel+=vec3(.26,.33,.38)*glow;
  air=mix(air,steel,night);
  vec3 shadow=mix(vec3(.029,.056,.081),vec3(.155,.225,.305),day);
  shadow=mix(shadow,vec3(.005,.011,.017),night);
  vec3 key=mix(vec3(1.08,.439,.125),vec3(1.35,1.43,1.58),day);
  key=mix(key,vec3(.122,.157,.191),night);
  // A long path through thin cloud scatters the key into a broad, soft
  // halo. Light reaching deeper pockets comes from the whole sky.
  float bowl=.42+.58*exp(-h*2.9);
  float silver=pow(alignSun,9.)*.56+pow(alignSun,48.)*.44;
  float horizon=exp(-abs(.26-h)*4.);
  float transparency=1.,jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec3 accum=vec3(0.);
  float stride=1./(54.*h);
  vec3 p=rd*(1./h+jitter*stride);
  for(int i=0;i<54;i++){
   if(transparency<.012)break;
   float mat=density(p,1.);
   if(mat>.001){
    float blocked=density(p+source*.076,.0)+density(p+source*.254,.0)*1.5+density(p+source*.613,.0)*2.5+density(p+source*1.39,.0)*2.9;
    float sun=exp(-blocked*6.25);
    float absorb=1.-exp(-mat*stride*14.7);
    vec3 c=shadow*(.64+1.6*(p.y-1.)) + key*(sun*(.15+2.38*glow)+.034)*(.58+glow);
    c+=key*pow(alignSun,23.)*.26*exp(-mat*8.);
    if(night>.5){
      float indirect=exp(-blocked*1.42);
      float erosion=exp(-mat*9.);
      float fringe=erosion*(.4+.6*indirect);
      vec3 spill=vec3(.057,.077,.091)*bowl;
      c+=spill*(.05+.78*indirect+.17*fringe)*(.68+.55*horizon);
      c+=vec3(.17,.214,.237)*fringe*(.049+silver*.68);
    }
    accum+=transparency*c*absorb;
    transparency*=1.-absorb;
   }
   p+=rd*stride;
  }
  float skyMix=smoothstep(.076,.173,h);
  vec3 finalLight=mix(air,air*transparency+accum,skyMix);
  finalLight+=key*(pow(alignSun,60.)*.55+pow(alignSun,480.)*1.4)*(.22+.78*transparency)*(1.-.48*night);
  vec4 atmosphere=vec4(finalLight,mix(1.,transparency,skyMix));
  if(night>.5 && u<.58){
    float mask=(1.-smoothstep(.305,.58,u))*smoothstep(.073,.167,h);
    atmosphere=mix(atmosphere,breakInStorm(rd,jitter),mask);
  }
  gl_FragColor=atmosphere;
 }`})
 world.add(new T.Mesh(new T.PlaneGeometry(2,2),material))
 return {texture:sky.texture,bake(){
  const previous=renderer.getRenderTarget()
  renderer.setRenderTarget(sky);renderer.render(world,eye);renderer.setRenderTarget(previous)
 }}
}
