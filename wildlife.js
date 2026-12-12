// Sweeping jackdaws with articulated wings circling above the towers.
export function build({scene,THREE:T,updates,atmosphere}){
 let seed=202720
 const random=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
 const n=34,profile=[]
 function tri(...p){profile.push(...p)}
 for(let s of [-1,1]){
  const a=[s*.055,.01,.17],b=[s*.36,.076,.149],c=[s*.49,.08,.11],
        d=[s*.81,.043,-.19],e=[s*.45,.056,-.125],f=[s*.055,.01,-.105]
  tri(a,b,f,b,e,f,b,c,e,c,d,e)
  tri([0,-.045,.38],a,[0,.09,.115],f,[0,-.032,-.35],[0,.09,.115],a,f,[0,.09,.115],
   [0,-.055,-.42],[s*.135,-.072,-.4],f,[0,-.055,-.42],f,[0,.03,-.055])
 }
 const birds=Array.from({length:n},(_,i)=>({phase:random()*10,span:.62+.65*random(),offset:random()*.56,r:random()*28,y:random()*9,group:i<12?0:i<21?1:2}))
 const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(n*profile.length*3),3).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',pos)
 const flock=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,color:0x191b23}))
 flock.frustumCulled=false;flock.name='Jackdaws';scene.add(flock)
 updates.push(t=>{
  let k=0
  birds.forEach(({phase,span,offset,r,y,group},i)=>{
   // A smaller group wheels low over the water. Its flight crosses the
   // moon at different depths on the way back towards the viaduct.
   const low=i>=27
   const rad=low?37+r*.44:[102,156,57][group]+r
   const a=low?.62+(t-3.76)*.214+offset:t*[.092,-.068,.119][group]+offset+[.46,4.57,1.27][group],f=group===1?-1:1
   const X=rad*Math.sin(a)+(low?94:group===2?-122:0),Z=rad*Math.cos(a)+(low?192:group===2?-130:0)
   const Y=low?13.3+y*.76+1.31*Math.cos(t*.56+phase):[91,114,62][group]+y+5*Math.sin(a*3.+phase*.33)+.5*Math.cos(t*.91+phase)
   const flap=Math.sin(t*(10+span)+phase)*(.48+.43*Math.cos(t*1.3+phase))+.15
   const roll=.2*Math.sin(t*.92+phase)+.145*f
   const ca=Math.cos(a)*f,sa=-Math.sin(a)*f
   for(const [x,y,z] of profile){
    const u=Math.abs(x),w=x*Math.cos(flap),h=y+u*Math.sin(flap)+roll*x-Math.max(0,u-.4)*.26*Math.sin(t*12+phase)
    pos.setXYZ(k++,X+span*(w*sa+z*ca),Y+h*span,Z+span*(-w*ca+z*sa))
   }
  })
  pos.needsUpdate=true
 })
 // Low translucent ribbons of mist drift against the dark pines and over water.
 const mist=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:atmosphere,
   vertexShader:`varying vec2 v; varying float id;varying float d;
   void main(){v=uv; id=float(gl_InstanceID);
    vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    d=-center.z; center.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
    gl_Position=projectionMatrix*center;}`,
   fragmentShader:`uniform sampler2D field;uniform float clock;uniform float night;
    varying vec2 v;varying float id;varying float d;
    float noise(vec2 p){vec2 f=fract(p);return texture2D(field,(floor(p)+.5+f*f*(3.-2.*f))/512.).g;}
    void main(){
      vec2 uv=v*vec2(8.,2.4)+vec2(id*42.-clock*.049,id*.53);
      float mass=noise(uv)*.5+noise(uv*2.4)*.29+noise(uv*5.9)*.13+noise(uv*14.)*.08;
      float alpha=pow(max(0.,1.-length(v*2.-1.)),1.7)*smoothstep(.24,.72,mass)*smoothstep(9.,52.,d)*(1.-smoothstep(280.,600.,d));
      gl_FragColor=vec4(mix(vec3(.59,.575,.585),vec3(.15,.21,.27),night),alpha*(id<26.?.18:.14+.25*night));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
 }),63)
 mist.renderOrder=2
 for(let i=0;i<mist.count;i++){
  const a=i/26*Math.PI*2,r=173+random()*104
  const [x,y,z,w,h]=i<26?[Math.sin(a)*r,28+random()*11,Math.cos(a)*r-129,120+random()*132,15+random()*26]:[random()*293-131,1.6+random()*3,107+random()*68,48+random()*85,6+random()*9]
  mist.setMatrixAt(i,new T.Matrix4().makeScale(w,h,1).setPosition(x,y,z))
 }
 mist.name='Drifting loch mist';scene.add(mist)
}
