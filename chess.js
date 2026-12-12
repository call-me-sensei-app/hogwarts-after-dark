// A vaulted stone chess chamber. Board coordinates are a8 at (-7,-7)
// through h1 at (+7,+7), one two-metre square per move on foot.
import {chessGame} from './chessrules.js'

export function build(ctx){
 const {THREE:T,scene,materials}=ctx
 const {cos,sin,PI,sqrt,abs,pow,exp}=Math,tau=2*PI,sides=[-1,1]
 const game=chessGame()
 let seed=29935
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const clock={value:0}
 const origin=n=>[(n%8)*2-7,Math.floor(n/8)*2-7]
 const square=(x,z)=>abs(x)<8&&abs(z)<8?(Math.floor(z*.5)+4)*8+Math.floor(x*.5)+4:-1
 const tileName=n=>'abcdefgh'[n%8]+(8-Math.floor(n/8))
 const architecture=new T.Group(),court=new T.Group()
 architecture.name='Vault of the two courts'
 court.name='The chessboard'
 scene.add(architecture,court)

 // The mineral veins, split seams and chipped edges on the board also
 // determine small changes to the roughness of the polished floor.
 const c=document.createElement('canvas'),w=768;c.width=c.height=w
 const g=c.getContext('2d'),pixels=g.createImageData(w,w),data=pixels.data
 for(let y=0;y<w;y++)for(let x=0;x<w;x++){
   const u=x/w*tau,v=y/w*tau
   const h=sin(u*3-v*2)+.61*cos(v*5+u*3)+.35*sin(u*11+v*7)+.11*sin(u*21-v*19)
   const vein=abs(sin(u+2*v+.78*h+.035*cos(v*59+u*43)+rnd()*.015))
   const dry=pow(1-vein,53),d=206+13*h+23*(rnd()-.5)-57*dry-23*pow(1-vein,6)
   const i=4*(x+w*y)
   data[i]=d+3;data[i+1]=d;data[i+2]=d-3;data[i+3]=255
 }
 g.putImageData(pixels,0,0)
 for(let i=0;i<4200;i++){
   g.fillStyle=i%3?'#301e142a':'#fff3cd5e'
   g.fillRect(rnd()*w,rnd()*w,1+rnd()**6*31,.33+rnd()*1.27)
 }
 const marble=new T.CanvasTexture(c)
 marble.wrapS=marble.wrapT=T.RepeatWrapping;marble.anisotropy=8
 marble.colorSpace=T.SRGBColorSpace
 function illuminate(m,polished=false){
   m.customProgramCacheKey=()=>polished?'chess-marble':'chess-wall'
   m.onBeforeCompile=shader=>{
     shader.uniforms.chessTime=clock
     shader.vertexShader='varying vec3 chessPosition;\n'+shader.vertexShader.replace('#include <project_vertex>',`
       vec4 chessVertex=vec4(transformed,1.);
       #ifdef USE_INSTANCING
         chessVertex=instanceMatrix*chessVertex;
       #endif
       chessPosition=(modelMatrix*chessVertex).xyz;
       #include <project_vertex>`)
     shader.fragmentShader='varying vec3 chessPosition; uniform float chessTime;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
       vec3 cp=chessPosition;
       vec3 cn=normalize(normal*mat3(viewMatrix));
       vec3 cv=normalize(cameraPosition-cp);
       vec3 cr=reflect(-cv,cn);
       float edgePow=pow(clamp(1.-dot(cn,cv),0.,1.),3.);
       vec3 chandelier=vec3(1.,.44,.135);
       vec3 skyColor=vec3(.37,.65,1.);
       vec3 moonBeam=vec3(.0,9.5,-16.)-cp;
       float halo=145./(65.+dot(moonBeam,moonBeam));
       float incidence=max(.0,dot(cn,normalize(moonBeam)));
       float rise=.5+.5*cn.y;
       vec3 fill=vec3(.075,.098,.142)*(.55+rise)+skyColor*halo*(.11+.76*incidence);
       vec3 spec=skyColor*(.019*edgePow+.11*halo*pow(max(0.,dot(cr,normalize(moonBeam))),12.));
       float projected=0.;
       for(int side=0;side<2;side++)for(int j=0;j<4;j++){
         vec3 toBowl=vec3(side==0?-9.61:9.61,2.64,-10.5+7.*float(j))-cp;
         float flame=.96+.054*sin(chessTime*8.6+float(j)*7.2+cp.x*.07);
         float d=dot(toBowl,toBowl);
         float r=flame/(.94+d);
         vec3 l=normalize(toBowl);
         fill+=chandelier*(.18+.82*max(0.,dot(cn,l)))*6.1*r;
         float ref=max(0.,dot(cr,l));
         spec+=chandelier*(.026+2.5*r)*pow(ref,37.);
         projected+=pow(ref,194.)*flame;
       }
       outgoingLight=outgoingLight*.34+diffuseColor.rgb*fill+spec;
       ${polished?'outgoingLight+=chandelier*projected*.76*(.15+.85*edgePow);':''}
       #include <opaque_fragment>`)
   }
   return m
 }
 const standard=(color,r=.53,metalness=0,p=false)=>illuminate(new T.MeshStandardMaterial({
   color,map:marble,bumpMap:marble,bumpScale:.003,roughness:r,metalness
 }),p)
 const stone=illuminate(materials.stone.clone()),trim=illuminate(materials.trim.clone())
 stone.color.setHex(0x877c70);trim.color.setHex(0xb5aa92)
 const dark=standard(0x34383c,.68),bronze=standard(0x98774a,.39,.48),gold=standard(0xf7cd86,.27,.58)
 const whiteTile=standard(0x9fa5a3,.34,.13,true),blackTile=standard(0x272f3d,.28,.16,true)
 const white=standard(0xe8e0c7,.41,.05),black=standard(0x303942,.39,.13)
 const flame=new T.MeshBasicMaterial({color:new T.Color(6,1.83,.23)})
 const cyan=new T.MeshBasicMaterial({color:new T.Color(.48,1.32,1.83)})
 const hidden=new T.MeshBasicMaterial({color:0x04090f})
 const cube=new T.BoxGeometry(),orb=new T.SphereGeometry(1,16,12)
 const scratch=new T.Vector3(),quaternion=new T.Quaternion(),yAxis=new T.Vector3(0,1,0)
 const scale=new T.Vector3(),matrix=new T.Matrix4(),normalMatrix=new T.Matrix3()
 const buckets=new Map()
 // Combine static sculpture parts by material. One geometry per finish on
 // each unique chessman, then use per-square transforms on the board.
 function piece(m,geometry,x,y,z,w=1,h=1,d=1,q=null){
   if(!buckets.has(m))buckets.set(m,{p:[],n:[],uv:[],idx:[]})
   const b=buckets.get(m),start=b.p.length/3
   const {position,normal,uv}=geometry.attributes
   matrix.compose(scratch.set(x,y,z),q||quaternion.identity(),scale.set(w,h,d))
   normalMatrix.getNormalMatrix(matrix)
   const raw=m===stone||m===trim
   for(let i=0;i<position.count;i++){
     scratch.fromBufferAttribute(position,i).applyMatrix4(matrix)
     b.p.push(scratch.x,scratch.y,scratch.z)
     const pointX=scratch.x,pointY=scratch.y,pointZ=scratch.z
     scratch.fromBufferAttribute(normal,i).applyMatrix3(normalMatrix).normalize()
     b.n.push(scratch.x,scratch.y,scratch.z)
     if(raw||geometry===cube){
       const factor=raw?1:m===whiteTile||m===blackTile?.235:.55
       b.uv.push((abs(scratch.x)>.7?pointZ:pointX)*factor,(abs(scratch.y)>.7?pointZ:pointY)*factor)
     }else b.uv.push(uv.getX(i),uv.getY(i))
   }
   if(geometry.index)for(const i of geometry.index.array)b.idx.push(start+i)
   else for(let i=0;i<position.count;i++)b.idx.push(start+i)
 }
 function flush(target){
   for(const [m,b] of buckets){
     const geo=new T.BufferGeometry()
     geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3))
     geo.setAttribute('normal',new T.Float32BufferAttribute(b.n,3))
     geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2))
     geo.setIndex(b.idx)
     target.add(new T.Mesh(geo,m))
   }
   buckets.clear()
 }
 const rot=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z))
 const box=(m,...args)=>piece(m,cube,...args)
 const ball=(m,...args)=>piece(m,orb,...args)
 const latheCache=new Map()
 function lathe(m,x,y,z,shape,segments=24){
   const key=shape.join('/')+'S'+segments
   if(!latheCache.has(key))latheCache.set(key,new T.LatheGeometry(shape.map(([r,h])=>new T.Vector2(r,h)),segments))
   piece(m,latheCache.get(key),x,y,z)
 }
 function rod(m,a,b,r,R=r,n=8){
   const vec=new T.Vector3(...b).sub(new T.Vector3(...a))
   const length=vec.length()
   const key=[R,r,n].join('!')
   if(!latheCache.has(key))latheCache.set(key,new T.CylinderGeometry(R,r,1,n))
   piece(m,latheCache.get(key),(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,1,length,1,quaternion.setFromUnitVectors(yAxis,vec.normalize()))
 }
 function ring(m,x,y,z,r,t,n=36){
   const key=[r,t,n].join('|')
   if(!latheCache.has(key))latheCache.set(key,new T.TorusGeometry(r,t,6,n))
   piece(m,latheCache.get(key),x,y,z)
 }
 // Groin vault and clustered piers. The chamber stretches to a star window
 // over a narrow, iron-bound door in the north wall.
 box(dark,0,-.145,0,26,.25,34)
 box(stone,0,16.12,0,26,.4,34)
 box(stone,0,8,-17,26,16,.45)
 for(const s of sides){
   box(stone,7.65*s,8,16.93,10.8,16,.36)
   box(stone,13*s,8,0,.48,16,34)
   box(trim,12.61*s,.65,0,.52,1.3,34)
   box(dark,12.52*s,1.24,0,.47,.28,34)
   box(trim,12.64*s,7.3,0,.59,.34,34)
 }
 box(stone,0,11.1,16.93,4.5,9.8,.36)
 function arch(X,Z,dx,dz,half,base,rise,r){
   for(const sign of sides){
    function pt(t){
      const u=half*sign*(1-t*t)
      return [X+dx*u,base+rise*(1.38*t-.38*t*t),Z+dz*u]
    }
    for(let k=0;k<11;k++)rod(trim,pt(k/11),pt((k+1)/11),r,r,8)
   }
 }
 for(let j=-2;j<=2;j++){
   const z=7*j
   arch(0,z,1,0,10.81,7.1,8.23,.269)
   for(const s of sides){
     const x=10.81*s
     ctx.circle(x,z,1.02)
     lathe(stone,x,0,z,[[1.02,0],[1.02,.35],[.86,.46],[.8,.82],[.66,1],[.66,6.78],[.89,7.13],[1,7.3],[1,7.63],[0,7.63]],12)
     for(let i=0;i<8;i++){
       const a=tau*i/8
       lathe(trim,x+.68*cos(a),.48,z+.68*sin(a),[[.19,0],[.17,.34],[.124,.62],[.124,6],[.205,6.17],[.205,6.5]],8)
     }
     lathe(bronze,x,0,z,[[1.05,.21],[1.06,.26],[1.05,.29]])
     lathe(gold,x,0,z,[[1.01,7.27],[1.04,7.34],[1.01,7.39]])
     if(j<2){
       arch(x,z+3.5,0,1,3.5,7.15,5.1,.21)
       const half=Math.hypot(10.81,3.5)
       arch(0,z+3.5,10.81/half,s*3.5/half,half,7.25,8.17,.158)
     }
   }
   ball(bronze,0,15.16,z,.47,.31,.47)
 }
 for(const s of sides){
   for(let j=-2;j<2;j++){
     const z=7*j+3.5
     for(let i=-1;i<=1;i++){
       const Z=z+1.57*i
       box(hidden,s*12.725,4.37,Z,.08,5.87,1.46)
       box(dark,s*12.56,4.37,Z,.29,5.87,.097)
       arch(12.56*s,Z,0,1,.76,6.37,1.3,.108)
       for(const t of sides)box(trim,12.56*s,4,Z+t*.7,.18,5.21,.17)
     }
     for(const t of sides)box(trim,s*12.46,5.13,z+t*2.64,.48,10.16,.29)
     arch(12.44*s,z,0,1,2.63,10.04,3.8,.19)
     for(let k=-2;k<=2;k++){
       const Y=3.66-abs(k)*.32
       box(black,12.19*s,10.06,z+k*.75,.105,Y,.72)
       box(bronze,s*12.06,10.06,z+k*.75-.36,.12,Y,.085)
       for(let f=-1;f<=1;f++)box(cyan,s*12.07,10.06+f*.78,z+k*.75,.076,.021,.69)
     }
   }
 }
 for(const z of [-16.48,16.59]){
   arch(0,z,1,0,2.3,4.29,2.54,.275)
   for(const s of sides){
     box(trim,s*2.31,2.22,z,.48,4.45,.6)
     box(bronze,s*2.31,.62,z,.72,1.24,.78)
     box(trim,s*2.31,4.12,z,.67,.33,.72)
   }
 }
 box(dark,0,2.91,-16.57,4.67,5.82,.37)
 for(let i=-9;i<=9;i++){
   const x=i*.222,h=6.39-abs(x)*.71
   box(bronze,x,h*.5,-16.34,.041,h,.072)
 }
 for(const h of [.46,2.44,4.47])box(bronze,0,h,-16.23,4.44,.105,.124)
 ring(gold,0,2.46,-16.1,.67,.047)
 ring(gold,0,2.46,-16.1,.77,.016)
 const roseY=10.8
 const glass=new T.MeshBasicMaterial({color:new T.Color(.39,.75,1.34)})
 const disc=new T.CircleGeometry(3.82,72)
 piece(glass,disc,0,roseY,-16.54)
 for(const r of [1.,1.14,2.87,3.73,3.88,4.11])ring(r<3?bronze:trim,0,roseY,-16.37,r,r<3?.095:.125,64)
 for(let i=0;i<16;i++){
   const a=i*tau/16
   const pt=(r,b=0)=>[r*cos(a+b),roseY+r*sin(a+b),-16.22]
   rod(bronze,pt(.97),pt(3.92),.08)
   rod(bronze,pt(.13,PI/16),pt(.97),.04)
   rod(bronze,pt(1.69,PI/16),pt(2.9),.046)
   rod(bronze,pt(1.69,PI/16),pt(2.9,PI/8),.046)
   ring(bronze,...pt(1.49,PI/16),.292,.05,14)
   ring(trim,...pt(3.32,PI/16),.42,.055,16)
   for(const s of sides)ring(bronze,...pt(3.32,PI/16+s*.071),.17,.033,12)
 }
 for(const side of sides)for(let i=0;i<3;i++){
   const x=side*(5.54+2.02*i)
   box(dark,x,6.33,-16.43,1.8,11.79,.26)
   for(const s of sides)box(trim,x+s*.87,6.5,-16.18,.26,12.84,.51)
   arch(x,-16.21,1,0,.89,12.21,1.72,.144)
   for(const y of [1,4.88,8.5])box(bronze,x,y,-16.16,1.92,.21,.29)
   ring(gold,x,10.39,-16.06,.54,.063,12)
   box(bronze,x,6.4,-16.03,.22,6.86,.27)
 }
 flush(architecture)
 // The great braziers burn in four pairs on either side of the board.
 const fires=[]
 for(const s of sides)for(let i=0;i<4;i++){
   const x=9.61*s,z=-10.5+7*i
   ctx.circle(x,z,.87)
   fires.push([x,z])
   lathe(bronze,x,0,z,[[.75,0],[.75,.19],[.47,.31],[.35,.46],[.31,1.28],[.54,1.63],[.61,1.7],[.95,2.06],[.95,2.24],[.76,2.26],[.6,2.1],[0,2.1]])
   lathe(gold,x,0,z,[[.95,2.11],[.98,2.17],[.95,2.22]])
   lathe(flame,x,0,z,[[.73,2.13],[.67,2.23],[0,2.31]])
   for(let j=0;j<12;j++){
     const a=j*tau/12,pt=(r,h)=>[x+r*cos(a),h,z+r*sin(a)]
     rod(gold,pt(.47,1.46),pt(1.09,2.47),.068,.008)
     rod(bronze,pt(.49,.3),pt(.43,1.6),.048)
   }
 }
 for(let n=0;n<64;n++){
   const [x,z]=origin(n),m=((n+Math.floor(n/8))%2)?blackTile:whiteTile
   box(m,x,-.07,z,1.972,.14,1.972)
 }
 for(const s of sides){
   for(const r of [8.05,8.29,8.53]){
     box(gold,r*s,.008,0,.038,.034,16.97)
     box(gold,0,.008,r*s,16.97,.034,.038)
   }
   for(let i=-8;i<8;i++){
     box(dark,10.75*s,-.091,i*2+1,4.34,.18,1.981)
     for(let j=0;j<4;j++)box(dark,i+1,-.091,s*(9.55+2*j),.99,.18,1.985)
   }
   for(let j=-9;j<9;j++){
     for(const v of [j*.944]){
       box(bronze,8.27*s,.012,v,.21,.026,.21,rot(0,PI*.25))
       box(bronze,v,.012,8.27*s,.21,.026,.21,rot(0,PI*.25))
     }
   }
 }
 flush(court)
 // Layer short, animated tongues over a common bed of coals.
 const fireGeo=new T.ConeGeometry(1,1,6,3)
 const fireMat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{clock},
   vertexShader:`
     uniform float clock;
     varying float above;
     void main(){
       vec3 p=position;
       above=p.y+.5;
       float id=float(gl_InstanceID);
       float w=sin(clock*5.2+id*17.7);
       p.y+=.24*above*w;
       p.x+=above*above*(sin(above*8.+clock*4.14+id)+.8*w);
       p.z+=above*above*(cos(above*8.+clock*4.3+id*3.)+.7);
       gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
     }`,
   fragmentShader:`varying float above;
     void main(){
       gl_FragColor=vec4(mix(vec3(3.,1.33,.28),vec3(1.43,.225,.012),above),1.-smoothstep(.15,1.,above));
     }`
 })
 const tongues=new T.InstancedMesh(fireGeo,fireMat,8*25)
 let fk=0
 for(const [x,z] of fires)for(let j=0;j<25;j++){
   const a=j*2.399,r=.64*rnd(),h=.31+(.67-r)*1.13+rnd()*.46
   tongues.setMatrixAt(fk++,new T.Matrix4().makeScale(.094+rnd()*.19,h,.14).setPosition(x+cos(a)*r,2.15+.5*h,z+sin(a)*r))
 }
 scene.add(tongues)
 // Faint suspended dust filtering through the oculus.
 const motes=new T.BufferGeometry(),coords=new Float32Array(2900*3)
 for(let i=0;i<coords.length;i+=3){
   coords[i]=(rnd()-.5)*17;coords[i+1]=.4+12*rnd();coords[i+2]=(rnd()-.59)*26
 }
 motes.setAttribute('position',new T.BufferAttribute(coords,3))
 const sparks=new T.Points(motes,new T.PointsMaterial({size:.019,color:0xe4ebf4,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:.4}))
 architecture.add(sparks)
 const gauze=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
   vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 v;
    void main(){
      float edge=pow(max(0.,sin(v.x*3.14159)),2.);
      gl_FragColor=vec4(.25,.56,1.,edge*smoothstep(.0,.86,v.y)*.064);
    }`
 })
 for(let j=0;j<11;j++){
   const x=(rnd()-.5)*5.4,sy=9.4+3.6*rnd()
   const geom=new T.PlaneGeometry(1,1),attr=geom.attributes
   for(let i=0;i<4;i++){
     const u=attr.uv.getX(i)-.5,t=attr.uv.getY(i)
     attr.position.setXYZ(i,x+(1-t)*4.2+u*(2.6-t)*1.23,.15+sy*t,5-t*21.31+u*1.34)
   }
   architecture.add(new T.Mesh(geom,gauze))
 }
 // Roughed marble chessmen. Fluted pedestals, chased leaf crowns, cut
 // mitres and a horse with a swept mane all use the same four finishes.
 const models={}
 for(const type of 'PNBRQK'){
   const base=type==='P'?.49:type==='K'||type==='Q'?.665:.59
   lathe(white,0,0,0,[[0,.009],[base,.009],[base,.118],[base*.92,.17],[base*.91,.214],[base*.77,.27],[base*.88,.33],[base*.88,.39],[base*.74,.43],[0,.43]],32)
   lathe(gold,0,0,0,[[base*.95,.178],[base*.989,.195],[base*.95,.22]],32)
   lathe(bronze,0,0,0,[[base*.875,.317],[base*.925,.333],[base*.925,.366],[base*.88,.377]])
   const neck=type==='K'?2.12:type==='Q'?1.95:type==='B'?1.59:type==='P'?.932:type==='R'?1.38:.65
   const waist=type==='R'?.328:base*.351
   lathe(white,0,0,0,[[base*.754,.42],[base*.72,.484],[base*.57,.52],[waist*1.07,.49+(neck-.49)*.47],[waist,neck-.14],[waist*1.1,neck-.071],[base*.7,neck],[base*.686,neck+.07],[base*.44,neck+.108],[0,neck+.108]],32)
   lathe(gold,0,0,0,[[base*.709,neck+.013],[base*.718,neck+.038],[base*.696,neck+.066]],32)
   for(let k=0;k<12;k++){
     const t=k*tau/12,x=sin(t),z=cos(t)
     ball(bronze,x*.806*base,.284,z*.806*base,.03,.044,.03)
     if('KQB'.includes(type)){
       rod(white,[x*.504*base,.48,z*.504*base],[x*waist,neck-.14,z*waist],.063,.029,6)
       ball(gold,x*.705*base,neck+.037,z*.705*base,.023,.034,.023)
     }
   }
   if(type==='P'){
     ball(white,0,1.289,0,.33,.357,.33)
     lathe(bronze,0,0,0,[[.328,1.22],[.34,1.26],[.34,1.292],[.32,1.303]])
     lathe(gold,0,0,0,[[.107,1.621],[.074,1.691],[0,1.717]],12)
   }else if(type==='R'){
     lathe(white,0,neck,0,[[.323,0],[.42,.109],[.49,.21],[.49,.41],[.377,.428],[.377,.33],[0,.33]])
     lathe(gold,0,neck,0,[[.483,.236],[.5,.247],[.5,.29],[.487,.301]])
     for(let i=0;i<8;i++){
       const a=i*PI/4
       box(white,.413*sin(a),neck+.51,.413*cos(a),.192,.207,.148,rot(0,a))
       box(bronze,.413*sin(a),neck+.603,.413*cos(a),.21,.033,.172,rot(0,a))
     }
   }else if(type==='N'){
     // Each neck section recedes from the shoulder and sweeps forward at
     // the poll. A beaded rein falls on each side of the arched neck.
     ball(white,0,.948,.08,.356,.43,.452)
     ball(white,0,1.467,.146,.293,.717,.366,rot(.09))
     ball(white,0,1.874,-.128,.249,.294,.531,rot(-.425))
     ball(white,0,1.635,-.541,.185,.211,.219,rot(-.44))
     for(let j=0;j<11;j++){
       const t=j/10
       ball(white,0,2.046-t*.94,.233+.331*sin(PI*.89*t),.181,.206,.119,rot(-.57))
     }
     for(const s of sides){
       rod(white,[s*.137,2.037,.028],[s*.236,2.408,.164],.109,.014,8)
       ball(bronze,s*.228,1.957,-.196,.037,.073,.082)
       ball(cyan,s*.26,1.96,-.213,.012,.021,.031)
       ball(bronze,s*.132,1.655,-.688,.029,.041,.035)
       rod(gold,[s*.216,1.637,-.502],[s*.271,2.164,-.063],.033)
       rod(bronze,[s*.191,1.627,-.574],[s*.294,1.251,-.022],.027)
       rod(bronze,[s*.294,1.251,-.022],[s*.317,1.384,.169],.027)
       ball(gold,s*.232,1.64,-.484,.061,.054,.054)
     }
     box(bronze,0,1.625,-.514,.407,.067,.079,rot(.69))
   }else if(type==='B'){
     lathe(white,0,neck,0,[[.16,.061],[.248,.18],[.331,.325],[.327,.438],[.241,.626],[.082,.849],[0,.878]])
     for(const s of sides)rod(bronze,[-.138,.417+neck,s*.311],[.19,.699+neck,s*.127],.03)
     ball(gold,0,neck+.891,0,.081,.103,.081)
   }else{
     const king=type==='K'
     lathe(white,0,neck,0,[[.24,.06],[.299,.23],[.359,.355],[.344,.451],[.23,.53],[.165,.631],[0,.631]])
     lathe(gold,0,neck,0,[[.31,.24],[.361,.303],[.401,.39],[.382,.416],[.331,.394]])
     for(let k=0;k<10;k++){
       const a=tau*k/10,h=neck+.563+(k%2===0?.139:0)
       rod(gold,[.314*cos(a),neck+.34,.314*sin(a)],[.43*cos(a),h,.43*sin(a)],.107,.019)
       ball(gold,.43*cos(a),h,.43*sin(a),.046,.062,.046)
       ball(bronze,.39*cos(a),neck+.336,.39*sin(a),.043,.053,.043)
     }
     if(king){
       box(white,0,neck+.842,0,.131,.604,.12)
       box(white,0,neck+.917,0,.496,.109,.121)
       ball(gold,0,neck+.917,0,.091,.09,.09)
     }else{
       ball(gold,0,neck+.704,0,.156,.21,.156)
       ball(cyan,0,neck+.881,0,.06,.085,.06)
     }
   }
   const proto=new T.Group()
   flush(proto)
   models[type]=proto
   const rival=proto.clone()
   rival.children.forEach(o=>{if(o.material===white)o.material=black})
   rival.rotation.y=PI
   models[type.toLowerCase()]=rival
 }
 const shadowCanvas=document.createElement('canvas')
 shadowCanvas.width=shadowCanvas.height=128
 const ink=shadowCanvas.getContext('2d')
 const shade=ink.createRadialGradient(64,64,11,64,64,64)
 shade.addColorStop(0,'#010305f8');shade.addColorStop(.37,'#010305cb');shade.addColorStop(.56,'#01030547');shade.addColorStop(1,'#01030500')
 ink.fillStyle=shade;ink.fillRect(0,0,128,128)
 const ao=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false})
 const shadow=new T.Mesh(new T.PlaneGeometry(2.28,2.28),ao);shadow.rotation.x=-PI/2;shadow.position.y=.007
 const units=new Map(),moves=[]
 let hover=-1,near=-1,restart=-100,last='',released=-1
 function rebuild(from=-1,to=-1){
   for(const {mesh,x,z} of moves)mesh.position.set(x,0,z)
   moves.length=0
   const old=new Map(units)
   for(const [n,p] of units)if(p.letter!==game.board[n]){
      court.remove(p.mesh);units.delete(n)
   }
   game.board.forEach((letter,n)=>{
     if(!letter||units.has(n))return
     const [x,z]=origin(n),mesh=models[letter].clone()
     mesh.name=letter+' · '+tileName(n)
     mesh.position.set(x,0,z);mesh.add(shadow.clone());court.add(mesh)
     units.set(n,{letter,mesh})
     if(n===to&&from>=0){
       const [a,b]=origin(from)
       moves.push({mesh,x,z,a,b,start:clock.value})
       mesh.position.set(a,0,b)
     }else if(from>=0&&letter.toUpperCase()==='R'&&old.get(from)?.letter.toUpperCase()==='K'){
       const a=n%8===3?-7:7
       moves.push({mesh,x,z,a,b:z,start:clock.value})
     }
   })
 }
 rebuild()
 ctx.barriers?.push((x,z)=>{
   const n=square(x,z)
   if(n<0||n===released||!game.board[n])return false
   const [a,b]=origin(n)
   return (x-a)**2+(z-b)**2<(game.board[n].toUpperCase()==='P'?.395:.59)
 })
 // Overhead play has a flat board with engraved piece emblems, avoiding
 // occlusion from the crowns when the view is directly above a piece.
 const iconLayer=new T.Group()
 scene.add(iconLayer)
 const emblems={}
 for(const letter of Object.keys(models)){
   const light=letter===letter.toUpperCase()
   const cv=document.createElement('canvas');cv.width=cv.height=256
   const pen=cv.getContext('2d'),fill=light?'#eee5cc':'#15232c',edge=light?'#433628':'#dac698'
   pen.lineWidth=5;pen.strokeStyle=edge;pen.fillStyle=fill;pen.lineJoin='round'
   pen.beginPath();pen.arc(128,128,113,0,tau);pen.fill();pen.stroke()
   pen.beginPath();pen.arc(128,128,100,0,tau);pen.lineWidth=2;pen.stroke()
   pen.fillStyle=edge;pen.strokeStyle=edge;pen.lineWidth=6
   const disc=(x,y,r)=>{pen.beginPath();pen.arc(x,y,r,0,tau);pen.fill()}
   function path(coords){
     pen.beginPath();for(const [x,y] of coords)pen.lineTo(x,y)
     pen.closePath();pen.fill()
   }
   const kind=letter.toUpperCase()
   const base=kind==='P'?39:54
   pen.fillRect(128-base,178,base*2,10)
   if(kind!=='N')path([[128-base+4,173],[128+base-4,173],[145,131],[146,100],[110,100],[111,131]])
   switch(kind){
    case 'R':
      pen.fillRect(94,80,68,80);pen.fillRect(82,87,92,24)
      for(let k=0;k<3;k++)pen.fillRect(82+k*36,65,20,28)
      break
    case 'P':disc(128,97,29);break
    case 'K':
      pen.fillRect(121,49,14,62);pen.fillRect(99,65,58,12)
      disc(104,109,22);disc(152,109,22);break
    case 'Q':
      path([[74,84],[104,112],[106,65],[128,103],[154,65],[153,112],[182,84],[165,138],[91,138]])
      for(const [x,y] of [[74,84],[106,65],[154,65],[182,84],[128,55]])disc(x,y,8)
      break
    case 'B':
      disc(128,56,8);path([[128,61],[160,104],[143,130],[111,130],[96,104]])
      pen.fillStyle=fill;path([[151,80],[123,112],[139,77]]);break
    case 'N':
      path([[72,173],[96,142],[114,106],[81,128],[65,114],[97,82],[94,53],[117,69],[138,62],[173,92],[180,145],[170,173]])
      pen.fillStyle=fill;disc(106,89,4);break
   }
   const icon=new T.CanvasTexture(cv);icon.colorSpace=T.SRGBColorSpace
   const mat=new T.MeshBasicMaterial({map:icon,transparent:true,depthWrite:false})
   const mesh=new T.Mesh(new T.PlaneGeometry(1.63,1.63),mat);mesh.rotation.x=-PI/2
   emblems[letter]=mesh
 }
 const iconSlots=[]
 function refreshIcons(){
   for(const mesh of iconSlots)iconLayer.remove(mesh)
   iconSlots.length=0
   game.board.forEach((letter,n)=>{
     if(!letter)return
     const [x,z]=origin(n),mesh=emblems[letter].clone()
     mesh.position.set(x,.118,z);iconSlots.push(mesh);iconLayer.add(mesh)
   })
 }
 refreshIcons()
 function mark(color){
   const m=new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:T.DoubleSide})
   const mesh=new T.Mesh(new T.RingGeometry(.804,.873,48),m)
   mesh.rotation.x=-PI/2;mesh.visible=false;scene.add(mesh)
   return mesh
 }
 const cursor=mark(new T.Color(1.68,.84,.23)),picked=mark(new T.Color(.18,1.44,1.94))
 const legal=Array.from({length:28},()=>mark(new T.Color(.32,1.35,.78)))
 const setMarker=(mesh,n)=>{
   mesh.visible=n>=0
   if(!mesh.visible)return
   const [x,z]=origin(n)
   mesh.position.set(x,.078,z)
 }
 const camera=ctx.camera,ray=new T.Raycaster(),aim=new T.PerspectiveCamera()
 const floor=new T.Plane(new T.Vector3(0,1,0),0)
 const canvas=ctx.renderer?.domElement
 ctx.boardView=false
 const updateTargets=()=>{
   const targets=game.targets
   setMarker(picked,game.selected)
   legal.forEach((ring,j)=>{
     const n=targets[j]??-1
     setMarker(ring,n)
     if(n<0)return
     if(game.board[n])ring.material.color.setRGB(2.3,.38,.1)
     else ring.material.color.setRGB(.29,1.39,.74)
     ring.scale.setScalar(game.board[n]?1.05:.51)
   })
 }
 function turn(n){
   if(n<0||!ctx.active)return
   const from=game.selected
   if(game.play(n)){
     last=tileName(from)+' → '+tileName(n)
     rebuild(from,n);refreshIcons()
     if(near>=0&&game.board[near])released=near
   }
   restart=-100;updateTargets()
 }
 ctx.action=()=>turn(ctx.boardView?hover:near)
 function point(event){
   if(!ctx.active||!ctx.boardView)return -1
   const rect=canvas.getBoundingClientRect()
   ray.setFromCamera(new T.Vector2((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2),aim)
   const p=ray.ray.intersectPlane(floor,scratch)
   return p?square(p.x,p.z):-1
 }
 canvas?.addEventListener('pointermove',e=>{if(ctx.active&&ctx.boardView)hover=point(e)})
 canvas?.addEventListener('pointerdown',e=>{
   if(!ctx.active||!ctx.boardView||e.button>0)return
   e.preventDefault()
   hover=point(e);turn(hover)
 })
 window.addEventListener('keydown',event=>{
   if(!ctx.active||event.code!=='KeyY'||event.repeat||event.ctrlKey||event.metaKey||event.altKey)return
   event.preventDefault()
   if(event.shiftKey){
     if(clock.value-restart<3){
       game.reset();last='';rebuild();refreshIcons();updateTargets();restart=-100
       if(near>=0&&game.board[near])released=near
     }else restart=clock.value
   }else{
     ctx.boardView=!ctx.boardView;hover=-1;restart=-100
   }
 })
 ctx.updates.push((time,dt,cam)=>{
   if(!ctx.active)return
   clock.value=time
   sparks.position.y=.24*sin(time*.34)
   const view=!!ctx.boardView
   architecture.visible=tongues.visible=!view;iconLayer.visible=view
   const pos=cam.position
   near=square(pos.x,pos.z)
   if(near!==released)released=-1
   if(view){
     const aspect=camera.aspect
     const distance=22/Math.min(1,Math.max(.2,aspect))
     camera.position.set(0,distance,0);camera.rotation.set(-PI/2,0,0,'YXZ')
     camera.fov=55;camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
     aim.copy(camera);aim.updateMatrixWorld(true)
   }
   for(const [n,p] of units){
     p.mesh.visible=!view
     p.mesh.position.y=game.selected===n?.24+.063*sin(time*3.47):0
   }
   for(let i=moves.length-1;i>=0;i--){
     const m=moves[i],a=Math.max(0,Math.min(1,(time-m.start)*1.12)),t=a*a*(3-2*a)
     m.mesh.position.set(m.a+(m.x-m.a)*t,.83*sin(t*PI),m.b+(m.z-m.b)*t)
     if(a===1)moves.splice(i,1)
   }
   const active=view?hover:near
   setMarker(cursor,active)
   cursor.scale.setScalar(1.083)
   picked.material.opacity=.79+sin(time*4.51)*.19
   cursor.material.opacity=.68+sin(time*4.51)*.14
   const selected=game.selected>=0?' · '+tileName(game.selected)+' selected':''
   const history=game.selected<0&&last?' · '+last:''
   const verb=game.selected<0?'select':'move'
   const instruction=view?'Click to '+verb+' · Y return':(near>=0?'Space '+verb+' '+tileName(near)+' · ':'')+'Y play overhead'
   ctx.tip(clock.value-restart<3?'Shift + Y again to restart':game.label+selected+history+' · '+instruction+(view?' · Shift + Y new game':''))
 })
}
