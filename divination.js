import {curtains} from './divination-curtains.js'
import {seats} from './divination-seats.js'
import {teaTables} from './tea-tables.js'
import {rugMaterials} from './divination-rugs.js'

// The lecture floor, stairs and collision surface share the same bowed risers.
// +Z looks toward the entrance, with the teaching chair below the terraces.
export function buildDivination(ctx,kit){
 const {THREE:T,scene,circle,rect}=ctx
 const {rnd,put,box,ball,bar,band,cyl,solid,contact,pile,candle,light,glaze,ebony,oak,gilt,copper,lip,orb,plane,V}=kit
 const {PI,sin,cos,abs}=Math
 const rugs=rugMaterials(ctx,kit)
 const levels=[1.3,-1.69,-4.68],dais=.62,aisle=.79
 const bend=x=>.056*Math.max(0,x*x-aisle*aisle)
 ctx.walkHeight=(x,z)=>{
   const distance=z-bend(x)
   let h=0
   for(const edge of levels){
     if(abs(x)<aisle){
       for(let step=0;step<4;step++)if(distance<edge+.83-step*.29)h+=dais/4
     }else if(distance<edge)h+=dais
   }
   return h
 }
 // A continuous sheet with individual boards below its curled front edge.
 function surface(m,f,nx=56,ny=1){
   const sheet=new T.PlaneGeometry(1,1,nx,ny)
   const {position:p,uv}=sheet.attributes
   for(let i=0;i<p.count;i++){
     const [x,y,z]=f(uv.getX(i),uv.getY(i))
     p.setXYZ(i,x,y,z)
   }
   sheet.computeVertexNormals()
   const mesh=new T.Mesh(sheet,m)
   mesh.receiveShadow=true
   scene.add(mesh)
 }
 const wool=solid(0xb29b74)
 const cloth=solid(0x342624,{side:T.DoubleSide,map:oak.map})
 const chairs=[],tables=[]
 for(const [j,edge] of levels.entries()){
   const y=(j+1)*dais
   surface(cloth,(u,v)=>{
     const x=14*u-7
     return [x,y-.012,(edge+bend(x))*(1-v)-10.02*v]
   })
   const run=j===2?5.33:2.99
   for(let n=0;n<11;n++){
     const d=run/11,z=edge-(n+.5)*d
     box(ebony,0,y-.042,z,1.72,.082,d-.003)
   }
   for(let s of [-1,1]){
     // The fore-edge follows the arc and curls over the raised timber lip.
     surface(rugs[(j+(s===1?1:0))%2],(u,v)=>{
       const x=s*(.83+5.61*u)
       const over=Math.max(0,.04-v)
       return [x,y+.014-3.7*over,edge+bend(x)+.043-Math.max(0,v-.04)*2.94]
     },60,50)
     for(let k=0;k<26;k++){
       const width=(7-aisle)/26,x=s*(aisle+(k+.5)*width),z=edge+bend(x)
       const rot=-Math.atan(.112*x),span=width/cos(rot)
       box(k%11?oak:ebony,x,y-.315,z-.094,span-.003,.62,.166,0,rot)
       for(const [dy,depth,h,m] of [[-.56,.205,.092,ebony],[-.502,.204,.017,copper],[-.073,.214,.14,oak]]){
         box(m,x,y+dy,z-.091,span+.017,h,depth,0,rot)
       }
       for(let t=0;t<6;t++){
         const u=x+width*(t/6-.5)
         if(abs(u)<.83||abs(u)>6.43)continue
         const l=.037+.072*rnd()
         box(wool,u,y-.129-l/2,edge+bend(u)+.047,.01+rnd()*.008,l,.011,.04,0,(rnd()-.5)*.27)
       }
     }
     for(let col=0;col<2;col++){
       const x=s*((col?4.69:2.045)+(col?.52:.26)*(rnd()-.5))
       const z=edge+bend(x)-1.13+.33*(rnd()-.5)+.061*sin(j*3.2+s+col)
       const r=.64+rnd()*.055
       tables.push({x,y:y+.015,z,r})
       circle(x,z,r+.023)
       contact(x,y+.016,z,2.33,2.25)
       contact(x+.34,y+.017,z+.14,2.54,1.89)
       // The inside seat sits slightly further back. Stagger the sightlines.
       for(const hand of [-1,1]){
         const dx=hand*(.87+rnd()*.059),X=x+dx,Z=z+bend(X)-bend(x)-.532-.44*rnd()
         chairs.push({x:X,y:y+.016,z:Z,yaw:-.53*hand-.069*x+(rnd()-.5)*.65})
         circle(X,Z,.318)
       }
     }
   }
   for(let k=0;k<4;k++){
     const z=edge+.83-k*.29,h=y-(3-k)*dais/4
     box(ebony,0,h-.094,z-.15,1.591,.18,.313)
     box(oak,0,h-.018,z-.144,1.6,.044,.316)
     box(copper,0,h-.021,z+.013,1.58,.026,.014)
     for(let s of [-1,1]){
       box(oak,s*(aisle-.027),h*.5,z-.15,.053,h,.305)
       ball(gilt,s*.692,h+.005,z-.047,.013,.004,.013)
     }
   }
 }
 // Layered kilims under the upholstered chair and display table.
 put(rugs[0],plane,.18,.014,5.18,8.06,4.42,1,-PI/2,.039)
 put(rugs[1],plane,-3.98,.009,5.34,4.33,2.45,1,-PI/2,1.72)
 for(let s of [-1,1])for(let k=0;k<165;k++){
   const l=.045+.108*rnd(),u=4.01*s,v=k*.026-2.15
   box(wool,.18+u*cos(.039)+v*sin(.039)+s*l/2,.012,5.18+v*cos(.039)-u*sin(.039),l,.008,.014,0,.15*(rnd()-.5))
 }
 chairs.push({x:1.68,y:.016,z:5.5,yaw:-2.67,large:true})
 circle(1.68,5.5,.55)
 tables.push({x:2.98,y:.015,z:4.72,r:.69})
 circle(2.98,4.72,.706);contact(2.98,.018,4.72,2.43,2.34)
 teaTables(ctx,kit,tables)
 seats(ctx,kit,chairs)
 curtains(ctx,kit)
 // Tea service at the feet of the lecturer. Profiled porcelain and mismatched lids.
 function pot(x,y,z,s){
   const k=V(x,y,z),p=(a,b,c)=>V(s*a,s*b,s*c).add(k)
   put(glaze,orb,...p(0,.135,0).toArray(),s*.146,s*.131,s*.146)
   cyl(copper,x,y+.014*s,z,.089*s,.027*s)
   put(gilt,lip,x-.15*s,y+.14*s,z,.082*s,.089*s,.07*s)
   bar(glaze,p(.087,.12,0),p(.19,.181,0),s*.033)
   bar(glaze,p(.19,.181,0),p(.24,.249,0),s*.025)
   cyl(gilt,x,y+.248*s,z,.083*s,.022*s)
   ball(glaze,x,y+.275*s,z,.03*s)
 }
 for(const [x,z,w] of [[-3.02,4.79,1.82],[4.89,5.47,1.47],[-3.92,8.88,2.6],[4.43,8.92,2.35]]){
   const y=z>8?.92:.79
   rect(x,z,w,.78)
   contact(x,.018,z,w*1.63,1.61)
   for(let h of [.22,y]){
     box(oak,x,h-.046,z,w,.09,.77)
     box(ebony,x,h-.072,z,w+.044,.033,.798)
   }
   for(let s of [-1,1])for(let d of [-1,1]){
     const X=x+s*(w*.5-.124),Z=z+d*.287
     cyl(ebony,X,y*.49,Z,.043,y*.98)
     for(let h of [.065,.14,.27,y-.129])band(copper,X,h,Z,.057)
     ball(oak,X,y-.147,Z,.08,.112,.08)
   }
   for(let n=0;n<3;n++){
     const X=x+w*(n-1)*.287
     if(n===1)pile(X,.221,z,3,.434)
     else pot(X,.22,z,1.02+rnd()*.5)
   }
   pile(x-w*.292,y,z,2,.428)
   candle(x+w*.298,y,z-.109,.29+.1*sin(x),.043,x<0||z<8)
   candle(x+w*.182,y,z+.089,.162+.065*cos(z),.043,x<0)
   pot(x,y,z,1.17)
 }
 // The opposite wall holds the spare china and class notes, with nested
 // brass dials hung on a timber truss above the door.
 for(const s of [-1,1]){
   const x=s*4.11
   for(const dx of [-1.54,1.54]){
     box(ebony,x+dx,2.12,9.679,.104,3.92,.495)
     cyl(oak,x+dx,2.23,9.382,.08,3.83)
     for(const h of [1.42,4.01,4.28])cyl(gilt,x+dx,h,9.382,.105,.055)
   }
   box(ebony,x,2.84,9.934,3.08,2.54,.112)
   for(let j=0;j<5;j++){
     const y=1.65+j*.578
     box(oak,x,y-.055,9.65,3.18,.11,.523)
     box(copper,x,y-.085,9.379,3.19,.025,.025)
     for(let k=-3;k<=3;k++){
       const X=x+k*.405+.061*(rnd()-.5)
       if(rnd()<.19){pile(X,y,9.61,2+(rnd()*2|0),.343);continue}
       if(rnd()<.08)continue
       if(rnd()<.39)pot(X,y,9.57,.67+.43*rnd())
       else{
         const h=.16+.19*rnd()
         cyl(rnd()<.5?copper:glaze,X,y+h/2,9.59,.104,h)
         for(const Y of [.013,h-.033,h])band(gilt,X,y+Y,9.59,.108)
         ball(gilt,X,y+h+.032,9.59,.03,.044,.03)
       }
     }
   }
   bar(oak,V(0,6.99,9.7),V(s*6.48,4.2,9.7),.21,true)
   bar(oak,V(0,4.51,9.7),V(s*6.48,4.51,9.7),.21,true)
   if(s<0)light(-3.29,1.62,8.78,0xffc276,6.1,3.71,.059)
 }
 put(kit.parchment,plane,0,3.88,9.702,1.49,1,1,0,PI)
 for(const y of [3.37,4.39])cyl(oak,0,y,9.67,.045,1.59,0,0,PI*.5)
 for(let i=0;i<4;i++)put(gilt,kit.ring,0,5.66,9.59,.89,.89,.89,0,i*.75)
 ball(copper,0,5.66,9.59,.25)
 // The two illuminated bays correspond to the stronger patches of light
 // passing through the curtains. The remaining bays stay in half-shadow.
 for(const x of [-4.1,0,4.1]){
   kit.pane(x,4.575,-9.96,2.65,3.75)
   for(const dx of [-1.329,-.445,.445,1.329])
     box(ebony,x+dx,4.575,-9.917,.084,3.8,.075)
   for(const h of [2.65,4.77,6.45])box(oak,x,h,-9.88,2.82,.103,.142)
   box(oak,x,2.61,-9.77,2.97,.122,.338)
 }
 const beam=new T.ShaderMaterial({
   side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 q;void main(){
     float f=smoothstep(0.,.89,q.y)*smoothstep(0.,.47,min(q.x,1.-q.x))*smoothstep(0.,.14,1.-q.y);
     float glass=.63+.08*sin(61.*q.x)+.14*sin(37.*q.x);
     gl_FragColor=vec4(vec3(.49,.68,.91),f*glass*.038);
   }`
 })
 for(const [z,n,w] of [[-4,3,1.48],[4,1,1.27]]){
   for(let j=0;j<n;j++)put(beam,plane,-3.42+j*.14,2.62,z+1.41+j*.28,w,8.08,1,0,-.43,1.15)
 }
 for(const [x,k] of [[-4.1,1.85],[0,.92]])put(beam,plane,x+.43,3.94,-6.62,k,7.36,1,-.99,-.11,-.13)
 light(-2.58,1.57,4.68,0xffb365,8.2,4.35,.062)
 light(5.29,1.45,5.32,0xffc48a,2.6,3.78,.059)
 light(-5.99,4.04,-4.21,0xb1d5ff,41,8,.003)
}
