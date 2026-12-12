import {Reflector} from 'three/addons/objects/Reflector.js'
import {enclosure} from './washroom.js'
import {basin} from './basin.js'

// The floor is a real mirror camera, filtered through relief and the broken
// film of water on the stone. Leave an actual hole in the middle of the mesh.
export function build(ctx){
 const {scene,THREE:T,materials,barriers,updates}=ctx
 enclosure(ctx)
 const sink=basin(ctx)
 const tiles=new Reflector(new T.RingGeometry(1.46,12,128),{
  textureWidth:1024,textureHeight:1024,clipBias:.001,multisample:0
 })
 tiles.name='Water in the old flagstones'
 tiles.rotation.x=-Math.PI/2
 const reflect=tiles.onBeforeRender
 tiles.onBeforeRender=function(r,s,c,...args){if(c===ctx.camera)reflect.call(this,r,s,c,...args)}
 Object.assign(tiles.material.uniforms,{
  grit:{value:materials.stone.map},clock:{value:0},latch:{value:0}
 })
 tiles.material.vertexShader=`
   varying vec2 tile;
   varying vec4 reflected;
   uniform mat4 textureMatrix;
   void main(){
     reflected=textureMatrix*vec4(position,1.);
     tile=position.xy;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`
 tiles.material.fragmentShader=`
  varying vec2 tile; varying vec4 reflected;
  uniform sampler2D grit,tDiffuse;
  uniform float clock,latch;
  float sqrDistance(float x){return x*x;}
  void main(){
    vec2 uv=tile/vec2(.84,1.14);
    float r=length(tile),a=atan(tile.x,tile.y);
    vec2 id=floor(uv);
    float seed=fract(sin(dot(id,vec2(17.2,72.29)))*347.773);
    vec3 rock=texture2D(grit,tile*.137+seed*.63).rgb;
    float mark=texture2D(grit,tile*.06).r;
    float nick=texture2D(grit,tile*1.824).g;
    vec2 edge=abs(fract(uv)-.5);
    float mortar=smoothstep(.481,.498,max(edge.x,edge.y)+.013*(nick-.5));
    float wet=smoothstep(.28,.61,mark+.17*(rock.r-.5)-.095*seed);
    float drain=1.-smoothstep(2.26,2.29,r);
    vec2 q=reflected.xy/reflected.w;
    float splash=0.;
    for(int i=0;i<3;i++){
      vec2 drop=i==0?vec2(1.6,-2.3):i==1?vec2(-2.46,-1.66):vec2(-3.2,1.93);
      float travel=fract(clock*.64+.337*float(i))*1.32-length(tile-drop);
      splash+=sin(89.*travel)*exp(-abs(travel)*10.);
    }
    q+=(rock.rg-.5)*(.007-.005*wet)+.004*splash;
    vec3 mirror=texture2D(tDiffuse,q).rgb*.4;
    for(int j=0;j<6;j++){
       vec2 s=vec2(cos(float(j)*1.047),sin(float(j)*1.047));
       mirror+=texture2D(tDiffuse,q+(.0071-.0062*wet)*s).rgb*.1;
    }
    vec3 stone=vec3(.065,.078,.092)*rock*(.69+.51*seed)*(.67+.63*nick);
    float crossLight=exp(-.24*sqrDistance(tile.y+.46*tile.x+.73));
    float bars=.39+.61*smoothstep(.045,.145,abs(sin(3.31*(tile.y+.46*tile.x))));
    stone+=vec3(.13,.153,.181)*crossLight*bars*rock;
    stone=(stone+mirror*(.066+.61*wet))*(1.-.77*mortar);
    float ribs=abs(fract(36.*a/3.14159265+.5)-.5);
    float metal=1.-smoothstep(.108,.155,ribs);
    metal=max(metal,1.-smoothstep(.014,.026,abs(r-2.05)));
    metal=max(metal,smoothstep(2.195,2.22,r)+1.-smoothstep(1.54,1.58,r));
    vec3 iron=vec3(.094,.075,.045)*rock*(.68+.45*nick)+mirror*.38;
    gl_FragColor=vec4(mix(stone,mix(vec3(.002,.004,.005),iron,min(1.,metal)),drain),1.);
  }`
 scene.add(tiles)
 const lining=materials.dark.clone()
 lining.map=materials.stone.map.clone();lining.map.repeat.set(2,6);lining.map.needsUpdate=true
 lining.side=T.BackSide
 const pit=new T.Mesh(new T.CylinderGeometry(1.46,1.34,23,72,1,true),lining)
 pit.position.y=-11.5;scene.add(pit)
 const rim=new T.MeshStandardMaterial({color:0x403926,metalness:.63,roughness:.47})
 for(let j=0;j<13;j++){
  const ring=new T.Mesh(new T.TorusGeometry(1.45-j*.009,.064,8,64),rim)
  ring.position.y=-.19-j*1.57;ring.rotation.x=-Math.PI/2;scene.add(ring)
 }
 const black=new T.Mesh(new T.CircleGeometry(1.5,48),new T.MeshBasicMaterial({color:0x010407}))
 black.rotation.x=-Math.PI*.5;black.position.y=-22.8;scene.add(black)
 const well=new T.PointLight(0x54b29b,0,7,1.68)
 well.position.set(.6,-1.96,-.2);scene.add(well)
 const key=new T.PointLight(0xb8d3ee,33,13,1.83)
 key.position.set(-4.4,5.4,-3.9);scene.add(key)
 const fill=new T.PointLight(0xf0c88f,12,9.6,1.95)
 fill.position.set(2.5,3.12,4.1);scene.add(fill)
 barriers.push((x,z)=>Math.abs(x)+Math.abs(z)>10.72||Math.hypot(x,z)<(ctx.open>=1?1.48:1.81))
 ctx.open=0;ctx.turnTap=()=>{ctx.turning=true}
 updates.push((t,dt)=>{
  if(ctx.filmTime!=null)ctx.open=T.MathUtils.clamp((ctx.filmTime-.62)/2.88,0,1)
  else if(ctx.turning)ctx.open=Math.min(1,ctx.open+dt/3)
  sink(ctx.open)
  well.intensity=22*T.MathUtils.smoothstep(ctx.open,.21,.87)
  tiles.material.uniforms.clock.value=t
 })
}
