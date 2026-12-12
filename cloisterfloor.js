// One shared mineral field, with independently cut and dressed courses
// for each gallery. Reflector works in local XY before the quarter turn.
import {Reflector} from 'three/addons/objects/Reflector.js'
const materialCache=new WeakMap()

// Sample the actual window pattern on the inclined rays used by finish.js.
// Keep light and shadow continuous across the pavement, benches and piers.
export const daybeam=`
 float wick(vec4 src,float seconds){
   float phase=.73*src.x+2.11*src.z;
   float pulse=.96+.071*sin(8.166*seconds+phase)+.048*cos(11.*seconds+phase);
   float draught=sin(1.83*seconds+.83*src.z+src.x)+.54*sin(3.24*seconds-phase);
   return src.w*pulse*(1.-.39*smoothstep(1.,1.54,draught));
 }
 float throughWindow(vec3 q,float power,float seconds){
   float travel=18.-abs(q.z);
   vec2 pane=q.xy+travel*vec2(.192,.384);
   float soft=.018+.012*travel;
   float width=2.32-.18*pow(max(0.,pane.y-4.),2.);
   float edge=(1.-smoothstep(width-soft,width+soft,abs(pane.x)))*
      smoothstep(.91-soft,.91+soft,pane.y)*(1.-smoothstep(7.28,7.56,pane.y));
   float bars=abs(fract(pane.x/1.17+.5)-.5)*1.17;
   float leading=smoothstep(.046-soft,.076+soft,bars);
   float crosspiece=smoothstep(.026-soft,.027+soft,abs(fract((pane.y-.07)/.83+.5)-.5));
   float r=length(pane-vec2(0.,5.32));
   float rosette=smoothstep(.07-soft,.112+soft,abs(r-1.27));
   float slant=mix(leading*crosspiece,rosette,smoothstep(3.84,4.16,pane.y));
   float sky=.87+.13*sin(.31*seconds+.83*pane.x-.47*pane.y);
   float shade=q.z>0.?.42:1.;
   return power*shade*edge*sky*(.12+.88*slant)*exp(-.073*travel);
 }
`

function mineralMap(T){
  if(materialCache.has(T))return materialCache.get(T)
  let state=167421
  const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
  const N=768,size=N*N,texels=new Uint8Array(size*4),f=new Float32Array(size)
  // Seamless value noise. Each octave has independent vein direction.
  function octave(n,amp){
    const field=Float32Array.from({length:n*n},()=>2*rand()-1)
    for(let y=0;y<N;y++){
      const a=y*n/N,j=a|0,t=a-j,v=t*t*(3-2*t),k=n*j,l=n*((j+1)%n)
      for(let x=0;x<N;x++){
        const b=x*n/N,i=b|0,s=b-i,u=s*s*(3-2*s),h=(i+1)%n
        f[y*N+x]+=amp*((1-v)*((1-u)*field[k+i]+u*field[k+h])+v*((1-u)*field[l+i]+u*field[l+h]))
      }
    }
  }
  for(const [n,w] of [[4,.27],[8,.25],[16,.18],[32,.145],[64,.116],[128,.094],[256,.089],[512,.078]])octave(n,w)
  const byte=x=>Math.min(255,Math.max(0,x))
  for(let i=0;i<size;i++){
    const q=f[i],p=f[(i+172615)%size],m=i*4
    texels[m]=byte(134+152*q+45*(rand()-.5))
    texels[m+1]=byte(128+122*p+65*(rand()-.5))
    texels[m+2]=byte(122+215*f[(i+95788)%size])
    texels[m+3]=0
  }
  // Recessed hairline fractures. Shorter branches break away at the
  // fracture tips. The lighter lip is offset by a single mineral grain.
  function flaw(x,y,a,n,depth){
    const step=(x,y)=>4*((((y|0)+N)%N)*N+(((x|0)+N)%N))
    let heading=a
    for(let i=0;i<n;i++){
      const w=Math.sin(i*Math.PI/n)**.35
      const id=step(x,y),lip=step(x+Math.sin(a),y-Math.cos(a))
      texels[id+3]=byte(Math.max(texels[id+3],depth*w))
      texels[lip]=byte(texels[lip]+w*24)
      heading=heading*.81+a*.19+(rand()-.5)*1.36
      if(n>70&&rand()<.017)flaw(x,y,heading+1.04,20+rand()*45,depth*.59)
      x+=Math.cos(heading)*.84;y+=Math.sin(heading)*.84
    }
  }
  for(let j=0;j<9;j++)flaw(rand()*N,rand()*N,rand()*6.28,95+120*rand(),130+125*rand())
  for(let j=0;j<600;j++)flaw(rand()*N,rand()*N,1.33+(rand()-.5)*2.28,1+18*rand(),19+52*rand())
  const tex=new T.DataTexture(texels,N,N)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true
  materialCache.set(T,tex)
  return tex
}

function cutStones(T,variant){
  let state=786837+variant*2948
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const pos=[],wear=[],indices=[]
  function vert(x,y,h,tone,edge,grain){
    const id=pos.length/3
    pos.push(x,y,h);wear.push(tone,edge,grain)
    return id
  }
  // Recessed bedding is visible through the gaps and larger chipped corners.
  for(const [x,y] of [[-4,-18],[4,-18],[4,18],[-4,18]])vert(x,y,-.024,.43,.08,0)
  indices.push(0,1,2,0,2,3)
  function slab(left,right,back,front){
    const X=(left+right)*.5,Y=(back+front)*.5
    const tone=.74+.43*rand(),seed=rand()
    const height=.0045*(rand()-.5),slope=.004*(rand()-.5)
    const lip=.009+.014*rand()
    const outline=[]
    const a=left+.003+rand()*.005,b=right-.003-rand()*.005
    const c=back+.003+rand()*.005,d=front-.003-rand()*.005
    const corners=[[a,c],[b,c],[b,d],[a,d]]
    for(let j=0;j<4;j++){
      const [x,y]=corners[j],[u,v]=corners[(j+1)%4]
      const n=Math.max(3,Math.ceil(Math.hypot(u-x,v-y)*6.5))
      const dx=Math.sign(u-x),dy=Math.sign(v-y)
      for(let k=0;k<=n;k++){
        const t=k/n,end=k===0||k===n,chip=rand()<.114
        const along=end?(k===0?1:-1)*(.008+.038*rand()):0
        const split=rand()*.004+(chip?.025*rand():0)
        outline.push([x+(u-x)*t+along*dx-dy*split,y+(v-y)*t+along*dy+dx*split])
      }
    }
    const hub=vert(X,Y,height+.002,tone,1,seed)
    const count=outline.length
    for(let i=0;i<count;i++){
      const [x,y]=outline[i],z=height+slope*(x-X)
      const xx=x+(X-x)*2*lip/(right-left),yy=y+(Y-y)*2*lip/(front-back)
      vert(xx,yy,z,tone,.91+rand()*.09,seed)
      vert(x,y,z-.005-rand()*.008,tone,.40+.32*rand(),seed)
      vert(x,y,-.026,tone,.12,seed)
    }
    for(let j=0;j<count;j++){
      const k=hub+1+3*j,h=hub+1+3*((j+1)%count)
      indices.push(hub,k,h,k,k+1,h+1,k,h+1,h,k+1,k+2,h+2,k+1,h+2,h+1)
    }
  }
  let v=-18,row=0
  while(v<17.99){
    let V=v+.785+rand()*.464
    if(V>17.36)V=18
    let x=-4
    while(x<3.99){
      let X=x+(x===-4&&row%2?.59+.32*rand():1.04+.71*rand())
      if(X>3.44)X=4
      slab(x,X,v,V);x=X
    }
    row++;v=V
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('surface',new T.Float32BufferAttribute(wear,3))
  geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere()
  return geo
}

const vertexShader=`
  uniform mat4 textureMatrix;
  attribute vec3 surface;
  varying vec3 patina;
  varying vec3 P;
  varying vec3 towardEye;
  varying vec3 facet;
  varying vec4 mirrorPosition;
  void main(){
    patina=surface;
    P=vec3(position.x,position.z,-position.y);
    vec3 localEye=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix);
    towardEye=vec3(localEye.x,localEye.z,-localEye.y)-P;
    facet=vec3(normal.x,normal.z,-normal.y);
    mirrorPosition=textureMatrix*vec4(position.xy,0.,1.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`
const fragmentShader=`
  ${daybeam}
  uniform sampler2D mineral,tDiffuse;
  uniform vec3 pigment,lamp;
  uniform float elapsed,humidity,dungeon;
  varying vec3 patina,P,towardEye,facet;
  varying vec4 mirrorPosition;
  vec3 blurs(vec2 xy,float spread){
    // The reflected image is mipmapped. An elongated optical footprint
    // softens silhouettes and stretches lantern highlights at grazing angles.
    vec2 o=vec2(.0024,.0057)*spread;
    float level=.65+spread*.77;
    vec3 sum=texture2DLodEXT(tDiffuse,xy,level).rgb*.28;
    for(int i=0;i<4;i++){
      float phi=3.14159265*float(i)/4.+.28;
      vec2 d=vec2(cos(phi),sin(phi))*o;
      sum+=texture2DLodEXT(tDiffuse,xy+d,level).rgb*.09;
      sum+=texture2DLodEXT(tDiffuse,xy-d,level).rgb*.09;
    }
    return sum;
  }
  void main(){
    vec2 p=P.xz;
    float h=patina.z;
    vec2 uv=mat2(.9239,.3827,-.3827,.9239)*p*.274+vec2(h,h*.73);
    vec4 rock=texture2D(mineral,uv);
    vec4 fleck=texture2D(mineral,uv*3.16+rock.b*.017);
    vec4 stain=texture2D(mineral,p*.064+rock.r*.012);
    float grit=texture2D(mineral,uv*11.77).g;
    float bay=clamp(floor(p.y/8.),-2.,1.)*8.+4.;
    float wall=max(abs(p.x)/4.,abs(p.y)/18.);
    float center=1.-smoothstep(.61,2.8,abs(p.x+.27*sin(p.y*.65))+.47*(stain.g-.5));
    float scuff=clamp(rock.a+.36*fleck.a,0.,1.);
    float lichen=smoothstep(.57,.84,.54*rock.b+.32*stain.b+.14*fleck.g);
    float eroded=patina.y*(1.-scuff*.83);
    float damp=smoothstep(.33,.67,stain.b*.66+rock.b*.18+fleck.g*.09+.12*humidity);
    float wet=clamp(.1+.22*center+.63*damp+.21*humidity,0.,1.);
    vec3 albedo=pigment*patina.x*(.37+.56*rock.r+.27*fleck.g+.24*grit+.15*stain.r);
    albedo*=mix(vec3(1.),vec3(.59,.72,.63),lichen);
    albedo*=1.-.35*wet;
    albedo*=1.-.47*smoothstep(.71,1.,wall);
    albedo*=.86+.19*center;
    // Fine bronze wire set into the stone, rubbed through intermittently.
    float distanceToBand=abs(abs(p.x)-2.29);
    float aa=max(.0004,fwidth(p.x));
    float ribbon=1.-smoothstep(.004,.007+aa,distanceToBand);
    ribbon*=min(1.,.014/aa)*smoothstep(.24,.63,rock.g*.65+fleck.g*.35)*eroded;
    vec3 alloy=mix(vec3(.26,.141,.061),vec3(.061,.132,.113),smoothstep(.37,.66,rock.b));
    albedo=mix(albedo,alloy,ribbon*.74);
    vec2 normalField=(rock.rg-.5)*.71+(fleck.gr-.5)*.28+(stain.rg-.5)*.32;
    vec2 pool=p-vec2(sign(bay)*.93,bay-1.3);
    float r=length(pool);
    float age=mod(elapsed+bay*.393,2.8);
    float wave=sin(51.*r-age*24.)*exp(-30.*(r-.47*age)*(r-.47*age)-1.82*age)*dungeon;
    normalField+=wave*pool/max(r,.04)*.32;
    wet=mix(wet,1.,dungeon*(1.-smoothstep(.36,1.06,r)));
    vec3 N=normalize(facet+vec3(normalField.x,0.,normalField.y)*.23);
    vec3 V=normalize(towardEye);
    vec3 R=reflect(-V,N);
    float grazing=pow(1.-clamp(dot(N,V),0.,1.),3.1);
    float spill=0.,spec=0.;
    LAMP_LIST
    for(int i=0;i<FLAMES;i++){
      vec3 delta=flameMap[i].xyz-P;
      float d2=dot(delta,delta);
      if(d2>57.)continue;
      vec3 L=normalize(delta);
      float drift=wick(flameMap[i],elapsed)*(1.-smoothstep(31.,57.,d2));
      // A lantern casts a dim cone directly below the metal oil cup.
      float shade=.48+.52*smoothstep(.28,.72,length(L.xz));
      spill+=drift*shade*(.11+.89*max(0.,dot(N,L)))/(d2+.5);
      float ndh=max(.0,dot(R,L));
      spec+=drift*(.36*pow(ndh,136.)+.072*pow(ndh,23.))/(1.+.039*d2);
    }
    float daylight=exp(-.24*(18.-abs(p.y)))*(1.-smoothstep(1.7,3.82,abs(p.x)));
    float beam=throughWindow(P,1.-.86*dungeon,elapsed);
    vec3 colorLight=vec3(.08,.10,.127)+lamp*spill*3.52+vec3(.31,.46,.59)*(daylight+beam*1.64);
    vec3 result=albedo*colorLight*eroded;
    vec2 projected=mirrorPosition.xy/mirrorPosition.w;
    vec2 distort=normalField*(.015+.053*(1.-wet))+N.xz*.019;
    vec2 lookup=clamp(projected+distort,vec2(.005),vec2(.995));
    vec3 reflection=blurs(lookup,mix(2.11,.86,wet));
    float reflectionPower=(.046+wet*.092+grazing*.21)*(.52+.48*patina.y);
    reflectionPower*=1.-.49*scuff;
    result+=reflection*reflectionPower+lamp*spec*(.27+.89*wet+.46*ribbon);
    gl_FragColor=vec4(result,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function build({THREE:T,scene,variant=0,updates,lampList,flames}){
  const shader={
    name:'Hand-cut cloister pavement',
    uniforms:{
      tDiffuse:{value:null},textureMatrix:{value:null},color:{value:null},
      mineral:{value:null},elapsed:{value:0},humidity:{value:[.33,.91,.23][variant]},
      dungeon:{value:+(variant===1)},
      lamp:{value:new T.Vector3(...[[1,.51,.219],[1,.47,.17],[1,.455,.149]][variant])},
      pigment:{value:new T.Vector3(...[[.32,.276,.225],[.159,.193,.185],[.187,.18,.17]][variant])}
    },
    vertexShader,fragmentShader
  }
  shader.fragmentShader=shader.fragmentShader.replace('LAMP_LIST',lampList).replace('FLAMES',flames)
  const mesh=new Reflector(cutStones(T,variant),{textureWidth:768,textureHeight:512,multisample:0,clipBias:.00018,shader})
  mesh.name='Worn flagstones'
  mesh.rotation.x=-Math.PI/2
  const u=mesh.material.uniforms
  u.mineral.value=mineralMap(T)
  const map=mesh.getRenderTarget().texture
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter
  const reflect=mesh.onBeforeRender
  mesh.onBeforeRender=function(renderer,world,camera){
    const hidden=[]
    world.traverseVisible(o=>{if(o!==mesh&&o.isReflector){hidden.push(o);o.visible=false}})
    try{reflect.call(mesh,renderer,world,camera)}
    finally{for(const o of hidden)o.visible=true}
  }
  updates.push(t=>u.elapsed.value=t)
  scene.add(mesh)
}
