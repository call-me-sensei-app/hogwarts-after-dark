import {height} from './terrain.js'

// The submerged shoreline continues the same height field as the dry land.
// The surface above these beds is the underside of the lake at sea level.
export function build(ctx){
 const {THREE:T,scene,updates}=ctx
 const bed=new T.Group()
 bed.name='Black Lake · submerged schist, pondweed and shoals'
 bed.visible=false
 scene.add(bed)
 let seed=32170549
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const {hypot,sin,cos,PI,abs}=Math
 const x0=-38,z0=137,tau=PI*2
 const timer={value:0},night={value:0},day={value:0}
 const mesh=(name,g,m)=>{
  const object=new T.Mesh(g,m)
  object.name=name;bed.add(object)
  return object
 }
 // Depth, extinction and drifting shafts are evaluated on the segment
 // between the wet surface in view and the eye, including the fish silhouettes.
 const light=`
   uniform float clock,night,day;
   varying vec3 p;
   float ripple(vec2 xy){
    vec2 q=vec2(dot(xy,vec2(.6,.8)),dot(xy,vec2(-.8,.6)));
    float t=clock*.62;
    q+=.26*vec2(sin(q.y*2.+t),cos(q.x*1.6-t));
    float caustic=.5+.5*sin(q.x*4.+cos(q.y*4.5+.9*t)+t)*cos(q.y*2.2-.5*t);
    float lace=.5+.5*cos(q.x*5.3-q.y*3.6+sin(q.y*3.+t));
    return pow(max(.0,1.-abs(caustic+.38*lace-.6)),12.);
   }
   vec3 medium(vec3 pigment){
    vec3 ray=p-cameraPosition;
    float dist=length(ray);
    vec3 d=ray/max(.01,dist);
    float power=1.0-.64*night+.22*day;
    vec3 source=normalize(vec3(-.36,.88,-.28));
    float forward=pow(max(0.,dot(source,d)),7.);
    float path=min(37.,dist);
    vec3 dt=d*path/8.;
    vec3 q=cameraPosition+dt*.52;
    float haze=0.;
    for(int k=0;k<8;k++){
      vec2 uv=q.xz-q.y*source.xz/source.y;
      float thread=.5+.5*cos(uv.x*1.03+uv.y*.8+sin(uv.y*.63+clock*.13)+clock*.23);
      haze+=pow(thread,4.)*exp(min(0.,q.y*.16));
      q+=dt;
    }
    vec3 atten=exp(-dist*vec3(.177,.093,.079));
    vec3 water=mix(vec3(.013,.127,.131),vec3(.089,.398,.36),smoothstep(-.24,1.,d.y));
    water*=.64+haze*(.24+.68*forward)+.65*forward;
    return (atten*pigment+water*(1.-atten))*power;
   }
 `
 const mat=(body,colour,params={})=>new T.ShaderMaterial({
   side:T.DoubleSide,
   uniforms:{clock:timer,night,day},
   vertexShader:`uniform float clock;varying vec3 p,vN;varying vec2 v;
    ${body}
    void main(){
     v=uv;
     vec3 q=position;
     deform(q);
     vN=normal;
     p=(modelMatrix*vec4(q,1.)).xyz;
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
   fragmentShader:light+`
    varying vec3 vN;varying vec2 v;
    void main(){
     float depth=clamp(exp(.10*p.y),.19,1.);
     vec2 uv=p.xz+p.y*vec2(.409,.318);
     float bands=ripple(uv);
     float alpha=1.;
     vec3 col;
     ${colour}
     gl_FragColor=vec4(medium(col),alpha);
    }`,
   ...params
 })
 const layer=mat('void deform(inout vec3 q){}',`
    vec3 n=normalize(cross(dFdx(p),dFdy(p)));
    float incidence=max(0.,dot(n,normalize(vec3(-.38,1.,-.33))));
    float strata=p.y+.21*p.x-.084*p.z;
    float fissure=.77+.19*sin(38.*strata+sin(p.x*5.5)+.64*cos(p.z*3.91))+.04*sin(139.*strata);
    float mica=fract(sin(dot(floor(p*65.),vec3(.73,2.83,4.99)))*718.531);
    vec3 stone=mix(vec3(.049,.094,.099),vec3(.132,.217,.142),pow(max(.0,n.y),3.));
    col=stone*depth*(.13+incidence*(.61+1.7*bands))*fissure*(.84+.27*mica);
 `)
 // Surface normals collect the fine ripples on top of the slow swell.
 // Transparent near vertical incidence, reflective outside Snell's window.
 const underside=mat(`void deform(inout vec3 q){
    q.y+=.042*sin(q.x*1.17+q.z*.45+clock*.93)+.023*cos(q.z*1.7-q.x*.37-clock*1.16);
   }`,`
    vec2 r=vec2(sin(p.x*1.4+p.z*.27+clock*.83)+.37*sin(p.x*5.1+p.z*4.1+clock),
      cos(p.z*1.81-p.x*.21-clock*1.17)+.43*sin(p.x*4.7-p.z*3.83-clock));
    vec3 d=normalize(p-cameraPosition),n=normalize(vec3(r.x*.093,1.,r.y*.084));
    float transmission=smoothstep(.624,.701,dot(n,d));
    float silver=pow(max(.0,dot(reflect(d,n),normalize(vec3(-.34,-.91,-.2)))),25.);
    col=vec3(.021,.119,.115)*(1.+bands*.9)+vec3(.41,1.06,.88)*transmission*(1.+.7*bands)+silver*vec3(.11,.27,.25);
   `)
 function grid(n,span,top){
   const geo=new T.PlaneGeometry(span,span,n,n).rotateX(-PI/2)
   const b=geo.attributes.position
   for(let i=0;i<b.count;i++){
     const x=b.getX(i)+x0,z=b.getZ(i)+z0
     b.setXYZ(i,x,top?0:Math.min(-2.91,height(x,z)),z)
   }
   geo.computeVertexNormals()
   return geo
 }
 mesh('Basin · silt and ancient rock',grid(70,128,false),layer)
 // Stop nearly horizontal rays in optically deep water, before they can
 // escape past the edge of the bed and show the sky below the waterline.
 const murk=new T.CylinderGeometry(55,55,24,72,1,true).translate(x0,-8,z0)
 mesh('Lake · extinction boundary',murk,mat('void deform(inout vec3 q){}','col=vec3(0.);'))
 mesh('Black Lake · water underside',grid(82,125,true),underside)
 // Clusters of faulted stones follow the slope just outside the tower.
 const rocks=[],tex=[]
 const stone=new T.DodecahedronGeometry(1,0)
 const verts=stone.attributes.position
 for(let i=0;i<270;i++){
   const a=tau*rand(),r=13+rand()*18
   const x=x0+r*sin(a),z=z0+r*cos(a),y=height(x,z)
   if(Math.max(abs(x-x0),abs(z-z0))<11)continue
   const w=.26+rand()**3*2.27,h=w*(.42+.41*rand()),d=w*(.55+.35*rand())
   for(let j=0;j<verts.count;j++){
     const X=verts.getX(j)*w,Z=verts.getZ(j)*d
     const Y=verts.getY(j)*h-X*.29+Z*.13+.12*w*sin(X*4.2+Z*2.)
     rocks.push(x+X,y+Y,z+Z);tex.push(X,Z)
   }
 }
 stone.dispose()
 function geometry(points,uv,index){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(points,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   if(index)g.setIndex(index)
   g.computeVertexNormals()
   return g
 }
 mesh('Veined schist',geometry(rocks,tex),layer)
 // Leaves hug a common flexible stipe. Deform them in world coordinates so
 // every branch shares its parent's phase at the attachment point.
 const points=[],uvs=[],idx=[],mobility=[]
 function strip(count,fn){
   for(let k=0;k<=count;k++){
     const i=points.length/3,t=k/count
     for(let s of [-1,1]){
       const [x,y,z,u,v,g]=fn(t,s)
       points.push(x,y,z);uvs.push(u,v);mobility.push(g)
     }
     if(k)idx.push(i-2,i-1,i,i,i-1,i+1)
   }
 }
 function stipe(x,z,heightAboveBed){
   const y=height(x,z)-.38
   const h=Math.min(heightAboveBed,-.46-y)
   const angle=tau*rand(),phase=tau*rand()
   const axis=t=>{
     const offset=.22*t*sin(t*8+phase)
     return [x+offset+.37*t*t*cos(angle),y+t*h,z+.31*t*cos(phase+t*3.7)+offset*.69]
   }
   for(const face of [0,PI/2])strip(15,(t,s)=>{
     const [X,Y,Z]=axis(t),w=(.016-.011*t)*s
     return [X+w*cos(angle+face),Y,Z+w*sin(angle+face),.5+s*.09,t,t]
   })
   const leaves=Math.ceil(h*1.69)
   for(let i=0;i<leaves;i++){
     const a=angle+i*2.4,base=.083+.851*(i+rand()*.42)/leaves
     const [X,Y,Z]=axis(base)
     const l=.46+.55*rand(),turn=rand()*3-1.5,W=.047+.062*rand()
     strip(7,(t,s)=>{
       const w=s*W*(.018+sin(PI*t)**.67)*(.88+.13*cos(t*23.))
       const reach=l*(.56*t+.15*sin(t*PI)),bend=.16*sin(t*4)*t+w*cos(turn*t)
       return [X+cos(a)*reach-sin(a)*bend,Y+l*t*(.93-.25*t)+w*sin(turn*t),
        Z+sin(a)*reach+cos(a)*bend,.5+s*.5,t,base+.13*t]
     })
   }
 }
 for(let i=0;i<74;i++){
   const a=i*tau/74+.045*rand(),r=12.35+rand()**1.24*14
   const x=x0+r*cos(a),z=z0+r*sin(a)
   if(Math.max(abs(x-x0),abs(z-z0))<10.95)continue
   const high=rand()<.63?5.4+5.47*rand():1.5+3.8*rand()
   for(let j=0;j<5;j++)stipe(x+(rand()-.5)*1.12,z+(rand()-.5)*1.12,high*(.61+.4*rand()))
 }
 // Higher stalks by the stone footings reach the upper window lights.
 for(const sign of [-1,1])for(let j=-6;j<=6;j++){
   const x=x0+sign*(11.6+rand()*2.7),z=z0+j*1.68
   stipe(x,z,10+rand()*2.2)
   stipe(x+.36,z+.2,6.3+rand()*3.9)
 }
 const plants=geometry(points,uvs,idx)
 plants.setAttribute('flex',new T.Float32BufferAttribute(mobility,1))
 mesh('Pondweed · waving fronds',plants,mat(`
   attribute float flex;
   void deform(inout vec3 q){
     float surge=clock*.47+q.x*.18+q.z*.15;
     q.x+=flex*(.37*sin(surge+q.y*.48)+.096*sin(surge*2.3+q.y*1.93));
     q.z+=flex*.206*sin(q.y*.61+surge*.85);
   }`,`
    vec3 n=normalize(vN);
    float leaf=.65+.35*sin(v.y*3.14159);
    float rib=exp(-42.*abs(v.x-.5));
    float edge=pow(abs(v.x*2.-1.),6.);
    float lit=.18+.63*abs(dot(n,normalize(vec3(-.38,1.,-.33))))+.78*bands;
    col=mix(vec3(.011,.067,.044),vec3(.117,.234,.103),leaf*.86)*lit*depth*(1.+rib+edge);
   `))
 // Streamlined trout. A travelling wave increases in amplitude from the
 // head to the fork of the tail. Each shoal follows an elliptical course.
 const school=mat(`void deform(inout vec3 q){
    float t=clamp(.42-q.x,0.,1.2);
    q.z+=.157*t*t*sin(7.7*clock-6.1*t+.41*modelMatrix[3].x+.62*modelMatrix[3].z);
   }`,`
    float glint=pow(max(.0,1.-abs(dot(normalize(vN),normalize(cameraPosition-p)))),3.);
    float side=smoothstep(.1,.85,v.y);
    col=depth*(vec3(.008,.027,.029)+vec3(.143,.209,.183)*side*(.31+bands+glint));
   `)
 const body=[],skin=[],faces=[]
 const shape=[[.45,.014,.013],[.34,.097,.069],[.12,.143,.103],[-.11,.119,.076],[-.3,.067,.044],[-.415,.033,.021]]
 for(const [i,[x,h,r]] of shape.entries()){
   for(let j=0;j<8;j++){
     const a=tau*j/8,k=body.length/3
     body.push(x,sin(a)*h,cos(a)*r);skin.push(.5-x,.5-.46*sin(a))
     const n=j===7?k-7:k+1
     if(i)faces.push(k-8,n-8,k,k,n-8,n)
   }
 }
 function fin(...p){
   const base=body.length/3
   for(const q of p){body.push(...q);skin.push(.5-q[0],.03)}
   for(let i=2;i<p.length;i++)faces.push(base,base+i-1,base+i)
 }
 for(let s of [-1,1]){
   fin([-.39,.032*s,0],[-.609,.164*s,0],[-.548,0,0],[-.39,-.02*s,0])
   fin([.168,-.004,.078*s],[.012,-.154,.178*s],[-.055,-.133,.114*s],[.078,-.029,.086*s])
 }
 fin([.084,.128,0],[-.082,.233,0],[-.194,.092,0])
 fin([-.146,-.075,0],[-.262,-.15,0],[-.242,-.064,0])
 const trout=geometry(body,skin,faces)
 const swimmers=[]
 for(let i=0;i<4;i++){
   const sign=i%2?1:-1,depth=[-3.11,-5.47,-4.35,-2.46][i],r=[16.86,19.5,22.73,15.24][i]
   for(let j=0;j<[11,7,15,5][i];j++){
     const obj=mesh('Loch trout',trout,school)
     obj.scale.setScalar(.37+rand()*.48)
     swimmers.push({obj,b:i*PI/2+(rand()-.5)*.85,r:r+rand()*1.7,h:depth+rand()*.91,sign,phase:rand()*tau,speed:(.77+i*.086)*sign/r})
   }
 }
 for(let i=0;i<8;i++){
   const obj=mesh('Brown trout',trout,school)
   obj.scale.setScalar(.76+rand()*.4)
   swimmers.push({obj,b:tau*i/8,r:14.27+rand()*.52,h:-4.87+rand()*1.16,sign:1,phase:rand()*tau,speed:.062})
 }
 const silt=[]
 for(let i=0;i<5600;i++){
   const x=(rand()-.5)*55,z=(rand()-.5)*55
   if(Math.max(abs(x),abs(z))<10)continue
   silt.push(x+x0,-.44-10*rand(),z+z0)
 }
 const drift=new T.BufferGeometry()
 drift.setAttribute('position',new T.Float32BufferAttribute(silt,3))
 const dust=new T.Points(drift,new T.ShaderMaterial({
   uniforms:{clock:timer},blending:T.AdditiveBlending,depthWrite:false,transparent:true,
   vertexShader:`uniform float clock;varying float trans;
   void main(){
    vec3 q=position;
    q.x+=.46*sin(q.z+clock*.31);q.z+=.32*cos(q.y+clock*.184);q.y+=.23*sin(q.x*.8+clock*.55);
    gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
    trans=exp(-.095*gl_Position.w)*(.4+.39*sin(q.y+clock*.92));
    gl_PointSize=clamp((9.+5.*sin(q.z*97.))/gl_Position.w,1.,4.);
   }`,
   fragmentShader:`varying float trans;void main(){
    gl_FragColor=vec4(.4,.89,.83,trans*(1.-smoothstep(.04,.5,length(gl_PointCoord-.5))));
   }`
 }))
 bed.add(dust)
 updates.push((time,dt,cam)=>{
   bed.visible=cam.position.y<0
   if(!bed.visible)return
   timer.value=time
   night.value=ctx.atmosphere?.night?.value??0
   day.value=ctx.atmosphere?.day?.value??0
   for(const {obj,b,r,h,sign,phase,speed} of swimmers){
     const a=b+time*speed
     obj.position.set(x0+r*sin(a),h+.23*sin(time*.39+phase),z0+r*cos(a))
     obj.rotation.y=a+(sign<0?PI:0)
     obj.rotation.z=.08*cos(time*.39+phase)
   }
 })
}
