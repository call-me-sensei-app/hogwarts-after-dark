// Evergreen ivy on mortar joints, hart's-tongue ferns and grass on ledges.
// Eight sprays and four upright plants share one cutout atlas.
function leaves(T,rnd){
 const c=document.createElement('canvas');c.width=1024;c.height=1536
 const g=c.getContext('2d'),{sin,cos}=Math
 function stroke(x,y,u,v,w,col){
  g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
 }
 function lobe(x,y,w,h,r,old){
  g.save();g.translate(x,y);g.rotate(r);g.scale(w,h)
  const outline=[[0,.085],[-.57,-.12],[-.49,.105],[-.98,.37],[-.53,.47],[-.57,.66],[-.26,.63],[.02,1.09],[.22,.66],[.49,.61],[.59,.46],[.9,.32],[.49,.18],[.54,-.085]]
  g.beginPath()
  for(const [a,b] of outline)g.lineTo(a+.14*(rnd()-.5),b+.104*(rnd()-.5))
  g.closePath()
  const color=g.createLinearGradient(-.62,0,.85,.47)
  color.addColorStop(0,old?'#7f834f':'#497459')
  color.addColorStop(.43,old?'#92a465':'#729258')
  color.addColorStop(.52,old?'#57633b':'#294733')
  color.addColorStop(1,old?'#a07948':'#5b7852')
  g.fillStyle=color;g.fill()
  g.clip()
  stroke(0,.03,.035,1.1,.039,'#b4c6889a')
  for(const side of [-1,1])for(let j=0;j<4;j++){
   stroke(.015,j*.19+.056,side*(.91-j*.17),j*.16+.33,.02,'#c9df9972')
  }
  for(let j=0;j<16;j++){
   g.fillStyle=j%2?'#d1d27c50':'#0b211d60'
   g.fillRect(rnd()*1.5-.75,rnd(),.024+rnd()*.12,.028+rnd()*.08)
  }
  g.restore()
 }
 for(let i=0;i<12;i++){
  g.save();g.translate(128+256*(i%4),512*(i>>2))
  g.beginPath();g.rect(-124,3,248,505);g.clip()
  if(i<8){
   const count=14+Math.floor(rnd()*13),p=rnd()*7,drift=rnd()*39-19
   let x=0,y=0
   // Irregular alternate petioles, shorter at the growing end.
   for(let j=0;j<=count;j++){
    const t=j/count,s=(j%2?1:-1)
    const X=18*sin(t*9+p)+drift*t,Y=t*450+5
    const scale=(.87+.53*rnd())*(1-.5*t)
    const dx=s*(17+rnd()*34)*scale,dy=10+rnd()*24
    stroke(x,y,X,Y,6-3.8*t,'#495039')
    stroke(X,Y,X+dx,Y+dy,2.7,'#676438')
    lobe(X+dx,Y+dy,(23+16*rnd())*scale,(43+24*rnd())*scale,-s*(.23+.84*rnd()),rnd()<.13)
    if(rnd()<.26)lobe(X,Y,20*scale,46*scale,s*.58,false)
    x=X;y=Y
   }
  }else if(i<10){
   let x=0,y=0
   for(let j=1;j<=31;j++){
    const t=j/31,X=19*sin(t*4),Y=t*494
    stroke(x,y,X,Y,7-4*t,'#92a466')
    if(j>3)for(const s of [-1,1]){
     const w=(69+rnd()*36)*Math.pow(sin(t*3.13),.58),u=X+s*w
     g.fillStyle=j%3?'#527848':'#63844a'
     g.beginPath();g.moveTo(X,Y)
     g.quadraticCurveTo(u,Y+3,u,Y+29)
     g.quadraticCurveTo(X+s*w*.52,Y+12,X,Y+14);g.fill()
     stroke(X,Y+6,u,Y+26,1.48,'#bbc38078')
    }
    x=X;y=Y
   }
  }else for(let j=0;j<48;j++){
    const r=rnd()*188-94,h=143+rnd()*354
    g.fillStyle=['#436040','#7b8b57','#7a7b46','#738964'][j%4]
    g.beginPath();g.moveTo(r*.27,4)
    g.quadraticCurveTo(r*.57,h*.87,r,h)
    g.quadraticCurveTo(r*.57+8,h*.87,r*.27+9,4);g.fill()
  }
  g.restore()
 }
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 return tex
}

export function build({THREE:T,scene,updates}){
 let seed=593874
 const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const {sin,cos,PI}=Math
 const mat=new T.MeshLambertMaterial({
  map:leaves(T,rnd),side:T.DoubleSide,vertexColors:true,alphaTest:.23
 })
 const wind={value:0}
 mat.onBeforeCompile=s=>{
  s.uniforms.ivyTime=wind
  s.vertexShader='uniform float ivyTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float flutter=sin(position.y*4.6+position.z*.85+ivyTime*1.8)+.49*sin(3.36*position.x+position.z+ivyTime*3.12);
   transformed.x+=.012*flutter;
   transformed.z+=.008*flutter;
  `)
 }
 updates.push(t=>{wind.value=t})
 const groups=new Map()
 // A ribbon follows the actual face of a wall, or wraps around a drum.
 // ledge is the setback from the edge of the coping to the wall beneath.
 function colony(x,y,z,a,h,breadth,ledge=0,radius=0){
  const id=Math.floor((z+37)/65)+'/'+Math.floor((x+36)/70)
  if(!groups.has(id))groups.set(id,{p:[],uv:[],c:[],ix:[]})
  const {p,uv,c,ix}=groups.get(id)
  const ca=cos(a),sa=sin(a)
  function point(u,down,d){
   if(radius){
    const angle=a+u/radius
    return [x+(radius+d)*sin(angle),y-down,z+(radius+d)*cos(angle)]
   }
   return [x+u*ca+sa*d,y-down,z-u*sa+ca*d]
  }
  function ribbon(type,brightness,tint,sample){
   const v=p.length/3,flip=rnd()<.5
   const count=type<8?3:5
   for(let j=0;j<=count;j++){
    const t=j/count
    for(const side of [-1,0,1]){
     p.push(...sample(t,side))
     const q=.5+.49*(flip?-side:side)
     uv.push(((type%4)+q)/4,1-((type>>2)+.006+t*.988)/3)
     const val=brightness*(side===0?1:.86)*(type<8?.76+.24*t:.49+.63*t)
     c.push(val*tint,val,val*.94)
    }
    if(j)for(let k=0;k<2;k++){
     const b=v+3*(j-1)+k
     ix.push(b,b+3,b+1,b+1,b+3,b+4)
    }
   }
  }
  const size=.91+rnd()*.33,reach=Math.sqrt(h)*.41+.37
  const number=2+Math.floor(breadth*3.41)
  const vigor=.71+rnd()*.53
  const depth=d=>ledge*Math.max(0,Math.min(1,1.74-d*1.23))
  for(let k=0;k<number;k++){
   const origin=k?(rnd()-.5)*breadth:0
   const length=k?h*(.19+.78*rnd()**1.31):h
   const count=Math.ceil(length/(size*reach))
   const drift=(rnd()-.5)*Math.min(length*.62,1.51)
   const phase=rnd()*7
   const curl=down=>origin+drift*down/length+.146*sin(phase+down*1.78)+.071*sin(down*4.46)
   const lean=.032+.12*rnd(),tint=.7+rnd()*.39
   for(let j=0;j<count;j++){
    const start=length*j/count-.024
    const extent=length/count*(j+1===count?1:1.23)
    const width=Math.min(.57,.23+reach*.16)*size*(.8+.33*rnd())*(1-.41*j/count)
    const tilt=.174*(rnd()-.5)
    ribbon(Math.floor(rnd()*8),vigor*(.73+rnd()*.69),tint,(t,s)=>{
     const down=start+extent*t
     return point(curl(down)+s*width,down,
      depth(down)+lean+.053*sin(down*3+phase)+tilt*s+(s===0?.035:0))
    })
   }
  }
  // New growth projects out from a joint instead of lying against the facade.
  const tuft=1+Math.floor(4*rnd())
  for(let j=0;j<tuft;j++){
   const u=(rnd()-.5)*breadth
   for(let k=0;k<3;k++){
    const dir=rnd()*2.78-1.39,l=.21+rnd()*.74,grass=k===0
    ribbon((grass?10:8)+(rnd()<.5?0:1),.79+.69*rnd(),.94,(t,s)=>{
     const b=t*l,w=s*l*(grass?.54:.24)
     return point(u+b*sin(dir)+cos(dir)*w,
      .045-b*(1.33-t*(grass?.51:1.36)),
      ledge-.031+b*cos(dir)-sin(dir)*w+(s===0?.046:0))
    })
   }
  }
 }
 // Great stair tower. Trails fall in the intervals between the paired lights.
 for(const [level,r,reach,dim,angles] of [
  [87,12.39,9.3,1.99,[-1.29,-.773,.153,.482,1.37,2.52]],
  [65.22,12.39,12,.852,[-2.44,-1.74,-1.074,-.51,-.172,.78,1.78,2.17]],
  [52.6,12.39,8.7,.22,[-1.42,-.717,-.45,.496,1.36]]
 ]){
  for(const a of angles)colony(-9,level,15,a,reach*(.54+.59*rnd()),1.37+rnd()*2.22,dim,r)
 }
 colony(-11.53,45.68,28.49,0,3.42,1.12,.18)
 colony(-5.66,45.68,28.49,0,2.56,.85,.18)
 for(const [x,z,r,H] of [[-52,-53,7,31],[-52,-16,5.8,32],[-26,-51,5.3,39],[25,-19,6.3,36],[23,-51,7.2,44],[63,26,4.9,23],[64,-19,5.1,27],[63,-46,5.9,34],[47,-30,9,52]]){
  for(let i=0;i<4;i++){
   const a=i*1.49+.35*rnd()
   const low=i%2===0
   colony(x,40+(low?H/Math.round(H/5.81):H-1.9),z,a,low?4.54:6+6*rnd(),1.1+rnd()*2,low?.225:.49,r-.049)
  }
 }
 // Great Hall south gable and the ashlar buttresses between the lancets.
 for(const s of [-1,1]){
  for(let i=-4;i<=4;i++){
   if(rnd()<.25)continue
   const y=rnd()<.59?54.62:49.1
   colony(22+s*12.92,y,17+6.15*i,s*PI/2,3.9+3*rnd(),.89,.204)
  }
  for(const [u,r,y] of [[4.39,.82,55.68],[11.49,1.22,57.45],[11.49,1.22,48.89]]){
   colony(22+s*u,y,41.84,s*.28,3.7+rnd()*3.5,1.13,r*.205,r)
  }
 }
 // Cloisters, threshold of the south gate and its twin watchtowers.
 for(const s of [-1,1]){
  for(const i of [0,1,2,3,4]){
   const z=44+i*6.25
   const x=s<0?39.02:4.98
   if(i!==2)colony(x+s*.46,48.09,z-.31,s*PI/2,2.19+2.4*rnd(),1.22+rnd(),.206)
   if(i%2)colony(x+s*.47,43.85,z,s*PI/2,1.71,.57,.23)
   if(i<4)colony(x+s*.46,48.07,z+2.04,s*PI/2,1.38,.53,.208)
  }
  for(const [z,r,y] of [[71,2.27,55.35],[192,2.04,52.74]]){
   const x=22+s*7.2
   colony(x,y,z,.35*s,7.12,2.12,r*.18,r-.041)
   colony(x,y-6.56,z,-s*1.69,4.83,1.34,r*.049,r-.042)
  }
  colony(22+4.81*s,51.55,193.02,0,3.18,1.67,.31)
 }
 // Courses above the viaduct arches and the pier collars below them.
 for(const s of [-1,1]){
  for(let i=0;i<6;i++){
   const z=72+122*i/6
   const x=22+4.425*s
   colony(x,38.78,z+3.21+rnd()*1.1,PI*.5*s,4.5+3.96*rnd(),1.83,.506)
   if(rnd()<.61)colony(x,38.79,z+9.58+rnd(),PI*.5*s,2.51+1.12*rnd(),1.78,.506)
   colony(x,38.69,z+16.94,PI*.5*s,2.85+3.45*rnd(),1.61,.506)
   if(!i)continue
   colony(22+4.45*s,28.96,z,s*1.04,5+rnd()*5,1.85,.04,1.49)
   colony(22+4.45*s,16.41,z,2.06*s,3+rnd()*6,1.27,.056,1.78)
   colony(22+s*4.11,41.16,z+2.068,-s*PI/2,.91,.63,.064)
  }
 }
 // Wild outer ward and the gallery over the cliff.
 for(const x of [-71,-67,-62,-56,-45,-41,-36,-29,-26,-20,-14,-9,-3,57,61,68,72]){
  colony(x,40.19,72.2,0,4+rnd()*9,1.75+rnd()*2.28,.19)
 }
 for(const [x,n] of [[-68.63,5],[-29.41,4]])for(let i=0;i<=n;i++){
  if(rnd()<.18)continue
  colony(x+i*6.11,48,70.39,0,2.05+rnd()*2.9,1.45,.209)
 }
 for(const [x,z,r,h] of [[-75.8,71.37,3.85,14.6],[75.8,71.37,3.28,12.85],[-34,71.37,2.72,9.17],[1,-64.81,2.42,9.82]]){
  colony(x,40+h-3.82,z,-.55,4.18,1.9,.1,r-.043)
 }
 for(const {p,uv,c,ix} of groups.values()){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
  geo.setIndex(ix);geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,mat)
  mesh.name='Wall ivy and ferns';mesh.receiveShadow=true;mesh.castShadow=true
  scene.add(mesh)
 }
}
