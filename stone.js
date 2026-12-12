import * as T from 'three'
export function masonry(){
 let s=32018
 const rnd=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
 // Bake diffuse pigment and physical relief separately. Oxides should
 // stain the stone, not stand proud like the edge of a chipped block.
 const w=1024,size=w*w,clamp=x=>Math.max(0,Math.min(1,x))
 function noise(nx,ny=nx){
  const grid=Float32Array.from({length:nx*ny},()=>rnd()*2-1)
  const data=new Float32Array(size),dx=nx/w,dy=ny/w
  for(let y=0,q=0;y<w;y++){
   const Y=Math.floor(y*dy),j=Y*nx,k=((Y+1)%ny)*nx
   const b=y*dy-Y,v=b*b*(3-2*b)
   for(let x=0;x<w;x++,q++){
    const X=Math.floor(x*dx),i=(X+1)%nx
    const a=x*dx-X,u=a*a*(3-2*a)
    const north=grid[j+X]+u*(grid[j+i]-grid[j+X])
    const south=grid[k+X]+u*(grid[k+i]-grid[k+X])
    data[q]=north+v*(south-north)
   }
  }
  return data
 }
 const bank=noise(6),wash=noise(23),inclusion=noise(62),vein=noise(41,194)
 const nick=noise(153),pit=noise(391),trail=noise(186,17)
 function texture(roof=false){
  const rgb=new Uint8ClampedArray(size*4),relief=new Uint8ClampedArray(size*4)
  const rows=roof?25:16
  let y0=0
  for(let row=0;row<rows;row++){
   const y1=row===rows-1?w:Math.round((row+1)*w/rows+(rnd()-.5)*(roof?2:12))
   const n=roof?20:7+Math.floor(rnd()*5)
   const shift=roof?Math.floor(row%2*w/n*.5):Math.floor(rnd()*w)
   let x0=0
   for(let col=0;col<n;col++){
    const x1=col===n-1?w:Math.round((col+1)*w/n+(rnd()-.5)*(roof?3:37))
    const tint=rnd()-.5,shade=(roof?179:203)+(rnd()-.5)*(roof?90:68)
    const fall=rnd(),chip=rnd(),scar=rnd()<.18
    const strike=x0+(x1-x0)*(.24+.46*rnd()), slope=rnd()*1.2-.6
    const faceDepth=168+35*rnd()
    for(let y=y0;y<y1;y++){
     const up=y-y0+.5,down=y1-y-.5,level=up/(y1-y0)
     for(let x=x0;x<x1;x++){
      const p=y*w+((x+shift)%w),q=p*4
      const grain=rnd()-.5
      const rough=.29*nick[p]+.32*pit[p]+.39*inclusion[p]
      const side=Math.min(x-x0+.5,x1-x-.5)
      // A spall undercuts the lower arris. Larger pieces tend to break
      // away at the corner where the bed joint meets a vertical joint.
      const flake=clamp((rough-.19)*2.34+chip*.27)
      const chipped=flake*flake*(roof?6:9)
      const corner=clamp(1-(side+down)*.076)*(roof?2+21*chip**9:9)
      const split=roof&&chip<.058?clamp(1-Math.abs(x-strike+up*slope)*.06)*19:0
      const edge=Math.min(side,roof?down-split+2.25*(fall-.75):Math.min(up,down))-chipped-corner
      const bond=clamp((edge+(roof?.38:-.36))*(roof?.78:.63))
      const lip=clamp((edge-1)*.39)
      const crack=scar?clamp(1.18-Math.abs(x-strike-slope*up-5*inclusion[p]-1.4*nick[p]-pit[p]))*clamp(2.7-level*3.8):0
      const worn=clamp((.58*pit[p]+.37*nick[p]+.25*grain-.55)*4)
      const thread=clamp((trail[p]+nick[p]*.3-.28)*1.3)
      const cleave=roof?vein[p]*12+trail[p]*8:vein[p]*6+nick[p]*3
      const color=shade+bank[p]*12+wash[p]*19+inclusion[p]*13+cleave+pit[p]*8+grain*27
      const stain=thread*(1-level)*23*fall
      const bed=roof?46:104+22*nick[p]+16*pit[p]
      const lap=roof?(.53+.47*clamp(level*2.05)):(.87+.13*clamp(up/9))
      let light=bed+(color*lap-stain-bed)*bond-40*worn-59*crack
      const reliefHeight=41+bond*(faceDepth-41-(1-lip)*49+(roof?level*31:0))
                           +rough*16+grain*10+cleave*.8-worn*33-crack*53
      // Pale mineral bloom collects in the lee of carvings and below
      // broken edges. Colour is subtle enough for indoor masonry as well.
      const salt=clamp((wash[p]*.5+inclusion[p]*.44+pit[p]*.33-.47)*3)
      light+=salt*17
      rgb[q]=light+tint*(roof?32:17);rgb[q+1]=light+tint*4+salt*3
      rgb[q+2]=light-tint*12+(roof?5:-4)-salt*5;rgb[q+3]=255
      relief[q]=reliefHeight
      relief[q+1]=(roof?194:229)+rough*16-28*thread+21*(1-bond)+13*worn
      relief[q+2]=0;relief[q+3]=255
     }
    }
    x0=x1
   }
   y0=y1
  }
  // Bake shallow cavity shading in the joints. This remains visible
  // in diffuse light when the real-time light is behind a buttress.
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){
   const q=4*(y*w+x)
   const left=4*(y*w+((x+w-1)%w)),above=(q+4*(size-w))%(size*4)
   const below=(q+4*w)%(size*4)
   const bevel=Math.max(-33,Math.min(27,(relief[q]-relief[above])*.32+
     (relief[q]-relief[left])*.18+(relief[below]-relief[q])*.12))
   for(let j=0;j<3;j++)rgb[q+j]+=bevel
  }
  function sheet(data,isColor){
   const c=document.createElement('canvas')
   c.width=c.height=w
   const g=c.getContext('2d'),pixels=g.createImageData(w,w)
   pixels.data.set(data);g.putImageData(pixels,0,0)
   const t=new T.CanvasTexture(c)
   t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(roof?.191:.15)
   t.anisotropy=8
   if(isColor)t.colorSpace=T.SRGBColorSpace
   return t
  }
  return {map:sheet(rgb,true),bumpMap:sheet(relief,false)}
 }
 const stone=texture(),slate=texture(true)
 const mat=(name,color,{map,bumpMap},bumpScale)=>new T.MeshStandardMaterial({
   name,color,map,bumpMap,bumpScale,roughnessMap:bumpMap,roughness:.92
 })
 return {stone:mat('Weathered limestone',0xb4a28c,stone,.184),trim:mat('Carved sandstone',0xdac7ad,stone,.103),roof:mat('Welsh slate',0x5d646b,slate,.178),dark:mat('Basalt',0x484449,stone,.12),glass:new T.MeshBasicMaterial({name:'Candlelight',color:new T.Color(2.18,.88,.3)})}
}

// Fine deposits and water staining across adjacent blocks. Coordinates are
// projected from world space so that neighboring masonry shares one patina.
export function weather(materials,noise,time){
 const vs='varying vec3 vSite;\n'
 const begin=`
  vec4 siteLocal=vec4(transformed,1.);
  #ifdef USE_INSTANCING
    siteLocal=instanceMatrix*siteLocal;
  #endif
  vSite=(modelMatrix*siteLocal).xyz;
 `
 const filter=`
  // Each scale has a separate projection. The broader stains can span a
  // whole facade and break up repeated courses without a second brick map.
  vec2 layer=vSite.xz+vSite.y*vec2(.37,.71);
  vec3 broad=texture2D(grit,layer*.000153).rgb;
  vec3 block=texture2D(grit,layer*.00079+broad.rg*.00071).rgb;
  vec3 crust=texture2D(grit,layer*.0054+block.gb*.0013).rgb;
  vec3 grain=texture2D(grit,layer*.034).rgb;
  float damp=.42*broad.r+.32*block.g+.18*crust.b+.08*grain.r;
  // Thin trickles run almost vertically. Widen into mineral streaks in
  // sustained wet patches, fade out at speed and in the distance via mipmaps.
  vec2 channel=vSite.xz+vSite.y*vec2(.007,.012)+.051*(crust.rg-.5);
  vec2 rain=texture2D(grit,channel*.00271).rg;
  float drip=texture2D(grit,channel*.0143+broad.bg*.0011).b;
  float runoff=smoothstep(.54,.87,.56*rain.r+.21*drip+.23*block.r);
  float wet=1.-smoothstep(.3,4.+damp*2.,vSite.y);
  float bloom=smoothstep(.65,.83,dot(vec4(damp,crust.g,grain.g,block.b),vec4(.22,.36,.22,.20)));
  float stain=smoothstep(.43,.79,damp);
  float powder=smoothstep(.66,.9,.58*grain.b+.42*crust.r);
  float weathering=1.09+.36*(broad.g-.5)+.30*(crust.r-.5)+.24*(grain.r-.5);
  // Large-scale saturation boundaries must still read across the lake.
  // Windblown soot, water tracks, iron sulphate and pale lichen have
  // different spatial frequencies and collect on different exposures.
  vec2 contours=vec2(vSite.x*.783+vSite.z*.621,vSite.y);
  float pore=texture2D(grit,contours*vec2(.043,.017)).b;
  float banding=texture2D(grit,contours*vec2(.00113,.000242)+.00072*crust.rg).g;
  float seep=texture2D(grit,channel*.00054+.00016*block.bg).r;
  float chalk=smoothstep(.54,.70,.23*pore+.36*block.b+.22*broad.g+.19*crust.b);
  float coat=smoothstep(.49,.72,.35*broad.g+.26*block.r+.12*grain.g+.27*crust.g);
  float moisture=smoothstep(.38,.73,.38*seep+.34*banding+.09*crust.r+.19*rain.g);
  #ifdef WEATHER_SLATE
    float fall=texture2D(grit,vMapUv*vec2(.041,.0011)+.001*block.bg).g;
    float wash=smoothstep(.49,.8,fall*.49+banding*.34+crust.r*.17);
    vec3 oxide=mix(vec3(1.19,1.07,.99),vec3(.42,.45,.48),moisture);
    oxide*=mix(vec3(1.),vec3(.46,.54,.55),wash);
    weathering*=1.1-.40*runoff;
    oxide*=mix(vec3(1.),vec3(1.63,1.56,1.38),chalk);
    oxide*=mix(vec3(1.),vec3(1.54,1.49,.69),coat);
    diffuseColor.rgb+=vec3(.041,.047,.036)*coat*coat*(.22+.78*powder);
  #else
    float plinth=(1.-smoothstep(41.,46.3+3.*damp,vSite.y))*smoothstep(37.,40.,vSite.y);
    float drum=1.-smoothstep(.0,2.3,abs(length(vSite.xz-vec2(-9.,15.))-13.1));
    float lee=drum*(exp(-.31*abs(vSite.y-87.5))+exp(-.62*abs(vSite.y-55.4)));
    float dripLine=exp(-.38*mod(2.9-vSite.y,5.57));
    float wind=clamp(.74*moisture+.35*stain+.29*plinth+.27*lee,0.,1.);
    vec3 oxide=mix(vec3(1.11,1.08,1.04),vec3(.32,.37,.36),wind);
    weathering*=1.-runoff*(.4+.23*dripLine);
    oxide*=mix(vec3(1.),vec3(1.44,1.38,1.23),chalk);
    oxide*=mix(vec3(1.),vec3(.61,.75,.45),coat);
    oxide*=1.-lee*.28;
  #endif
  diffuseColor.rgb*=oxide*weathering*mix(1.,.50,wet);
 `
 const soak=`
   roughnessFactor=clamp(roughnessFactor-(wet*.17+moisture*.13+runoff*.14)+coat*.21,.36,1.);
 `
 const windowLight=`
  vec2 surface=vec2(vSite.x+vSite.z,vSite.y);
  vec2 lead=vec2(surface.x+.58*surface.y,surface.x-.58*surface.y)*3.4;
  
  float close=1.-smoothstep(27.,90.,distance(cameraPosition,vSite));
  vec2 edge=min(fract(lead),1.-fract(lead));
  float aa=.5*max(fwidth(lead.x),fwidth(lead.y));
  float frame=smoothstep(.033-aa,.056+aa,min(edge.x,edge.y));
  float tint=texture2D(grit,(floor(lead)+.5)/512.).z;
  float smudge=texture2D(grit,surface*.064).y;
  float panel=texture2D(grit,surface*.00047).y;
  float room=texture2D(grit,vSite.xz*.00037+vSite.y*.00013).x;
  float mottled=.75+.21*smudge+.24*tint;
  float drift=3.7*sin(.264*minute+floor(vSite.y/7.)*.8);
  float opacity=texture2D(grit,vec2(surface.x*.0019+drift*.0019,vSite.y*.00068)).y;
  float curtain=smoothstep(.64,.94,opacity)*smoothstep(.26,.52,room);
  mottled*=1.-.78*curtain;
  diffuseColor.rgb*=mix(vec3(.28,.14,.075),vec3(1.37,1.36,1.33),smoothstep(.17,.86,panel))
    *mix(1.,.068+.92*frame,close)*mottled*(.45+.83*smoothstep(.19,.78,room));
 `
 // Evaluate the nearest two lanterns analytically. This keeps all 22 pools
 // of light stable under fast travel without 22 scene-wide shadow maps.
 const lanternPass=`
 // Break up the moonlight with wind-driven high cloud. Rays with the same
 // intercept sample the same patch of cloud on roof, buttress and parapet.
 if(vSite.y>37. && vSite.y<156.){
   vec2 intercept=vSite.xz-(144.-vSite.y)*vec2(1.87,1.06);
   vec2 drift=vec2(-.94,.36)*minute;
   vec2 u=(intercept+drift)*.000035;
   vec2 wisps=texture2D(grit,u).gb;
   float scud=texture2D(grit,u*2.64+.0016*wisps+.000012*drift).r;
   float opening=smoothstep(.31,.76,.69*wisps.x+.31*scud);
   outgoingLight*=mix(vec3(.53,.61,.68),vec3(1.88,1.78,1.63),opening);
 }
 // Narrow pools of torch light up the stone drum and through the arches.
 // Lanterns in the galleries are staggered relative to the forecourt.
 if(vSite.y>37. && vSite.y<98. && abs(vSite.x)<80. && abs(vSite.z)<73.){
   vec2 q=vSite.xz-vec2(-9.,15.);
   float r=length(q);
   float a=atan(q.x,q.y);
   float y=vSite.y;
   float ridge=exp(-pow(abs(r-12.58)*.43,2.));
   float fall=exp(-pow(abs(y-54.)*.045,2.))*smoothstep(39.,49.,y);
   float waist=exp(-pow(abs(y-88.)*.22,2.));
   float brace=pow(max(0.,cos(a-.23)),13.)+.54*pow(max(0.,cos(a-2.12)),21.);
   float warm=ridge*(fall*(.064+1.34*brace)+waist*(.13+.62*max(0.,sin(a+.23))));
   float plinth=exp(-pow(abs(y-43.)*.141,2.));
   float band=exp(-pow(abs(y-60.)*.14,2.));
   float arcadeShade=texture2D(grit,vSite.xz*.00014).b;
   float arcades=pow(.5+.5*cos((vSite.x+vSite.z)*.51),4.)*smoothstep(.28,.83,arcadeShade);
   float front=smoothstep(32.,42.,vSite.z)+smoothstep(42.,55.,abs(vSite.x));
   warm+=front*(.61*plinth+.21*band)*(.073+arcades*1.51);
   warm+=exp(-length((vSite-vec3(47.,76.,-30.))*vec3(.17,.16,.17)))*.69;
   warm+=exp(-length((vSite-vec3(-9.,82.,-31.))*vec3(.14,.13,.14)))*.60;
   vec3 n=normal*mat3(viewMatrix);
   outgoingLight+=vec3(1.,.591,.285)*diffuseColor.rgb*warm*(.78-.44*n.y);
 }
 if(vSite.y<39. && vSite.y>14. && vSite.z>70. && vSite.z<194. && abs(vSite.x-22.)<5.3){
   float k=mod(vSite.z-72.,20.3333);
   float depth=clamp(floor((vSite.z-72.)/20.3333),0.,5.);
   float under=exp(-pow(abs(vSite.y-29.)*.108,2.))*smoothstep(1.,8.,min(k,20.3333-k));
   float pools[6]=float[6](1.22,.35,1.46,.42,.06,.25);
   under*=pools[int(depth)]*mix(.42,1.06,smoothstep(-2.,4.,vSite.x-22.));
   vec3 n=normal*mat3(viewMatrix);
   outgoingLight+=diffuseColor.rgb*vec3(.83,.427,.166)*under*(.34+max(0.,-n.y));
 }

 if(vSite.y>39.8 && vSite.y<44. && vSite.z>72. && vSite.z<194. && abs(vSite.x-22.)<6.65){
   const vec3 lanterns[22]=vec3[22](${(materials.stone.userData.bridgeLamps??Array(22).fill([0,0,0])).map(entry=>'vec3('+entry.map(v=>v.toFixed(4)).join(',')+')').join(',')});
   int k=int(clamp(floor((vSite.z-72.)*12./122.+.5),1.,11.))-1;
   vec3 N=normalize(vec3(normal*mat3(viewMatrix)));
   for(int i=0;i<2;i++){
     vec3 lamp=lanterns[k+i*11];
     vec3 source=vec3(17.45+9.1*float(i),lamp.y,lamp.x);
     vec3 L=source-vSite;
     float flicker=.92+.08*sin(lamp.x*3.7+minute*5.2+source.x);
     float falloff=pow(1.-smoothstep(.6,6.8,length(L)),2.)*(1.-smoothstep(4.,4.64,abs(L.z)));
     vec3 H=normalize(normalize(L)+normalize(cameraPosition-vSite));
     float scatter=falloff*max(0.,dot(N,normalize(L)));
     float reflection=falloff*pow(max(dot(N,H),0.),48.);
     outgoingLight+=vec3(1.,.43+.075*lamp.z,.158)*lamp.z*flicker*(diffuseColor.rgb*scatter*.84+reflection*.44);
   }
 }
 `
 for(let m of Object.values(materials)){
  m.customProgramCacheKey=()=>m===materials.glass?'leaded':m===materials.roof?'slate':'patina'
  m.onBeforeCompile=shader=>{
    if(m===materials.roof)shader.defines.WEATHER_SLATE=1
    if(m!==materials.glass)shader.fragmentShader=shader.fragmentShader
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+soak)
      .replace('#include <opaque_fragment>',lanternPass+'\n#include <opaque_fragment>')
    shader.uniforms.grit={value:noise};shader.uniforms.minute=time
    shader.vertexShader=vs+shader.vertexShader.replace('#include <project_vertex>',begin+'\n#include <project_vertex>')
    shader.fragmentShader=vs+'uniform sampler2D grit;uniform float minute;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+(m===materials.glass?windowLight:filter))
  }
 }
}
