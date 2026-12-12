import {cloudDome} from './clouds.js'
import {lakeSwell} from './lake-swell.js'
import { Reflector } from 'three/addons/objects/Reflector.js'
// Wind fields, cloud bank and water share a deterministic, seamless field.
function field(T){
 let seed=84313
 const size=512, data=new Uint8Array(size*size*4)
 for(let i=0;i<data.length;i++)data[i]=(seed=Math.imul(seed,1664525)+1013904223>>>0)>>>24
 const t=new T.DataTexture(data,size,size)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
 t.generateMipmaps=true;t.needsUpdate=true
 return t
}
const noise=`
uniform sampler2D field;
uniform float clock;
uniform vec3 source;
uniform float night;
uniform float day;
float n(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return texture2D(field,(i+.5+f)/512.).x;
}
float fb(vec2 p){
 mat2 m=mat2(.80,.60,-.60,.80);
 float a=.515,b=0.;
 for(int i=0;i<7;i++){
 b+=a*n(p);p=m*p*2.09+13.1;a*=.498;
 }
 return b;
}`
export function build(ctx){
 const {THREE:T,scene,camera,updates,sun,hemi,renderer}=ctx
 const uni={field:{value:field(T)},clock:{value:0},source:{value:new T.Vector3()},night:{value:0},day:{value:0}}
 const clouds=cloudDome(T,renderer,uni)
 uni.clouds={value:clouds.texture}
 ctx.atmosphere=uni
 const sky=new T.Mesh(new T.SphereGeometry(2850,48,32),new T.ShaderMaterial({
   depthWrite:false,side:T.BackSide,uniforms:uni,
   vertexShader:`varying vec3 d;void main(){d=position;vec4 pp=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=pp.xyww;}`,
   fragmentShader:`varying vec3 d;`+noise+`
   uniform sampler2D clouds;
   // Scud moves below the high, slow bank. Intersect the view with a
   // wind-sheared layer over the glen, including the reflected camera.
   float scud(vec2 p){
    float fold=n(p);
    p+=vec2(.58,-1.13)*fold;
    return fold*.46+n(p*2.34)*.275+n(p.yx*5.82)*.147+
      n(p*12.37)*.079+n(p.yx*31.8)*.039;
   }
   float lunar(vec3 dir,float radius){
    vec3 right=normalize(cross(source,vec3(0.,1.,0.)));
    vec2 xy=vec2(dot(dir,right),dot(dir,cross(right,source)))/radius;
    float z=sqrt(max(.0,1.-dot(xy,xy)));
    vec2 p=xy/(.7+.3*z);
    float maria=fb(p*2.86+vec2(14.,9.));
    float basalt=smoothstep(.39,.59,maria+.053*z);
    float craters=n(p*24.)*.6+n(p*58.)*.4;
    float limb=.44+.56*max(.0,dot(vec3(xy,z),vec3(.26,.18,.95)));
    return limb*(.46+.54*basalt)*(.67+.53*craters);
   }
   // Brief, diffuse blooms behind two different storm cells. Both the rise
   // and the decay are gradual. No full-screen pulse or exposed bolt.
   float sheet(vec3 dir,vec3 axis,float age){
    float delta=abs(age-.5);
    float pulse=1.-smoothstep(.005,.061,delta);
    return pulse*pow(max(dot(dir,normalize(axis)),0.),26.);
   }
   void main(){
    vec3 rd=normalize(d);
    float h=max(.0,rd.y),u=length(rd-source);
    vec2 wind=vec2(clock*.008,-clock*.004);
    float drift=sin(clock*.014)*.013;
    vec3 upper=rd;
    if(night>.5){
     vec3 displacement=vec3(cameraPosition.x-120.,cameraPosition.y-35.,cameraPosition.z-190.);
     displacement.xz+=vec2(-143.,54.)*sin(clock*.013);
     upper=normalize(rd+displacement*h/2920.);
    }
    vec2 q=vec2(.5+atan(upper.x,upper.z)/6.2831853,asin(clamp(upper.y,0.,1.))*2./3.14159265);
    float opening=night*(1.-smoothstep(.31,.68,u));
    q.x+=drift*(.035+smoothstep(.01,.58,h))*(1.-.75*opening);
    q.y+=.005*(fb(rd.xz*7.+wind)-.5);
    // Fine curls erode the silhouette of the rolling banks as the
    // wind passes over them. Keep the celestial disc itself stationary.
    vec2 gust=vec2(rd.x-rd.z,rd.y)*47.+wind*2.2;
    if(night>.5){
     vec2 curl=vec2(fb(gust),fb(gust.yx+vec2(31.2,18.6)))-.5;
     q+=vec2(.0012,.0054)*curl*(.24+.76*opening);
    }
    vec4 bank=texture2D(clouds,q);
    vec3 sky=bank.rgb;
    vec2 st=rd.xz/max(.15,h)*330.;
    float star=smoothstep(.986,1.,textureLod(field,(floor(st)+.5)/512.,0.).g);
    sky+=star*night*smoothstep(.21,.49,h)*(1.-smoothstep(.0,.38,length(fract(st)-.5)))*.88*pow(bank.a,3.)*smoothstep(.19,.54,u);
    vec3 beam=mix(vec3(1.,.52,.16),vec3(.81,.89,1.),night);
    float radius=mix(.013,.0178,night);
    float aa=max(.00028,fwidth(u)*.65);
    float disc=1.-smoothstep(radius-aa,radius+aa,u);
    if(night>.5){
     // The disc is attenuated by both decks. Retain crater contrast in
     // the highlights instead of adding an unoccluded white point light.
     float high=.055+.945*bank.a;
     sky+=beam*(.088*exp(-u*11.)+.74*exp(-u*31.)+1.08*exp(-u*61.))*(.12+.88*high);
     if(disc>0.)sky+=beam*disc*lunar(rd,radius)*6.32*high;
     vec2 flow=vec2(-3.18,1.39)*clock;
     vec2 ground=cameraPosition.xz+rd.xz*max(68.,468.-cameraPosition.y)/max(.07,h);
     vec2 p=(ground+flow)*vec2(.00162,.00319)+vec2(7.74,21.31);
     float mass=scud(p);
     float rag=n(p*57.7+wind*1.71);
     float body=smoothstep(.421,.716,mass+rag*.037);
     float fringe=smoothstep(.36,.52,mass)*(1.-smoothstep(.5,.61,mass));
     float haze=smoothstep(.07,.22,h);
     float density=body*(.38+.14*n(p.yx*.77))*haze*(1.-.87*opening);
     float silver=exp(-u*4.55);
     vec3 low=mix(vec3(.021,.034,.044),vec3(.003,.007,.012),body);
     low+=vec3(.155,.178,.203)*silver*(.21+.68*fringe);
     float glimmer=sheet(rd,vec3(-.12,.32,-1.),fract((clock+10.)/34.6))
       +.74*sheet(rd,vec3(.94,.28,.47),fract((clock+3.)/41.9));
     sky+=vec3(.072,.097,.107)*glimmer*(.14+.86*(1.-bank.a))*haze;
     sky=mix(sky,low,density);
     sky+=vec3(.037,.05,.064)*fringe*haze*(.10+silver)*(.45+.55*rag)*(1.-.87*opening);
    }else{
     sky+=beam*(pow(max(0.,dot(rd,source)),2600.)*4.+disc*14.)*max(.06,bank.a);
    }
    gl_FragColor=vec4(sky,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }))
 sky.frustumCulled=false;sky.renderOrder=800;scene.add(sky)
 const lake=new Reflector(new T.PlaneGeometry(1600,1600),{textureWidth:1024,textureHeight:1024,multisample:0,clipBias:.001,
  shader:{uniforms:{tDiffuse:{value:null},textureMatrix:{value:null},color:{value:null}},
   vertexShader:"",fragmentShader:""
  }})
 Object.assign(lake.material.uniforms,uni)
 lakeSwell(lake,uni,T)
 lake.rotation.x=-Math.PI*.5;lake.name='Black Lake · moving reflections'
 const reflect=lake.onBeforeRender
 const last=new T.Matrix4();let lastUpdate=-1
 lake.onBeforeRender=function(r,s,c,...args){
  if(!last.equals(c.matrixWorld)||Math.abs(uni.clock.value-lastUpdate)>.12){
   last.copy(c.matrixWorld);lastUpdate=uni.clock.value
   reflect.call(this,r,s,c,...args)
  }
 }
 scene.add(lake)
 const home=new T.Vector3()
 let current=''
 function shadowRegion(cam){
   const p=cam.position
   // A low camera over open water can align with the station in plan.
   // Keep the castle shadow map until the eye actually reaches the ridge.
   const approach=p.z>212&&p.y>23&&p.y<84&&Math.abs(p.x-22)<77
   const region=approach?(p.z>301?'village':'road'):p.y>77?'wide':p.x>139&&p.z<72?'pitch':p.z< -115||p.x< -153?'forest':p.y<49&&p.z<87?'near':'wide'
   if(current===region)return
   current=region
   const [x,y,z,extent]=({near:[0,42,14,113],wide:[0,42,17,192],forest:[-161,34,-189,144],pitch:[234,21,-80,134],village:[22,34,376,90],road:[22,37,252,71]})[region]
   sun.target.position.set(x,y,z);sun.target.updateMatrixWorld()
   sun.position.copy(sun.target.position).add(home)
   Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent})
   sun.shadow.camera.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true
 }
 const presets=[
  [0xffb85d,6.4,0x98b8da,0x8e8076,1.09,0x607983,.00141,1.03,-273,87,-62],
  [0xabcfff,2.63,0x9ac9ec,0x526981,.68,0x2a394d,.00154,1.10,-228,110,-105],
  [0xffebca,3.6,0xc5e3ff,0xab9885,1.65,0xb7cfe4,.00122,1.05,185,256,80]
 ]
 ctx.setLighting=(i)=>{
   const [key,power,heaven,earth,fill,fog,density,exposure,x,y,z]=presets[i]
   uni.night.value=+(i===1);uni.day.value=+(i===2)
   home.set(x,y,z);current="";shadowRegion(camera);sun.color.set(key);sun.intensity=power
   hemi.color.set(heaven);hemi.groundColor.set(earth);hemi.intensity=fill
   scene.fog.color.set(fog);scene.fog.density=density
   renderer.toneMappingExposure=exposure;renderer.shadowMap.needsUpdate=true
   uni.source.value.set(i===1?-.771:-.673,i===1?.294:i===2?.63:.163,i===1?-.647:-.719).normalize()
   if(i===2)uni.source.value.copy(home).normalize()
   clouds.bake()
   lastUpdate=-1
 }
 ctx.setLighting(1)
 updates.push((t,dt,cam)=>{
   shadowRegion(cam)
   uni.clock.value=t
   lake.visible=cam.position.y>0&&(cam.position.z>35||cam.position.y>49||Math.abs(cam.position.x)>80&&cam.position.z>-60)
 })
}
