// A single indexed mesh for the other flyer. Model space faces -Z, with
// the origin at the seat. Colour and wind weights are baked into the lofts.
import {flyPath,flightDuration} from './flight.js'

export function build(ctx){
 const {THREE:T,scene,updates,camera}=ctx
 const {sin,cos,PI}=Math, tau=PI*2, vec=(...a)=>new T.Vector3(...a)
 let seed=72861
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const positions=[],colors=[],wind=[],indices=[]
 const vertex=(x,y,z,c,gain,w,phase,rim)=>{
  positions.push(x,y,z)
  colors.push(c.r*gain,c.g*gain,c.b*gain)
  wind.push(w,phase,rim)
 }
 function connect(n){
  const start=positions.length/3-n
  for(let j=0;j<n;j++){
   const a=start+j,b=start+(j+1)%n
   indices.push(a-n,b-n,a,a,b-n,b)
  }
 }
 // Parallel transport the radial frame along each taper to avoid twisting
 // the strands, sleeves and leggings when they bend through vertical.
 function tube(rows,color,n=10,flex=0,phase=0,rim=.035){
  const c=new T.Color(color),p=rows.map(r=>vec(...r.slice(0,3)))
  const d=vec(),u=vec(),v=vec()
  for(let i=0;i<p.length;i++){
   d.subVectors(p[Math.min(i+1,p.length-1)],p[Math.max(0,i-1)]).normalize()
   if(!i)u.copy(Math.abs(d.x)>.85?vec(0,1,0):vec(1,0,0))
   v.crossVectors(d,u).normalize()
   u.crossVectors(v,d)
   const [x,y,z,r,h=r,gain=1]=rows[i]
   const w=flex*(i/(p.length-1))**1.65
   for(let j=0;j<n;j++){
    const a=tau*j/n,b=r*cos(a),e=h*sin(a)
    vertex(x+u.x*b+v.x*e,y+u.y*b+v.y*e,z+u.z*b+v.z*e,c,gain,w,phase,rim)
   }
   if(i)connect(n)
  }
 }
 // Horizontal sections, bottom to top. Let the back of each garment billow
 // while the front stays close to the knees.
 function coat(rows,color,folds=0,flex=0){
  const c=new T.Color(color),n=48
  rows.forEach(([y,z,rx,rz,gain=1],i)=>{
   for(let j=0;j<n;j++){
    const a=tau*j/n,b=cos(a),s=-sin(a),k=i/(rows.length-1)
    const f=.58*sin(13*a+k)+.32*sin(8*a-3*k)+.22*sin(19*a+2*k)
    const r=1+folds*f*(1-.6*k)
    const flow=flex*(1-k)*(.52+.48*s)
    vertex(rx*r*b,y+flow*(.15+.06*sin(5*a)),z+rz*r*s,c,gain*(1+folds*f*1.8),flow,.6*b,.026)
   }
   if(i)connect(n)
  })
 }
 const wool=0x165054,lining=0x10232b,hide=0x3a2a27,gilt=0xc99c5b
 // Saddle, knees tucked under the chest, with turned leather boot cuffs.
 coat([[-.04,0,.06,.06],[.01,.01,.156,.154],[.125,.04,.19,.185],[.23,0,.168,.14]],0x303640,.035)
 for(const s of [-1,1]){
  const k=s*.215
  tube([[s*.11,.11,.08,.105],[s*.165,.066,-.13,.115],[k,-.09,-.306,.092],[k,-.155,-.324,.064],[k,-.187,-.309,.01]],0x414651,15)
  tube([[k,-.125,-.31,.07],[k,-.193,-.24,.072],[s*.17,-.322,.006,.067],[s*.16,-.423,.19,.046]],0x313641,14)
  tube([[k,-.23,-.126,.083],[k,-.248,-.094,.087],[k,-.259,-.08,.073],[s*.174,-.34,.067,.067],[s*.168,-.409,.201,.042],[s*.17,-.448,.207,.054],[s*.17,-.51,.213,.04]],hide,14)
  tube([[s*.17,-.511,.232,.003],[s*.17,-.489,.201,.06],[s*.17,-.478,.122,.057],[s*.17,-.505,.004,.05,.033],[s*.17,-.514,-.038,.006]],0x261e1e,14)
  tube([[k,-.23,-.129,.084],[k,-.235,-.12,.085]],0x886a4b,12)
 }
 coat([[.08,.035,.145,.14],[.142,.018,.188,.166],[.275,-.088,.154,.134],[.408,-.183,.202,.158],[.533,-.25,.224,.129],[.578,-.27,.126,.115]],wool,.065)
 // A turned hem and a short, flared storm cape over the fitted coat.
 coat([[.05,.041,.174,.18,.45],[.016,.1,.286,.285,.55],[.035,.106,.297,.294,.8],[.052,.104,.292,.29],[.127,.038,.243,.22],[.25,-.062,.16,.146]],wool,.085,.82)
 coat([[.12,-.006,.205,.198,.72],[.14,-.022,.207,.193],[.175,-.031,.195,.182]],hide,.018)
 coat([[.216,.018,.217,.216,.4],[.176,.092,.334,.312,.42],[.192,.09,.35,.32,.63],[.224,.073,.345,.318],[.332,-.07,.305,.254],[.493,-.187,.284,.205],[.584,-.238,.227,.162],[.62,-.261,.13,.129],[.624,-.27,.06,.075]],wool,.097,1.08)
 coat([[.531,-.251,.178,.141],[.615,-.27,.147,.145],[.65,-.276,.153,.129],[.657,-.28,.094,.09]],lining,.12)
 // Bent elbows and gauntlets, one hand further up the shaft.
 for(const s of [-1,1]){
  const z=-.694+s*.068
  tube([[s*.149,.478,-.228,.085],[s*.21,.484,-.269,.097],[s*.264,.353,-.346,.077],[s*.27,.274,-.385,.087],[s*.26,.237,-.405,.076],[s*.228,.211,-.453,.077],[s*.124,.097,z+.116,.052],[s*.082,.061,z+.063,.065]],wool,16)
  tube([[s*.119,.102,z+.108,.066],[s*.075,.065,z+.058,.058],[s*.033,.027,z,.041],[s*.003,.021,z-.02,.042],[s*-.022,.005,z-.03,.016]],hide,12)
  tube([[s*.111,.095,z+.102,.067],[s*.101,.088,z+.092,.064]],gilt)
 }
 // Neck, face in profile, wrapped crown, parted locks and flyaway strands.
 tube([[0,.555,-.283,.08],[0,.655,-.328,.074],[0,.708,-.357,.072]],0xb68c73,16)
 coat([[.61,-.416,.018,.031],[.65,-.389,.077,.088],[.725,-.367,.096,.115],[.799,-.358,.082,.088],[.82,-.356,.015,.04]],0xb68d78)
 coat([[.644,-.314,.081,.067],[.728,-.348,.11,.123],[.8,-.35,.108,.118],[.847,-.35,.076,.083],[.867,-.349,.006,.006]],0xb1a595,.032)
 const silver=[0xbeb09c,0xd8d1c1,0xeee8d5,0xaaa193,0xd4c7b8,0xf9eeda]
 for(let i=0;i<94;i++){
  const a=tau*rand(),x=cos(a),y=sin(a),length=.48+rand()*.369,phase=rand()*1.42-.7
  const rows=[],r=i<28?.016+rand()*.01:.002+rand()*.005
  for(let j=0;j<=10;j++){
   const f=j/10,arc=Math.min(1,f*2.55),streak=sin(phase*4+f*6)
   const spread=sin(arc*PI/2)
   rows.push([.018*f+x*(.1*spread+.059*f*f)+.043*f*streak,
    .853-.238*spread+.056*y*spread+.035*sin(f*7)+.09*phase*f+.097*f*f,
    -.41+length*f+.062*spread,r*(.96-f**4*.93),r*.68*(1-.97*f*f),.88+.17*y+.09*streak])
  }
  tube(rows,silver[Math.floor(rand()*silver.length)],i<28?7:4,1.05+rand()*.58,phase,.21)
 }
 // Crooked hazel handle with a hand-bound birch brush.
 tube([[0,.071,-1.24,.002],[0,.066,-1.219,.022],[0,.044,-1.087,.017],[0,.014,-.67,.022],[0,-.045,0,.03],[0,-.082,.42,.038],[0,-.146,.687,.066]],0x70432a,14)
 for(let i=0;i<102;i++){
  const a=tau*rand(),f=.056+rand()*.085,length=.53+rand()*.3,rows=[]
  const phase=rand()-.5
  for(let j=0;j<=8;j++){
   const t=j/8,r=(.052+(f-.052)*sin(t*2.23)+.01*sin(7*t+3*a))
   rows.push([cos(a+t*.42)*r+.026*phase*t,sin(a+t*.42)*r-.124-.253*t+.019*sin(t*6+5*a)*t,.504+t*length,.008*(1-.91*t*t)])
  }
  tube(rows,[0x624432,0x986f50,0x452f29,0x76513d,0x503830][i%5],4,.36,phase,.06)
 }
 for(let i=0;i<12;i++){
  const z=.455+i*.015,y=-.325*(z-.45)-.093,r=.051+.0028*i
  tube([[0,y,z,r],[0,y-.006,z+.018,r+.002]],i===0||i===9?gilt:i%2?0x543427:0x825237,16)
 }
 const geometry=new T.BufferGeometry()
 for(const [key,values] of [['position',positions],['color',colors],['wind',wind]])geometry.setAttribute(key,new T.Float32BufferAttribute(values,3))
 geometry.setIndex(indices);geometry.computeVertexNormals()
 const time={value:0},lean={value:0}
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.77})
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{outriderTime:time,outriderLean:lean})
  shader.vertexShader='attribute vec3 wind; uniform float outriderTime, outriderLean; varying float edgeGlow;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   edgeGlow=wind.z;
   float wave=outriderTime*10.3-position.z*9.+wind.y;
   transformed.x+=wind.x*(.04*sin(wave)+.012*sin(wave*2.28)+.119*outriderLean);
   transformed.y+=wind.x*(.027*cos(wave*.83)+.009*sin(wave*2.1+wind.y));
   transformed.x+=smoothstep(.23,.79,position.y)*(.019*sin(outriderTime*2.7)-.083*outriderLean);
  `)
  shader.fragmentShader='varying float edgeGlow;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float rimLight=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
   outgoingLight+=vec3(.69,.85,1.)*edgeGlow*(.09+rimLight*rimLight);
   #include <opaque_fragment>
  `)
 }
 const rider=new T.Mesh(geometry,material)
 rider.name='Outrider';rider.receiveShadow=true;rider.visible=false
 scene.add(rider)
 const probe=new T.PerspectiveCamera(),ahead=vec(),behind=vec(),forward=vec(),next=vec(),target=vec()
 const at=(seconds,out)=>{flyPath(seconds,probe);return out.copy(probe.position)}
 updates.push(()=>{
  rider.visible=!!ctx.riding&&!ctx.manual&&ctx.leadRider!==false
  if(!rider.visible)return
  const t=ctx.rideTime%flightDuration
  if(at(t,behind).distanceToSquared(camera.position)>.001){rider.visible=false;return}
  const speed=at(t+.06,ahead).distanceTo(behind)/.06
  // Close the gap coming up the viaduct. Travel time is derived from the
  // local speed, so both flyers pass through the same hoop and arch.
  const gap=7.8+1.04*sin(t*tau/15)-2.24*Math.exp(-(((t-110)/2.45)**2))
  const lead=t+gap/speed
  at(lead,rider.position)
  forward.subVectors(at(lead+.076,ahead),at(lead-.076,behind)).normalize()
  next.subVectors(at(lead+.48,ahead),rider.position).normalize()
  const bank=.77*Math.tanh((forward.z*next.x-forward.x*next.z)*3.5)
  rider.lookAt(target.copy(rider.position).sub(forward))
  rider.rotateZ(bank+.037*sin(t*3.2))
  rider.translateY(-.23+.046*cos(t*4.3))
  time.value=ctx.rideTime;lean.value=bank
 })
}
