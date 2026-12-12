// Lost things, in a separate 20 × 30 metre interior. All positions are local.
import {masonryKit} from './bridge.js'
import {ageOak,metalwork} from './artisan.js'
import {portraits} from './portraits.js'
import {abrade,agePaper} from './library.js'
import {liveGlass} from './windows.js'

export function build(ctx){
  const {THREE:T,scene,materials,rect,circle,updates}=ctx
  const {sin,cos,PI}=Math,tau=2*PI,sides=[-1,1]
  let seed=41933
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const clock={value:0},doorLight={value:0},eye={value:new T.Vector3(0,1.74,13)}
  // Coordinates are shared with the candle stands and the cabinet below.
  // Only nearby lights are evaluated. The floor additionally receives
  // broken, glossy images of the candelabra and the opening in the wardrobe.
  function illuminate(mat,polished=false){
    mat.customProgramCacheKey=()=>polished?'attic-floor':'attic'
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{atticTime:clock,portal:doorLight,atticEye:eye})
      shader.vertexShader='varying vec3 atticP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n atticP=position;')
      shader.fragmentShader=`
        varying vec3 atticP;
        uniform float atticTime,portal;
        uniform vec3 atticEye;
        float pool(vec3 d,vec3 n){
          float w=dot(d,d);
          return (.19+.81*max(0.,dot(n,d)*inversesqrt(w+.0001)))*(1.-smoothstep(13.,40.,w))/(.48+w);
        }
      `+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 p=atticP;
        vec3 N=normalize(normal*mat3(viewMatrix));
        vec3 V=normalize(atticEye-p);
        vec3 amber=vec3(1.,.485,.143);
        vec3 blue=vec3(.34,.68,.96);
        float z=clamp(floor(p.z/5.6),-2.,1.)*5.6+2.8;
        float side=p.x<0.?-1.:1.;
        float flutter=.95+.042*cos(atticTime*5.18+z)+.031*cos(atticTime*8.76+side);
        float warm=pool(vec3(1.74*side,2.03,z+1.34)-p,N)*2.57;
        warm+=pool(vec3(5.27*side,3.24,z-1.)-p,N)*2.12;
        warm+=pool(vec3(2.18*side,2.6,-11.74)-p,N)*3.9;
        warm+=pool(vec3(0.,6.47,z)-p,N)*3.2;
        warm+=pool(vec3(side*2.24,2.23,14.34)-p,N)*2.78;
        float cool=pool(vec3(8.9*side,8.67,z)-p,N)*6.2;
        cool+=pool(vec3(0.,8.,-12.9)-p,N)*8.;
        float violet=pool(vec3(.0,1.79,-10.58)-p,N)*portal*5.;
        float edge=pow(1.-clamp(dot(N,V),0.,1.),3.);
        vec3 bounce=vec3(.064,.082,.108)+amber*warm*flutter+blue*cool+violet*vec3(.45,.36,1.);
        outgoingLight=outgoingLight*.32+diffuseColor.rgb*bounce+.024*edge*bounce;
        ${polished?`
          vec3 R=reflect(-V,normalize(vec3(.38*N.x,1.,.38*N.z)));
          vec3 shimmer=vec3(0.);
          for(int i=0;i<4;i++){
            float c=float(i)*5.6-8.4;
            for(int k=0;k<2;k++){
              float dir=k==0?-1.:1.;
              vec3 lamp=normalize(vec3(1.74*dir,2.03,c+1.34)-p);
              float h=max(0.,dot(R,lamp));
              shimmer+=amber*(.43*pow(h,540.)+.041*pow(h,43.));
            }
            shimmer+=blue*.055*pow(max(0.,dot(R,normalize(vec3(8.9*side,8.67,c)-p))),87.);
          }
          vec3 opening=normalize(vec3(0.,1.8,-10.7)-p);
          shimmer+=vec3(.21,.45,1.)*portal*pow(max(0.,dot(R,opening)),65.);
          outgoingLight+=shimmer*(.08+.92*pow(1.-abs(V.y),1.9))*(.22+texture2D(map,vMapUv).r*3.);
        `:''}
        #include <opaque_fragment>`)
    }
    return mat
  }
  function tile(w,h,draw){
    const c=document.createElement('canvas');c.width=w;c.height=h
    const g=c.getContext('2d');draw(g,w,h)
    const map=new T.CanvasTexture(c)
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    return map
  }
  const stone=illuminate(materials.stone.clone()),trim=illuminate(materials.trim.clone())
  stone.color.setHex(0xa3998a);trim.color.setHex(0xd5c1a3)
  const material=(color,emissive=0,metalness=0)=>illuminate(new T.MeshStandardMaterial({color,emissive,metalness}))
  const wood=material(0x76543b),dark=material(0x392e2a),lightWood=material(0x99724b)
  const bronze=material(0x998054,0x100900,.32),gold=material(0xf1d08b,0x211405,.41),iron=material(0x45423b,0,.44)
  const wine=material(0x702637),green=material(0x2d574e),indigo=material(0x39446a)
  ageOak(wood,dark,lightWood,wine,green,indigo)
  metalwork(bronze,gold,iron)
  const wax=material(0xf0d495,0x834310)
  const fire=new T.MeshBasicMaterial({color:new T.Color(5.7,2.3,.46)})
  const magic=new T.MeshBasicMaterial({color:new T.Color(.43,1.71,3.14)})
  const kit=masonryKit({...ctx,materials:{stone,trim,glass:fire}})
  const {box:regular,arch,face}=kit
  const carved=new Set([wood,dark,lightWood,wine,green,indigo])
  // Each solid timber has its own hand-planed arrises. Narrow steps at
  // the upper and lower limits catch light on the rounded chest lids.
  function box(m,x,z,y,Y,w,d,angle=0,curl=0){
    if(!angle&&!curl&&(!carved.has(m)||Math.max(w,d,Y-y)<.28||Math.min(w,d,Y-y)<.037))
      return regular(m,x,z,y,Y,w,d)
    const h=Y-y,r=Math.min(.034,w*.16,d*.16,h*.24)
    const u=w*.5,v=d*.5,ca=cos(angle),sa=sin(angle),offset=rand()*3
    const corners=[[1,1],[-1,1],[-1,-1],[1,-1]]
    const outline=[]
    for(const [a,b] of corners){
      const bevel=r*(1.44+rand()*1.87)+(curl?.012*rand():0)
      const q=[a*(u-bevel),b*v],p=[a*u,b*(v-bevel)]
      if(a===b)outline.push(p,q)
      else outline.push(q,p)
    }
    function pt(i,dy,gap){
      let [a,b]=outline[i%8]
      a-=gap*Math.sign(a);b-=gap*Math.sign(b)
      const bend=curl*Math.max(0,a/u+b/v-1)
      return [x+ca*a+sa*b,y+dy+bend,z+ca*b-sa*a]
    }
    let edge=0
    for(let i=0;i<8;i++){
      const n=i+1
      const d0=pt(i,0,0),d1=pt(n,0,0)
      const span=Math.hypot(d0[0]-d1[0],d0[2]-d1[2])
      for(const [a,b,g,f] of [[0,r,r,0],[r,h-r,0,0],[h-r,h,0,r]]){
        face(m,pt(n,a,g),pt(i,a,g),pt(i,b,f),pt(n,b,f),
          [[offset+edge+span,y+a],[offset+edge,y+a],[offset+edge,y+b],[offset+edge+span,y+b]])
      }
      const a=pt(i,h,r),b=pt(n,h,r)
      const tex=p=>[p[0],p[2]]
      face(m,[x,Y,z],b,a,[x,Y,z],[[x,z],tex(b),tex(a),[x,z]])
      const A=pt(i,0,r),B=pt(n,0,r)
      face(m,[x,y,z],A,B,[x,y,z],[[x,z],tex(A),tex(B),[x,z]])
      edge+=span
    }
  }
  // Lathed profiles with only the two outer caps. Joining consecutive
  // sections keeps even the small bottles and candlesticks inexpensive.
  function lathe(mat,x,y,z,profile,n=8,k=1){
    const point=(a,r,h)=>[x+sin(a)*r*k,y+h*k,z+cos(a)*r*k]
    for(let j=1;j<profile.length;j++){
      const [r,h]=profile[j-1],[R,H]=profile[j]
      const w=(Math.max(r,R)*tau/n)*k
      for(let i=0;i<n;i++){
        const a=i*tau/n,b=(i+1)*tau/n
        face(mat,point(a,r,h),point(b,r,h),point(b,R,H),point(a,R,H),
          [[i*w,h],[(i+1)*w,h],[(i+1)*w,H],[i*w,H]])
      }
    }
  }
  const post=(m,x,z,y,Y,r,R=r,n=8)=>kit.drum(m,x,z,y,Y,r,R,n,false)
  function stick(mat,A,B,r,R=r,n=5){
    const a=new T.Vector3(...A),b=new T.Vector3(...B),u=b.clone().sub(a).normalize()
    const v=new T.Vector3(0,1,0)
    if(Math.abs(u.y)>.94)v.set(1,0,0)
    v.cross(u).normalize()
    const w=u.clone().cross(v)
    const p=(P,i,d)=>P.clone().addScaledVector(v,cos(tau*i/n)*d).addScaledVector(w,sin(tau*i/n)*d).toArray()
    for(let i=0;i<n;i++)face(mat,p(a,i,r),p(a,i+1,r),p(b,i+1,R),p(b,i,R),[[0,0],[r,0],[r,1],[0,1]])
  }
  const uv=[[0,0],[1,0],[1,1],[0,1]]
  function panel(m,x,y,z,w,h,s=1,side=false){
    const p=(u,v)=>side?[x,y+v,z-u*s]:[x+u*s,y+v,z]
    face(m,p(-w/2,0),p(w/2,0),p(w/2,h),p(-w/2,h),uv)
  }
  const islands=[-8.4,-2.8,2.8,8.4]
  const floorMap=tile(1024,1536,(g,w,h)=>{
    g.fillStyle='#281f1a';g.fillRect(0,0,w,h)
    for(let j=0;j<30;j++)for(let i=0;i<20;i++){
      const x=i*51.2,y=j*51.2,tone=99+rand()*46
      g.fillStyle='rgb('+tone+','+tone*.94+','+tone*.82+')'
      g.beginPath();g.roundRect(x+.8,y+.9,49.7,49.5,1+rand()*2.5);g.fill()
      g.strokeStyle='rgba(240,216,187,.35)';g.lineWidth=.75
      g.beginPath();g.moveTo(x+2,y+49);g.lineTo(x+2,y+2);g.lineTo(x+49,y+2);g.stroke()
      if(rand()<.25){
        let t=x+36;g.strokeStyle='#332622';g.beginPath();g.moveTo(t,y)
        for(let i=0;i<10;i++){t+=rand()*8-6;g.lineTo(t,y+(i+1)*5)}
        g.stroke()
      }
    }
    for(const x of [3.49,-3.49])for(const z of islands){
      const X=(x+10)*51.2,Y=(z+15)*51.2
      const ao=g.createRadialGradient(X,Y,54,X,Y,182)
      ao.addColorStop(0,'rgba(9,6,3,.9)');ao.addColorStop(1,'rgba(9,6,3,0)')
      g.fillStyle=ao;g.fillRect(X-185,Y-185,370,370)
    }
    const data=g.getImageData(0,0,w,h)
    for(let i=0;i<w*h;i++){
      const v=rand()*32-16+8*cos(i%w*.045+i/w*.11)+4*cos(i%w*.32)*sin(i/w*.22)
      for(let j=0;j<3;j++)data.data[4*i+j]+=v
    }
    g.putImageData(data,0,0)
  })
  const floor=illuminate(new T.MeshStandardMaterial({map:floorMap,bumpMap:floorMap,bumpScale:.069,roughness:.34}),true)
  face(floor,[-10,0,15],[10,0,15],[10,0,-15],[-10,0,-15],uv)
  const glass=new T.MeshBasicMaterial({map:tile(256,512,g=>{
    g.fillStyle='#131926';g.fillRect(0,0,256,512)
    for(let j=0;j<34;j++)for(let i=-1;i<16;i++){
      const x=17*i+(j%2)*8.5,y=j*16
      g.fillStyle='hsl('+(192+rand()*35)+' 29% '+(42+rand()*25)+'%)'
      g.beginPath();g.moveTo(x,y-14);g.lineTo(x+8,y);g.lineTo(x,y+14);g.lineTo(x-8,y);g.fill()
    }
    g.fillStyle='#120f0e'
    for(const x of [80,170])g.fillRect(x,0,6,512)
    for(const y of [164,339])g.fillRect(0,y,256,5)
  })})
  liveGlass(glass,'suite',{stained:true})
  box(dark,0,0,13.91,14,20,30)
  for(const s of sides){
    box(stone,s*10.09,0,-.02,14,.18,30)
    box(stone,0,s*15.1,-.02,14,20,.2)
    for(const z of islands){
      panel(glass,s*9.94,6.36,z,3.02,4.97,-s,true)
      box(trim,s*9.82,z,6.16,6.39,.34,3.65)
      arch(s*9.81,z,true,9.12,1.52,2.25,.24,11.74,.48)
      for(const a of sides)post(trim,s*9.76,z+a*1.58,6.35,9.18,.161)
    }
    for(const x of [-4.65,0,4.65]){
      panel(glass,x,6.87,s*14.92,3.22,5.1,-s)
      arch(x,s*14.81,false,9.35,1.59,2.55,.29,12.24,.48)
      box(trim,x,s*14.8,6.61,6.9,3.72,.39)
      for(const a of sides)post(trim,x+a*1.63,s*14.79,6.84,9.38,.154)
    }
    for(const y of [.14,5.86,11.68]){
      box(trim,s*9.87,0,y,y+.26,.41,30)
      box(trim,0,s*14.86,y,y+.26,20,.41)
    }
    for(const z of [-14.2,-11.2,-5.6,0,5.6,11.2,14.2]){
      const x=9.57*s
      post(stone,x,z,0,11.66,.41,.35,10)
      for(const d of sides)post(trim,x-s*.25,z+d*.23,0,8.45,.14)
      for(const y of [.21,.54,6.13,8.32])kit.drum(trim,x,z,y,y+.19,.52,.53,10,true)
      const p=t=>[x*(1-t*t),8.54+5.13*(1.64*t-.64*t*t),z]
      for(let i=0;i<10;i++)stick(trim,p(i/10),p((i+1)/10),.23,.23,8)
      stick(dark,[s*9.58,8.39,z],[s*6,10.97,z],.214)
      stick(wood,[s*9.61,10.94,z],[0,10.94,z],.16)
      stick(wood,[s*4.2,11,z],[s*4.2,13.72,z],.13)
    }
    for(const a of [1,3,6,9])box(wood,s*a,0,13.55,13.89,.29,30)
  }
  // Wrought, nail-studded oak doors. The exit remains flush with the south wall.
  arch(0,14.59,false,3.28,1.92,2.36,.43,6.42,.86)
  for(let i=-8;i<=8;i++)box(i%2?dark:wood,i*.224,14.79,0,5.8,.222,.206)
  for(const s of sides){
    box(trim,s*1.97,14.51,0,3.32,.43,.85)
    box(dark,s*.083,14.644,0,5.33,.141,.086)
    for(const y of [.47,1.4,2.56,3.46]){
      box(iron,.92*s,14.586,y,y+.119,1.72,.087)
      for(let j=0;j<6;j++)stick(bronze,[(.25+.26*j)*s,y+.06,14.539],[(.25+.26*j)*s,y+.06,14.491],.036,.022)
    }
    box(bronze,s*.355,14.525,1.13,1.766,.252,.101)
    stick(gold,[s*.355,1.23,14.39],[s*.355,1.61,14.39],.041)
  }
  // Furniture
  const paintings=portraits(T)
  const covers=[wine,wood,green,indigo,dark,lightWood]
  const shelves=illuminate(new T.MeshLambertMaterial({map:tile(1024,1024,g=>{
    const colors=['#703329','#44402e','#2f4c46','#813422','#714b2c','#304660','#98552e','#45313a']
    g.fillStyle='#1e130e';g.fillRect(0,0,1024,1024)
    for(let row=1;row<=6;row++)for(let x=0;x<1024;){
      const y=row*1024/6,w=19+rand()*46,h=82+rand()*76
      if(rand()<.062){x+=w*.8;continue}
      g.save()
      const lean=rand()<.22?(rand()-.5)*.183:0
      g.transform(1,0,lean,1,-lean*y,0)
      g.fillStyle=colors[rand()*8|0];g.fillRect(x+1,y-h,w-2,h)
      g.fillStyle='#dfb06a'
      for(const line of [.08,.11,.77,.89])g.fillRect(x+2,y-h*line,w-4,2)
      g.fillStyle='#2e221d';g.fillRect(x+3,y-h*.74,w-6,h*.27)
      g.fillStyle='#c99e66';g.font='bold 10px Georgia,serif';g.textAlign='center'
      g.fillText(['LUNA','MAGIA','ASTRA','ARCANA'][rand()*4|0],x+w/2,y-h*.63,w-9)
      g.fillText('VOL. '+(row+1),x+w/2,y-h*.52,w-10)
      g.beginPath();g.arc(x+w/2,y-h*.29,5,0,tau);g.fill()
      const v=g.createLinearGradient(x,0,x+w,0)
      v.addColorStop(0,'rgba(0,0,0,.7)');v.addColorStop(.32,'rgba(252,209,136,.14)');v.addColorStop(1,'rgba(0,0,0,.6)')
      g.fillStyle=v;g.fillRect(x,y-h,w,h)
      g.translate(x,y-h);abrade(g,w,h,rand,true);g.restore()
      x+=w+rand()*2.23
    }
  }),emissive:0x463220}))
  shelves.emissiveMap=shelves.map
  const paper=tile(512,256,g=>{
    for(let i=0;i<256;i++){
      const l=142+rand()*98
      g.fillStyle='rgb('+l+','+l*.814+','+l*.55+')';g.fillRect(0,i,512,1)
    }
    for(let j=0;j<7700;j++){
      g.fillStyle='rgba(70,30,15,.3)';g.fillRect(rand()*512,rand()*256,rand()*3,1)
    }
    agePaper(g,512,256,rand)
  })
  paper.wrapS=paper.wrapT=T.RepeatWrapping;paper.repeat.set(2,6)
  const leaves=illuminate(new T.MeshLambertMaterial({map:paper}))
  const hides=Array.from({length:5},(_,i)=>{
    const map=tile(512,256,g=>{
      g.fillStyle=['#64302b','#27514d','#475530','#362644','#623d22'][i]
      g.fillRect(0,0,512,256)
      g.strokeStyle='#d4ac64';g.lineWidth=3
      for(const n of [13,23,43])g.strokeRect(n,n,512-2*n,256-2*n)
      for(let k=0;k<3;k++){g.beginPath();g.arc(256,128,38+k*8,0,tau);g.stroke()}
      abrade(g,512,256,rand)
    })
    map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(2.35,3.19)
    return illuminate(new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.007,roughness:.72}))
  })
  function pile(x,y,z,n){
    for(let i=0;i<n;i++){
      const m=hides[rand()*5|0],w=.29+rand()*.27,d=w*(.69+rand()*.19),h=.044+rand()*.08
      const u=x+rand()*.066-.033,b=z+rand()*.049-.024
      const angle=(rand()-.5)*.817
      const place=(material,X,Z,l,H,W,D,c=0)=>box(material,u+X*cos(angle)+Z*sin(angle),b+Z*cos(angle)-X*sin(angle),y+l,y+H,W,D,angle,c)
      place(leaves,0,0,.012,h+.012,w-.024,d-.03)
      place(m,0,0,0,.012,w,d)
      place(m,0,0,h+.012,h+.024,w,d,.017*rand())
      place(m,0,d*.5,0,h+.024,w,.033)
      for(const a of sides){
        place(bronze,w*.37*a,d*.5,.007,h+.012,.011,.038)
        if(rand()<.63)place(gold,w*.32*a,d*.5,.007,h*.56,.008,.038)
      }
      if(rand()<.48)place(leaves,.004,-.012,h*.51,h*.51+.004,w-.015,d-.003,.018)
      y+=h+.024
    }
  }
  function trunk(x,y,z,k,m){
    const c=(mat,u,v,t,w,h,d)=>box(mat,x+u*k,z+t*k,y+v*k,y+(v+h)*k,w*k,d*k)
    c(m,0,0,0,1.28,.724,.776)
    c(dark,0,.519,0,1.30,.055,.79)
    c(bronze,0,.529,0,1.317,.014,.802)
    for(const s of sides){
      c(dark,s*.409,0,0,.118,.746,.806)
      c(bronze,s*.409,.417,.411,.134,.184,.022)
      c(iron,s*.636,.32,0,.064,.09,.334)
      for(const a of sides)for(const b of [0,.61])c(bronze,s*.584,b,a*.359,.14,.115,.089)
    }
    c(gold,0,.374,.411,.135,.22,.052);c(iron,0,.453,.441,.036,.069,.016)
    if(rand()<.36){
      const u=(rand()<.5?-1:1)*.259
      c(bronze,u,.118,.396,.139,.216,.022)
      for(const a of sides)for(const b of sides)c(iron,u+a*.045,.216+b*.071,.407,.016,.016,.016)
    }
    return y+.746*k
  }
  function shelvesAt(x,z,y,k,side){
    const a=side?Math.sign(-x):0
    const pl=(m,u,v,t,w,h,d)=>box(m,x+(side?a*t:u)*k,z+(side?u:t)*k,y+v*k,y+(v+h)*k,(side?d:w)*k,(side?w:d)*k)
    pl(dark,0,0,0,2.56,2.56,.59)
    panel(shelves,x+a*.304*k,y+.08*k,z+(side?0:.304*k),2.39*k,2.4*k,a||1,side)
    for(const t of sides){
      pl(wood,1.226*t,0,.31,.128,2.55,.20)
      for(const v of [.106,2.32])pl(bronze,1.226*t,v,.31,.148,.062,.231)
    }
    for(let i=0;i<=6;i++)pl(lightWood,0,.061+i*.40,.32,2.41,.044,.16)
    pl(wood,0,2.51,0,2.68,.104,.88)
    return y+2.614*k
  }
  function picture(x,y,z,w,h,i){
    panel(paintings[i%paintings.length],x,y,z,w,h)
    box(dark,x,z-.068,y-.088,y+h+.088,w+.18,.124)
    for(const s of sides){
      box(bronze,x+s*w/2,z,y-.04,y+h+.04,.096,.122)
      box(gold,x+s*(w/2+.042),z+.055,y-.07,y+h+.069,.026,.038)
      const Y=y+(s+1)*h*.5
      box(bronze,x,z,Y-.048,Y+.048,w+.148,.122)
      box(gold,x,z+.069,Y-.012,Y+.012,w+.17,.024)
    }
  }
  const flares=[]
  function candles(x,y,z,k=1){
    lathe(bronze,x,y,z,[[.153,0],[.153,.054],[.043,.127],[.034,.351],[.118,.389],[0,.401]],7,k)
    for(const i of [-1,0,1]){
      const u=x+.19*i*k,h=y+(i?.329:.39)*k,len=(.193+rand()*.15)*k
      if(i)stick(bronze,[x,y+.184*k,z],[u,h,z],.027*k)
      kit.drum(gold,u,z,h,h+.04*k,.084*k,.088*k,7,true)
      kit.drum(wax,u,z,h+.04*k,h+len,.047*k,.039*k,7,true)
      lathe(fire,u,h+len,z,[[0,.002],[.034,.044],[.018,.112],[0,.158]],5,k)
      flares.push([u,h+len+.07*k,z,k*1.63])
    }
  }
  function curio(x,y,z,k,type){
    if(type===0){
      // Brass domed birdcage with a tiny captive glimmer.
      lathe(bronze,x,y,z,[[.38,0],[.38,.124],[.34,.168],[0,.168]],12,k)
      for(let i=0;i<12;i++){
        const t=i*PI/6,p=(r,h)=>[x+r*k*cos(t),y+h*k,z+r*k*sin(t)]
        stick(gold,p(.339,.15),p(.339,.77),.013*k)
        stick(bronze,p(.339,.77),p(.236,.966),.016*k)
        stick(gold,p(.236,.966),p(.01,1.07),.016*k)
      }
      for(const h of [.23,.77])post(bronze,x,z,y+h*k,y+(h+.027)*k,.35*k,.35*k,12)
      lathe(magic,x,y,z,[[0,.46],[.073,.55],[0,.64]],8,k)
      flares.push([x,y+.54*k,z,1.58*k])
    }else if(type===1){
      lathe(green,x,y,z,[[.18,0],[.33,.125],[.41,.43],[.32,.74],[.12,.823],[.10,1.07],[.19,1.12],[.19,1.17]],12,k)
      for(const [r,h] of [[.34,.17],[.42,.42],[.13,.824],[.20,1.14]])post(gold,x,z,y+h*k,y+(h+.035)*k,r*k,r*k,12)
    }else{
      // Terrestrial globes with meridian rings.
      lathe(dark,x,y,z,[[.28,0],[.28,.054],[.055,.12],[.055,.41],[0,.43]],8,k)
      lathe(type===2?indigo:green,x,y,z,Array.from({length:9},(_,i)=>[.394*sin(i*PI/8),.704-.394*cos(i*PI/8)]),12,k)
      const p=t=>[x+.419*k*cos(t),y+(.704+.413*sin(t))*k,z+.116*k*sin(t)]
      for(let i=0;i<22;i++)stick(bronze,p(i*tau/22),p((i+1)*tau/22),.019*k)
      post(gold,x,z,y+.68*k,y+.712*k,.421*k,.421*k,14)
    }
  }
  for(const s of sides){
    for(let j=0;j<4;j++){
      const z=islands[j]
      for(const dz of sides){
        const t=z+1.33*dz
        let y=shelvesAt(s*9.18,t,0,1,true)
        y=shelvesAt(s*9.18,t,y,.97,true)
        if(rand()>.27)curio(s*9.1,y,t,.86,rand()*4|0)
        rect(9.16*s,t,1.31,2.61)
      }
      const x=s*3.54
      rect(x,z,4.19,3.45)
      // Several separate furniture piles form each island. They step down
      // toward the aisle, leaving the small objects within arm's reach.
      for(let i=0;i<3;i++)for(let b=0;b<3;b++){
        if(b===2||i===2&&b===0)continue
        const u=s*(2.09+i*1.43),t=z+(b-1)*1.09
        const n=(i===1?3:1)+Math.floor(rand()*(i===0?2:4))
        let y=0
        for(let p=0;p<n;p++)y=trunk(u+(rand()-.5)*.112,y,t+(rand()-.5)*.095,1.025-p*.054,covers[rand()*6|0])
        const type=(i+b+j+(s+1))%6
        if(i===0&&b===2)candles(u,y,t,.92)
        else if(type===0)pile(u,y,t,5+Math.floor(rand()*5))
        else if(type===1)picture(u,y+.04,t,.89,1.15,j+i*3)
        else curio(u,y,t,.88+rand()*.49,type-2)
      }
      // Tall dressers, bookcases and framed relics break the stacks of luggage.
      const top=shelvesAt(x,z+1.32,0,.94,false)
      const high=shelvesAt(x,z+1.32,top,.89,false)
      if(j%2===0)picture(x,high+.03,z+1.36,1.53,1.79,4+j+s)
      else for(let i=-1;i<=1;i++)curio(x+i*.77,high,z+1.34,.8,i+1)
      const plinth=(u,t,h)=>{
        box(dark,u,t,0,h,.429,.426)
        for(const y of [.087,h*.43,h-.19])box(bronze,u,t,y,y+.074,.481,.481)
        box(wood,u,t,h,h+.109,.564,.564)
        candles(u,h+.11,t,.95)
      }
      plinth(s*1.66,z+1.37,1.233)
      plinth(s*5.53,z-.99,2.46)
    }
    for(const z of [-11.74,14.27]){
      const u=s*2.26
      post(trim,u,z,0,1.75,.165,.14)
      kit.drum(bronze,u,z,1.75,1.843,.252,.307,8,true)
      candles(u,1.84,z,1.18);circle(u,z,.31)
    }
    for(let i=0;i<2;i++){
      const x=s*(4.35+i*3.08)
      const h=shelvesAt(x,-14.24,0,1.14,false)
      picture(x,h+.26,-14.31,1.61,2.25,9+i+s)
      rect(x,-14.24,3,1.17)
      for(let k=0;k<3;k++){
        const u=x+(k-1)*1.21
        let y=0
        for(let p=0;p<2+(i+k)%3;p++)y=trunk(u,y,13.87,.9,covers[rand()*6|0])
        pile(u,y,13.87,3+k)
      }
      rect(x,13.87,3.6,1.04)
    }
  }
  // Cabinet
  const Z=-11.38,doors=[]
  rect(0,Z,3.18,1.64)
  box(dark,0,Z-.67,.04,4.04,2.89,.16)
  for(const y of [0,.246,3.74,3.92]){
    box(wood,0,Z,y,y+.16,3.046,1.55)
    box(bronze,0,Z,y+.114,y+.157,3.10,1.59)
  }
  for(const s of sides){
    box(dark,s*1.342,Z,.27,3.86,.215,1.34)
    for(const b of sides){
      const x=s*1.343,z=Z+b*.675
      post(wood,x,z,.12,4.12,.159,.144)
      for(const y of [.46,.71,3.39,3.68,4.02])kit.drum(gold,x,z,y,y+.092,.183,.16,10,true)
      lathe(wood,x,4.12,z,[[.14,0],[.119,.32],[.164,.47],[.125,.57],[0,1.07]],8)
    }
    const p=f=>[s*1.39*(1-f*f),4.05+f*(2.1-.6*f),Z+.65]
    for(let j=0;j<9;j++)stick(bronze,p(j/9),p((j+1)/9),.102,.103,7)
    stick(wood,[1.34*s,4,Z+.38],[0,5.56,Z+.38],.106)
    const leaf=new T.Group()
    leaf.position.set(1.209*s,0,Z+.716)
    scene.add(leaf);doors.push({leaf,s})
    const door=masonryKit({...ctx,scene:leaf})
    const x=-.598*s
    door.box(dark,x,0,.38,3.729,1.193,.137)
    for(let i=0;i<7;i++)door.box(wood,x+(i-3)*.153,.08,.46,3.66,.15,.073)
    for(const a of sides){
      const u=x+a*.523
      door.box(lightWood,u,.118,.42,3.71,.103,.083)
      door.box(gold,u,.17,.49,3.62,.026,.023)
    }
    for(const y of [.49,1.46,3.59]){
      door.box(wood,x,.131,y,y+.076,1.15,.083)
      door.box(bronze,x,.179,y+.024,y+.045,1.115,.034)
    }
    for(const y of [.66,1.82,3.36]){
      door.box(iron,x+s*.23,.188,y,y+.078,.694,.041)
      for(let k=0;k<4;k++)door.box(gold,x+s*(k*.184-.033),.219,y+.013,y+.063,.051,.032)
    }
    door.arch(x,.159,false,2.83,.369,.574,.051,0,.142,9)
    for(const a of sides)door.drum(bronze,x+a*.387,.161,1.58,2.851,.042,.037,7,true)
    door.box(bronze,x-s*.362,.212,1.259,1.703,.168,.059)
    door.drum(gold,x-s*.362,.302,1.34,1.62,.047,.047,8,true)
    door.finish('Cabinet doors')
  }
  const sigil=new T.Mesh(new T.TorusGeometry(.407,.042,8,32),gold)
  sigil.position.set(0,4.54,Z+.703);scene.add(sigil)
  for(let i=0;i<8;i++){
    const p=t=>[.364*cos(t),4.54+.364*sin(t),Z+.704]
    stick(gold,p(i*PI/4),p((i+3)*PI/4),.016)
  }
  const passage=new T.Mesh(new T.PlaneGeometry(2.543,3.46),new T.ShaderMaterial({
    uniforms:{time:clock,openAmount:doorLight},
    vertexShader:`varying vec2 coord;
    void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      uniform float time,openAmount;
      varying vec2 coord;
      float hash(vec2 p){return fract(sin(dot(p,vec2(16.1269,78.1327)))*45758.542);}
      void main(){
        vec2 p=(coord-.5)*vec2(1.,1.366);
        float r=max(.016,length(p));
        float a=atan(p.y,p.x)+.23*time-.98*log(r);
        vec2 v=vec2(cos(a),sin(a));
        float cloud=.52+.32*sin(a*3.+sin(r*13.-time*.4))+.15*sin(a*6.+r*37.);
        vec3 C=vec3(.053,.021,.166)+vec3(.31,.46,.89)*cloud*cloud;
        C*=.16+1.24*exp(-pow((r-.236)*6.,2.));
        for(int i=0;i<3;i++){
          vec2 q=v*r*(23.+11.*float(i))+vec2(time*.4,0.);
          vec2 cell=floor(q);
          float n=hash(cell);
          float point=length(fract(q)-vec2(.2+.6*n,.5));
          C+=vec3(1.98,2.,2.6)*smoothstep(.65,1.,n)*(1.-smoothstep(.0,.074,point));
        }
        C+=vec3(.04,.19,.35)*.05/r;
        gl_FragColor=vec4(C*(.02+openAmount)*(1.-smoothstep(.44,.72,r)),1.);
      }`
  }))
  passage.position.set(0,2.06,Z-.487);scene.add(passage)
  // A single suspended key turns upright and sinks toward the lock.
  const key=new T.Group()
  const hoop=new T.Mesh(new T.TorusGeometry(.106,.022,7,24),gold)
  key.add(hoop)
  const stem=new T.Mesh(new T.CylinderGeometry(.019,.019,.29,8),gold)
  stem.position.y=-.244;key.add(stem)
  for(const y of [-.316,-.378]){
    const ward=new T.Mesh(new T.BoxGeometry(.112,.039,.043),gold)
    ward.position.set(.047,y,0);key.add(ward)
  }
  const stoneKey=new T.Mesh(new T.IcosahedronGeometry(.052,1),magic)
  key.add(stoneKey);scene.add(key)
  for(const z of islands){
    post(iron,0,z,6.02,13.72,.033)
    kit.drum(iron,0,z,5.93,6.06,.576,1.021,16,true)
    post(gold,0,z,6.054,6.115,1.024,1.024,16)
    for(let i=0;i<8;i++){
      const x=.923*cos(i*PI/4),v=z+.923*sin(i*PI/4)
      post(wax,x,v,6.08,6.45,.056)
      lathe(fire,x,6.45,v,[[0,0],[.047,.061],[0,.186]],5)
      flares.push([x,6.508,v,1.17])
      if(i%2===0)stick(iron,[x,6.11,v],[0,7.91,z],.021)
    }
  }
  const glow=tile(64,64,g=>{
    const d=g.createRadialGradient(32,32,0,32,32,32)
    for(const [t,a] of [[0,1],[.12,.46],[.29,.14],[.62,.026],[1,0]])d.addColorStop(t,'rgba(255,159,74,'+a+')')
    g.fillStyle=d;g.fillRect(0,0,64,64)
  })
  const sprites=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),flares.length)
  sprites.frustumCulled=false;scene.add(sprites)
  const temp=new T.Object3D()
  const dustGeo=new T.BufferGeometry(),dust=[]
  for(let i=0;i<1650;i++)dust.push(18*rand()-9,rand()*11,28*rand()-14)
  dustGeo.setAttribute('position',new T.Float32BufferAttribute(dust,3))
  const motes=new T.Points(dustGeo,new T.PointsMaterial({color:0xffdda6,size:.019,opacity:.52,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  scene.add(motes)
  let fraction=0
  updates.push((t,dt,camera)=>{
    const p=camera.position
    eye.value.copy(p);clock.value=t
    const near=Math.hypot(p.x,p.z-Z)<4.4&&p.z>Z
    fraction+=(Number(near)-fraction)*(1-Math.exp(-2.2*dt))
    const a=fraction*fraction*(3-2*fraction)
    doorLight.value=a
    key.position.set(.091*cos(t*.94),1.92+.13*sin(t*1.6)-a*.24,Z+1.63-a*.98)
    key.rotation.set(.24*sin(t)*(.999-a),1.16*t,.38*cos(t*.85)*(1.-a))
    for(const {leaf,s} of doors)leaf.rotation.y=s*a*1.67
    motes.position.set(.48*sin(t*.17),.3*sin(t*.23),.34*cos(t*.22))
    if(camera.quaternion)temp.quaternion.copy(camera.quaternion)
    flares.forEach(([x,y,z,k],i)=>{
      const d=k*(.98+.043*sin(t*3.2+i)+.035*cos(7*t+i*23))
      temp.position.set(x,y,z);temp.scale.set(d,d,1);temp.updateMatrix()
      sprites.setMatrixAt(i,temp.matrix)
    })
    sprites.instanceMatrix.needsUpdate=true
  })
  kit.finish('The room of hidden things')
}
