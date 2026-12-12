import {ensemble} from './gathering.js'

// The wardrobe is lofted one part at a time. Tag whole connected pieces so
// the sleeve and fingers never pull a neighbouring fold of the robe along.
function rig(T,geometry){
 const p=geometry.attributes.position,edges=geometry.index.array
 const links=Int32Array.from({length:p.count},(_,i)=>i)
 const root=i=>{while(i!==links[i])i=links[i];return i}
 for(let j=0;j<edges.length;j+=3){
  const r=root(edges[j])
  links[root(edges[j+1])]=r;links[root(edges[j+2])]=r
 }
 const pieces=new Map()
 for(let i=0;i<p.count;i++){
  const key=root(i),part=pieces.get(key)??{lo:10,hi:-10,x:0,n:0}
  part.lo=Math.min(part.lo,p.getY(i));part.hi=Math.max(part.hi,p.getY(i))
  part.x+=p.getX(i);part.n++
  pieces.set(key,part)
 }
 const weights=new Float32Array(3*p.count)
 for(let i=0;i<p.count;i++){
  const {lo,hi,x,n}=pieces.get(root(i))
  if(hi<.6)weights[i*3]=Math.sign(x)
  else if(lo<.37)weights[i*3+1]=1
  else if(lo<1.04&&Math.abs(x/n)>.145)weights[i*3+2]=Math.sign(x)
 }
 geometry.setAttribute('limbs',new T.BufferAttribute(weights,3))
}

const walkShader=`
 vec3 p=position,n=normal;
 float hip=smoothstep(.13,.84,p.y);
 float chest=smoothstep(.8,1.44,p.y);
 float side=limbs.x;
 vec4 shoe=side<0.?leftStep:rightStep;
 float sway=motion.x, bounce=motion.y, swing=motion.z, pace=motion.w;
 if(side!=0.){
   // A planted sole has constant world speed relative to the advancing hip.
   float shin=smoothstep(.108,.52,p.y);
   float ankle=shoe.z*(1.-shin);
   mat2 tiltAnkle=mat2(cos(ankle),sin(ankle),-sin(ankle),cos(ankle));
   p.yz=tiltAnkle*(p.yz-vec2(.061,-.038))+vec2(.061,-.038);
   n.yz=tiltAnkle*n.yz;
   p.z+=mix(shoe.x,shoe.x*.41-shoe.w,shin);
   p.y+=shoe.y*(1.-.53*shin);
 }else if(limbs.y>0.){
   float hem=1.-smoothstep(.11,.86,p.y);
   float w=smoothstep(-.125,.125,p.x);
   vec4 leg=mix(leftStep,rightStep,w);
   // Carry the cloth across the knee without gluing its edge to either shoe.
   p.z+=hem*(.62*leg.x-leg.w+.056*pace+sign(p.z)*(.113*abs(swing)+.065*pace));
   p.y+=hem*(.49*leg.y+.022*pace*sin(5.*seconds+p.x*17.+p.z*4.+identity.x));
   p.x+=hem*(.025*sin(4.*seconds+p.z*16.+identity.x)*pace+.029*sway);
 }else if(limbs.z!=0.){
   float a=-limbs.z*swing*(.273+.035*limbs.z*cos(identity.x));
   float elbow=(.116+.056*limbs.z*swing)*pace*(1.-smoothstep(1.,1.13,p.y));
   mat2 hinge=mat2(cos(elbow),sin(elbow),-sin(elbow),cos(elbow));
   mat2 arm=mat2(cos(a),sin(a),-sin(a),cos(a));
   p.yz=hinge*(p.yz-vec2(1.08,0.))+vec2(1.08,0.);
   p.yz=arm*(p.yz-vec2(1.38,-.021))+vec2(1.38,-.021);
   n.yz=arm*hinge*n.yz;
 }
 // Rotate the head as one unit about the neck. A little of the turn is
 // transmitted through the shoulders even if the walker has stopped.
 if(traits.y>.5){
   mat2 nod=mat2(cos(gaze.y),sin(gaze.y),-sin(gaze.y),cos(gaze.y));
   p.yz=nod*(p.yz-vec2(1.493,-.033))+vec2(1.493,-.033);
   n.yz=nod*n.yz;
 }
 float twist=swing*(.069*chest-.027*hip)*(1.-.61*traits.y)
            +gaze.x*mix(.156*chest,1.,traits.y);
 mat2 shoulder=mat2(cos(twist),-sin(twist),sin(twist),cos(twist));
 p.xz=shoulder*p.xz;
 n.xz=shoulder*n.xz;
 p.x+=sway*hip-gaze.z*chest;
 p.y+=bounce*hip;
 p.z-=pace*chest*.033;
`

// q=0 is heel strike. During stance the shoe slides back exactly as far
// as the centre of mass travels. A cycloid carries it through toe-off.
function step(out,q,stride,amount){
 const contact=.56,u=Math.max(0,(q-contact)/(1-contact))
 const lift=Math.sin(Math.PI*u)
 out.set(
  (q-.5*contact-u+Math.sin(2*Math.PI*u)/(2*Math.PI))*stride*amount,
  lift*.116*amount,-Math.sin(Math.PI*2*u)*.267*amount,lift*.132*amount
 )
}

// A layered wool wrap tucked over the collar. Stitch it into the existing
// mesh to keep its motion, light and draw call shared with the coat.
function scarf(T,g,seed){
 const extra={position:[],dye:[],traits:[],face:[]}
 const start=g.attributes.position.count,index=Array.from(g.index.array)
 const base=new T.Color([0x792b31,0x16473b,0x344066,0x87672c][Math.abs(Math.floor(seed))%4])
 const trim=new T.Color(seed%2?0x9b9a84:0xad8543)
 const rows=[[1.384,.131],[1.391,.143],[1.399,.144],[1.402,.143],[1.408,.144],
  [1.422,.143],[1.433,.126],[1.445,.136],[1.479,.123],[1.485,.091]]
 rows.forEach(([y,r],j)=>{
  for(let i=0;i<32;i++){
   const a=i*PI/16,k=r+.005*cos(a*6.+j*.22+seed)
   const c=j===2||j===3?trim:base
   const v=(.8+.16*sin(8*a+j*.71)+.06*cos(a*13))*(j===6?.47:1)
   extra.position.push(k*sin(a),y+.013*sin(a+seed)+.013*cos(a),k*.94*cos(a)-.042)
   extra.dye.push(c.r*v,c.g*v,c.b*v)
   extra.traits.push(0,0,0);extra.face.push(0,0,0)
   if(j){
    const l=start+(j-1)*32+i,r=start+(j-1)*32+(i+1)%32
    index.push(l,r,l+32,r,r+32,l+32)
   }
  }
 })
 for(const [key,more] of Object.entries(extra)){
  const original=g.attributes[key].array,arr=new Float32Array(original.length+more.length)
  arr.set(original);arr.set(more,original.length)
  g.setAttribute(key,new T.BufferAttribute(arr,3))
 }
 g.setIndex(index);g.deleteAttribute('normal');g.computeVertexNormals()
}

function dress(T,group,seconds,seed,winter,legs,body,gaze){
 ensemble(T,group,seconds,[{x:0,y:0,z:0,turn:0,h:1.728,width:1,seed}])
 for(const m of group.children){
  const mat=m.material
  if(!m.geometry.attributes.traits){
   // The soft occlusion under each sole advances with the foot.
   Object.assign(mat.uniforms,legs)
   mat.fragmentShader='uniform vec4 leftStep,rightStep;\n'+mat.fragmentShader.replace(
    'vec2 feet=vec2(abs(q.x)-.212,q.y-.091);',
    'vec4 sole=q.x<0.?leftStep:rightStep; vec2 feet=vec2(abs(q.x)-.212,q.y-.14+1.78*sole.x);'
   ).replace('.39*exp(-44.', '.39*(1.-6.*sole.y)*exp(-44.')
   continue
  }
  if(winter)scarf(T,m.geometry,seed)
  rig(T,m.geometry)
  Object.assign(mat.uniforms,legs,{motion:body,gaze})
  mat.vertexShader='attribute vec3 limbs; uniform vec4 leftStep,rightStep,motion; uniform vec3 gaze;\n'+mat.vertexShader
    .replace('vec3 p=position,n=normal;',walkShader)
    .replace('float turn=traits.y*(', 'float turn=traits.y*.26*(')
    .replace('hallP=pos.xyz;','hallP=(modelMatrix*pos).xyz;')
    .replace('normalize(mat3(instanceMatrix)*n)','normalize(mat3(modelMatrix*instanceMatrix)*n)')
  // Lighting varies by actual position as they pass each bank of windows.
  mat.uniforms.origin={value:new T.Vector3()}
  mat.fragmentShader=mat.fragmentShader
   .replace('max(0.,-hallP.x/9.)','clamp(-hallP.x/9.,0.,1.)')
   .replace('8.75*sign(hallP.x)','3.54*sign(hallP.x)')
  if(winter){
   mat.fragmentShader=mat.fragmentShader
    .replace('vec3 pigment=surface;',`
      vec3 pigment=surface;
      float dusting=smoothstep(.51,.95,n.y)*smoothstep(1.28,1.48,localP.y)*(1.-step(.1,portrait.z));
      pigment+=vec3(.19,.24,.29)*dusting*smoothstep(.81,.995,weave);
    `)
    .replace('vec3 c=pigment*diffuse', 'vec3 c=pigment*(.76*diffuse+vec3(.17,.22,.27))')
  }
 }
}

const fract=x=>x-Math.floor(x)
const {sin,cos,PI,min,max}=Math
// Waypoints are at sole height. A route turns back at the ends unless loop
// is set. Offset is measured in route lengths, speed in metres per second.
// A custom sample(t,group) owns positioning, visibility and heading, and
// returns cumulative distance in metres, gait weight and optional look yaw.
export function walkers(ctx,paths,{winter=false,parent=ctx.scene}={}){
 const {THREE:T}=ctx
 const crowd=new T.Group()
 crowd.name=winter?'On the snowy road':'Between lessons'
 parent.add(crowd)
 const seconds={value:0},front=new T.Vector3(),back=new T.Vector3()
 const actors=paths.map((path,index)=>{
  const {points,speed=1.25,loop=false,offset=0,scale=1,reverse=false,seed=index+1}=path
  const route=path.sample?null:new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)),loop,'centripetal')
  const length=max(.001,route?.getLength()??1)
  const pace=Math.abs(speed),stride=(winter?1.16:1.29)*scale*(1+.058*sin(seed*5.93))
  const group=new T.Group()
  const legs={leftStep:{value:new T.Vector4()},rightStep:{value:new T.Vector4()}},body={value:new T.Vector4()}
  const gaze={value:new T.Vector3()}
  dress(T,group,seconds,seed,winter,legs,body,gaze)
  group.scale.setScalar(scale)
  crowd.add(group)
  // Accelerate and stop over a short distance, pause to turn on the spot.
  const ramp=min(.54*pace,length*.42),turn=.93*pace
  const travel=length+ramp,period=travel+turn
  const ease=d=>d<ramp*.5?Math.sqrt(2*d*ramp):d+ramp*.5
  const begin=fract(offset)*length
  const start=(begin>length*.5?travel-ease(length-begin):ease(begin))+Math.floor(offset)*period
  const lookAhead=min(.055,.27/length)
  function tangent(p){
   route.getPointAt(loop?fract(p+lookAhead):min(1,p+lookAhead),front)
   route.getPointAt(loop?fract(p-lookAhead):max(0,p-lookAhead),back)
   return Math.atan2(back.x-front.x,back.z-front.z)
  }
  const beat=seed*2.851,rate=.82+.18*sin(seed),direction=reverse?-1:1
  const swingScale=.89+.14*cos(seed*1.73)
  const swayScale=.022+.004*sin(seed*1.15)
  function animate(t,distance,amount,look=0){
   const phase=distance/stride
   const q=fract(phase+seed*.61803399),angle=q*PI*2
   step(legs.leftStep.value,q,stride/scale,amount)
   step(legs.rightStep.value,fract(q+.5),stride/scale,amount)
   const swing=-cos(angle-.21+.07*sin(t*.92+beat))*amount*swingScale
   const sway=-swayScale*sin(angle)*amount
   body.value.set(sway,-.016*cos(2*angle)*amount,swing,amount)
   // Brief glances alternate between the path, a companion and the floor.
   // Avoid looking away when the route itself demands a sharp change.
   const interest=sin(t*rate+beat+.61*sin(.42*t+seed))
   const glance=T.MathUtils.smoothstep(interest,.58,.94)*sin(beat+.42*t)
   const anticipatory=T.MathUtils.clamp(look,-.59,.59)
   const yaw=anticipatory+(.37-.55*Math.abs(anticipatory))*glance
   const pitch=.017*sin(2*angle-.54)*amount+.027*sin(1.3*t+seed)
      -.117*T.MathUtils.smoothstep(-interest,.5,1)
   gaze.value.set(yaw,pitch,anticipatory*.07*amount)
  }
  return t=>{
   if(path.sample){
    const {distance,amount,look}=path.sample(t,group)
    animate(t,distance,amount,look)
    return
   }
   // Modulate distance itself so footfalls and root travel stay in sync.
   // Bounded displacement preserves the initial blocking and average speed.
   const elapsed=t+.051*(sin(t*rate+beat)-sin(beat))
      +.012*(sin(2.48*t+seed)-sin(seed))
   let distance,amount=pace>0?1:0,heading=reverse?PI:0,progress,travelled,look=0
   let ahead=direction
   if(loop){
    travelled=elapsed*pace
    distance=offset*length+direction*travelled
    progress=fract(distance/length)
   }else{
    const clock=start+direction*pace*elapsed
    const lap=Math.floor(clock/period),s=clock-lap*period
    const extent=min(s,travel-s)
    if(ramp>0)amount=T.MathUtils.smoothstep(extent,0,ramp)
    distance=s>=travel?length:s<ramp?s*s/(2*ramp):
       s>travel-ramp?length-(travel-s)**2/(2*ramp):s-.5*ramp
    progress=(lap%2===0?distance:length-distance)/length
    const eased=T.MathUtils.smoothstep(s,travel,period)
    heading+=PI*(lap+eased)
    ahead*=lap%2===0?1:-1
    travelled=(lap*length+distance)*direction
    if(turn>0){
     // For reverse motion, the opposite end of the pause comes first.
     const lead=reverse&&s<travel*.5?s+period:s
     look=.57*(T.MathUtils.smoothstep(lead+direction*.41*turn,travel,period)
               -T.MathUtils.smoothstep(lead,travel,period))
    }
   }
   route.getPointAt(progress,group.position)
   const bearing=tangent(progress)
   group.rotation.y=bearing+heading
   if(amount>0){
    const p=progress+ahead*min(.18,.68*pace/length)
    const bend=tangent(loop?fract(p):T.MathUtils.clamp(p,0,1))-bearing
    look+=.65*amount*Math.atan2(sin(bend),cos(bend))
   }
   animate(t,travelled,amount,look)
  }
 })
 const tick=t=>{seconds.value=t;for(const advance of actors)advance(t)}
 tick(0)
 ctx.updates.push(tick)
 return crowd
}
