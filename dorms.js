import {liveGlass} from './windows.js'
// Two timber sleeping galleries in the drum above the revolving flights.
// Local X is radial distance east or west of the tower centre, Y is from deck.
export function build({scene,THREE:T,materials,updates,barriers}){
  const {abs,pow,sin,cos,PI}=Math,tau=PI*2
  let seed=31863
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const room=new T.Group(),pairs=[-1,1],wall=materials.stone.clone()
  wall.color.setHex(0x989c9d);wall.emissive.setHex(0x0a0f18)
  const mat=(color,emissive,props={})=>new T.MeshStandardMaterial({color,emissive,roughness:.7,...props})
  function paint(w,h,draw,wrap=false){
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;draw(cv.getContext('2d'),w,h)
    const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
    if(wrap)tex.wrapS=tex.wrapT=T.RepeatWrapping
    return tex
  }
  const grain=paint(768,256,(g,w,h)=>{
    g.fillStyle='#b9b5ac';g.fillRect(0,0,w,h)
    for(let i=0;i<1850;i++){
      g.beginPath()
      const len=34+rand()*490,a=rand()*w,b=rand()*h,tilt=rand()*2
      g.strokeStyle=i%2?'#36352f':'#fffcf2';g.globalAlpha=.09+rand()*.37;g.lineWidth=.2+rand()*1.55
      for(let j=-1;j<=0;j++)for(let t=0;t<=len;t+=8){
        const x=a+t+w*j,v=sin(x*.00818+b*.023)+.16*sin(x*.041+b*.096)
        const k=pow((x-359)/106,2)+pow((b-113)/16,2)
        g[t?'lineTo':'moveTo'](x,b+tilt*v+(b-113)*1.34*Math.exp(-k)+rand()*.49)
      }
      g.stroke()
    }
    // Broken capillaries, knots and radial rays of quarter-sawn oak.
    for(let i=0;i<2100;i++){
      g.fillStyle=i%7?'#3a3733':'#fff9e7';g.globalAlpha=.09+rand()*.45
      g.fillRect(rand()*w,rand()*h,.8+rand()**4*17,.4+rand()*.8)
    }
    for(let i=1;i<18;i++){
      g.strokeStyle=i%3?'#322f28':'#fff9e7';g.globalAlpha=i<=3?.39:.20
      g.lineWidth=rand()*1.5+.6;g.beginPath();g.ellipse(359,113,4+3.8*i,1+.75*i,0,0,tau);g.stroke()
    }
    g.globalAlpha=1
  },true)
  const wood=color=>mat(color,0,{map:grain,bumpMap:grain,bumpScale:.007,roughness:.72,roughnessMap:grain})
  const dark=wood(0x524e47),oak=wood(0x867d6d),smoked=wood(0x696151)
  const brass=mat(0xb29762,0x241c12,{metalness:.52,roughness:.37})
  const gold=mat(0xd7b87b,0x483310,{metalness:.47,roughness:.31})
  brass.side=gold.side=T.DoubleSide;patinate(paint,rand,brass,gold)
  const black=mat(0x251d1b,0x120b07),wax=mat(0xffe2ac,0x883819)
  const ivory=mat(0xffe5bf,0x543822)
  const covers=[mat(0x49604f,0x111716),mat(0x552318,0x210906),mat(0x6d343a,0x200a0b)]
  const sparks=new T.MeshBasicMaterial({color:new T.Color(7,2.1,.24)})
  const textile=paint(512,512,(g,w,h)=>{
    g.fillStyle='#dccbc0';g.fillRect(0,0,w,h)
    for(let j=0;j<512;j+=2){
      g.fillStyle='rgba(59,31,21,.14)';g.fillRect(0,j,w,1);g.fillRect(j,0,1,h)
    }
    for(let i=0;i<6000;i++){
      g.fillStyle=i%2?'#dfd3cb':'#887669';g.fillRect(rand()*w,rand()*h,1+rand()*4,1)
    }
    weatherSurface(g,w,h,rand,'linen')
  },true)
  const velvet=mat(0x993d43,0x1d0912,{map:textile,bumpMap:textile,bumpScale:.0024,roughness:.78,side:T.DoubleSide})
  const merlot=mat(0x702f39,0x1a0910,{map:textile,side:T.DoubleSide})
  const tapestry=paint(512,1024,(g,w,h)=>{
    g.fillStyle='#741c23';g.fillRect(0,0,w,h)
    function outline(x,y,r,points,color,width,rot=0){
      g.lineWidth=width;g.strokeStyle=color;g.beginPath()
      for(let i=0;i<points*2;i++){
        const a=PI*i/points+rot,R=i%2?r:r*.61
        g.lineTo(x+R*cos(a),y+R*sin(a))
      }
      g.closePath();g.stroke()
    }
    for(let y=15;y<h;y+=32)for(let x=0;x<w;x+=32)outline(x,y,15,4,'#8b2d24',3,.785)
    for(let j of [6,14,32,49,56]){
      g.strokeStyle=j===32?'#2d2a30':'#d0964b';g.lineWidth=j===32?28:3;g.strokeRect(j,j,w-2*j,h-2*j)
    }
    for(let j=30;j<w-20;j+=30)for(let y of [32,h-32])outline(j,y,10,4,'#dc983e',3,.785)
    for(let j=30;j<h-20;j+=30)for(let x of [32,w-32])outline(x,j,10,4,'#dc983e',3,.785)
    for(let j of [135,200,210,220])outline(256,512,j,8,'#cc8b52',j===135?50:5)
    outline(256,512,134,8,'#20323e',42);outline(256,512,73,8,'#e5b471',9)
    for(let s of pairs)for(let x of [149,363])for(let r of [39,57,84])outline(x,512+s*307,r,8,'#daa264',6)
    for(let i=0;i<48000;i++){
      g.fillStyle=i%2?'#fcba592e':'#1c0a1540';g.fillRect(rand()*w,rand()*h,1+rand()*4,1.8)
    }
    weatherSurface(g,w,h,rand,'linen')
  },true)
  const rug=mat(0xc6dcf0,0x282b36,{map:tapestry,emissiveMap:tapestry,bumpMap:tapestry,bumpScale:.002,side:T.DoubleSide})
  // Only the lead cames and irregularities in the pane travel with the window.
  // Keep the glass study's random sample count stable for the rest of the room.
  const leadMap=paint(1024,1024,(g,w,h)=>{
    g.fillStyle='#f4fafc';g.fillRect(0,0,w,h)
    g.fillStyle='#5d767c47'
    for(let i=0;i<1200;i++)g.fillRect(rand()*w,rand()*h,rand()*3,rand()*3)
    g.fillStyle='#64747919'
    for(let i=0;i<342;i++)g.fillRect(rand()*w,rand()*h,.4+rand()*2,11+rand()**3*165)
    for(let i=0;i<148;i++){
      const x=rand()*w,y=rand()*h
      g.strokeStyle='#78909549';g.lineWidth=.72
      g.beginPath();g.ellipse(x,y,1+i%3,2+i%5,.08*sin(i),0,tau);g.stroke()
    }
    g.strokeStyle='#112541';g.lineWidth=4
    for(let s of pairs)for(let j=-1200;j<=2300;j+=76){
      g.beginPath();g.moveTo(j,0);g.lineTo(j+s*770,h);g.stroke()
    }
  })
  const glass=liveGlass(new T.MeshBasicMaterial({map:leadMap,side:T.DoubleSide}),'dorms')
  const batches=new Map(),cube=new T.BoxGeometry(),low=new T.CylinderGeometry(1,1,1,10),sphere=new T.SphereGeometry(1,12,8)
  const flame=new T.ConeGeometry(1,1,8),p=new T.Vector3(),n=new T.Vector3(),d=new T.Object3D()
  function item(m,geo,x,y,z,w,h,l,rx=0,ry=0,rz=0){
    if(!batches.has(m))batches.set(m,{v:[],n:[],uv:[],id:[]})
    const b=batches.get(m),base=b.v.length/3,a=geo.attributes
    d.position.set(x,y,z);d.scale.set(w,h,l);d.rotation.set(rx,ry,rz);d.updateMatrix()
    const shift=x*21.19+y*19.4+z*5.197
    for(let i=0;i<a.position.count;i++){
      p.fromBufferAttribute(a.position,i).applyMatrix4(d.matrix);b.v.push(p.x,p.y,p.z)
      n.fromBufferAttribute(a.normal,i)
      const W=n.x?l:w,H=n.y?l:h,U=a.uv.getX(i),V=a.uv.getY(i)
      if(m.map===grain){
        if(W>H)b.uv.push(shift+U*W*.52,V*H*2.8+shift)
        else b.uv.push(shift+V*H*.52,U*W*2.8+shift)
      }else if(m===wall)b.uv.push(U*W,V*H)
      else b.uv.push(U,V)
      n.divide(d.scale).normalize().applyQuaternion(d.quaternion);b.n.push(n.x,n.y,n.z)
    }
    for(const i of geo.index.array)b.id.push(base+i)
  }
  const box=(m,...args)=>item(m,cube,...args)
  const post=(m,x,y,z,r,h)=>item(m,low,x,y,z,r,h,r)
  const orb=(m,...args)=>item(m,sphere,...args)
  function sheet(m,a,b,point){
    const geo=new T.PlaneGeometry(1,1,a,b)
    const {position,uv}=geo.attributes
    for(let i=0;i<position.count;i++)position.setXYZ(i,...point(uv.getX(i),uv.getY(i)))
    geo.computeVertexNormals()
    item(m,geo,0,0,0,1,1,1)
  }
  function candle(x,y,z,scale=1){
    post(brass,x,y+.05*scale,z,.104*scale,.09*scale)
    post(wax,x,y+.233*scale,z,.04*scale,.31*scale)
    post(black,x,y+.407*scale,z,.007*scale,.058*scale)
    orb(sparks,x,y+.439*scale,z,.029*scale,.052*scale,.029*scale)
    item(sparks,flame,x,y+.494*scale,z,.025*scale,.102*scale,.025*scale,0,0,.17)
  }
  const blocks=[]
  const stop=(x,z,w,l)=>blocks.push([x,z,w*.5+.18,l*.5+.18])
  // A tapered end wall leaves clearance for the tower's curved lining.
  box(dark,6.62,-.139,.245,5.64,.23,6.8)
  box(dark,5.953,-.139,4.96,4.236,.23,2.72)
  for(let j=0;j<29;j++){
    const x=3.91+j*.193
    const end=6.32-Math.max(0,x-8.05)*2.1
    box(j%3?oak:smoked,x,-.022,(end-3.2)*.5,.189,.044,end+3.2)
  }
  for(let i=0;i<3;i++)sheet(rug,1,1,(u,v)=>[5.79+1.68*u,.015,-3.16+i*3.06+3.06*v])
  box(wall,3.87,1.92,1.56,.14,3.84,9.52)
  box(wall,9.37,1.92,.18,.16,3.84,6.75)
  box(wall,8.675,1.92,4.918,.16,3.84,3.16,0,-.46)
  box(wall,5.02,1.92,6.22,2.4,3.84,.15)
  box(wall,6.86,1.92,6.22,2.6,3.84,.15)
  for(const [x,w] of [[4.605,1.57],[8.325,2.25]])box(wall,x,1.92,-3.119,w,3.84,.15)
  box(wall,6.3,3.243,-3.119,1.82,1.22,.15)
  for(const s of pairs){
    const x=6.3+s*.91
    box(smoked,x,1.35,-3.13,.18,2.7,.28)
    box(brass,x,1.4,-3.275,.054,2.46,.041)
    box(dark,x,.13,-3.14,.29,.26,.37)
    box(gold,x,2.52,-3.14,.24,.072,.36)
    candle(x+s*.43,1.81,-3.34,.86)
    box(oak,x+s*.43,1.77,-3.28,.25,.11,.34)
  }
  box(dark,6.3,2.64,-3.13,2.25,.21,.34)
  for(const h of [2.55,2.72])box(gold,6.3,h,-3.307,2.28,.025,.039)
  for(let j=0;j<21;j++)box(j%6?dark:oak,3.955+.263*j,3.73,1.53,.257,.21,9.57)
  for(let j=0;j<8;j++){
    const z=-2.9+1.29*j
    const width=5.59-Math.max(0,z-3.54)*.48
    box(dark,3.83+width/2,3.53,z,width,.21,.19)
    box(brass,3.83+width/2,3.431,z,width-.4,.025,.114)
    for(let s of pairs){
      const x=6.595+s*2.52-(s>0?5.59-width:0)
      box(oak,x,1.83,z,.17,3.55,.19)
      box(dark,x-s*.38,3.08,z,.135,1.23,.18,0,0,-s*.774)
    }
  }
  for(let s of pairs)for(const h of [.15,.83,3.36])box(smoked,6.61+s*2.573,h,1.33,.19,.16,8.4)
  // Moonlit lancets and a reading desk under the sill.
  sheet(glass,1,1,(u,v)=>[7.91-2.78*u,.62+v*2.82,6.097])
  for(let j=0;j<4;j++){
    const x=5.128+j*.93
    box(oak,x,1.99,6.032,.128,2.97,.153)
    box(brass,x,2.04,5.944,.034,2.7,.026)
  }
  for(const h of [.73,1.62,2.52,3.44])box(smoked,6.52,h,6.003,2.92,.08,.091)
  for(let i=0;i<3;i++)for(let s of pairs){
    const x=5.59+i*.93+s*.223
    box(oak,x,2.982,6,.105,1.02,.106,0,0,s*.446)
    box(brass,x,2.982,5.936,.025,1.02,.023,0,0,s*.446)
  }
  box(oak,6.56,.8,5.61,2.54,.12,.8)
  box(brass,6.56,.754,5.201,2.54,.028,.027)
  for(let s of pairs){
    box(dark,6.56+s*1.09,.39,5.62,.144,.78,.65)
    candle(6.56+s*1.01,.86,5.434)
  }
  // The same bindery supplies the desk and both bedside stacks. Marbled
  // end grain sits inside the boards, with raised leather cords on the spine.
  const bookSeed=seed
  const foreEdge=paint(512,128,(g,w,h)=>{
    for(let j=0;j<h;j++){
      g.fillStyle=['#8b7254','#dcc397','#fff3d3','#b7a37b'][Math.floor(rand()*4)]
      g.fillRect(0,j,w,1)
    }
    for(let i=0;i<1760;i++){
      g.fillStyle=i%4?'#442a2455':'#fff9e997';g.fillRect(rand()*w,rand()*h,1+rand()**3*21,rand()*2)
    }
    g.fillStyle='#57341866';g.fillRect(0,0,w,14);g.fillRect(0,h-14,w,14)
  })
  const paper=mat(0xf4dfae,0x322412,{map:foreEdge,bumpMap:foreEdge,bumpScale:.0016})
  function dial(g,x,y,r,n){
    g.save();g.translate(x,y)
    for(const k of [.44,.8,.93,1]){g.beginPath();g.arc(0,0,r*k,0,tau);g.stroke()}
    for(let i=0;i<n;i++){
      g.rotate(tau/n);g.beginPath();g.moveTo(-r*.13,r*.09);g.lineTo(0,r*.89);g.lineTo(r*.13,r*.09);g.stroke()
      g.fillRect(-1,r*.92,2,r*.08)
    }
    g.restore()
  }
  const leather=['#264541','#64342a','#243352','#57253a'].map((c,i)=>{
    const map=paint(512,384,(g,w,h)=>{
      g.fillStyle=c;g.fillRect(0,0,w,h)
      g.strokeStyle='#c7a054';g.fillStyle='#e2c995';g.lineWidth=2.2
      for(let j of [9,16,32])g.strokeRect(j,j,w-2*j,h-2*j)
      for(let x of [51,461])for(let y of [51,333])dial(g,x,y,32,6+i*2)
      dial(g,256,192,105,8+i*2)
      for(let k=0;k<31;k++)for(let y of [24,360])g.fillRect(27+k*15,y-2,4,4)
      for(let k=0;k<13;k++){
        const x=145+k*18
        for(let y of [59,318]){
          g.fillRect(x,y-9,2,18)
          g.beginPath();g.moveTo(x-5,y-4);g.lineTo(x+5,y+4);g.stroke()
          if((k+i)%3)g.fillRect(x-5,y-8,11,2)
          if(!(k%2))g.fillRect(x-4,y+7,9,2)
        }
      }
      for(let j=0;j<22400;j++){
        g.fillStyle=j%2?'#120f0b55':'#f4e3af35';g.fillRect(rand()*w,rand()*h,rand()*3,rand()*2.4)
      }
      weatherSurface(g,w,h,rand)
    })
    return mat(0xffffff,0x474747,{map,emissiveMap:map,bumpMap:map,bumpScale:.0025,roughness:.58,side:T.DoubleSide})
  })
  function tome(i,x,y,z,w,h,yaw){
    const l=w*.7,m=leather[i%4],c=cos(yaw),s=sin(yaw)
    const at=(u,v,t)=>[x+c*u+s*t,y+v,z+c*t-s*u]
    const part=(mat,u,v,t,a,b,d)=>box(mat,...at(u,v,t),a,b,d,0,yaw)
    for(let j=0;j<4;j++)part(paper,(rand()-.5)*.012,.008+(j+.5)*(h-.016)/4,0,w-.007-.019*rand(),(h-.016)*.25,l-.008-.021*rand())
    for(let sign of pairs){
      part(m,0,h*.5+sign*(h*.5-.004),0,w,.008,l)
      for(let corner of pairs){
        part(brass,sign*(w*.5-.019),h-.004,corner*(l*.5-.012),.04,.009,.026)
      }
    }
    const split=rand()>.5?.098+.162*rand():.729+.177*rand()
    const face=(u,v,r=0)=>{
      const tear=Math.max(0,1-abs(u-split)*10.1)
      return at((u-.5)*w,h*(v-v**4*tear*(.37+.071*cos(u*220))),-l*.5-.009*sin(v*PI)-r-.011*tear*v)
    }
    sheet(m,38,10,face)
    part(paper,(split-.5)*w,.73*h,-l*.5+.003,w*.171,h*.453,.004)
    for(let j of [.045,.176,.324,.676,.824,.955]){
      sheet(brass,4,10,(u,v)=>face(j+.024*(u-.5),v,.001+.003*sin(u*PI)))
    }
    part(black,0,h*.5,-l*.5-.008,w*.29,h*.63,.009)
    for(let a of pairs)part(gold,0,h*(.5+a*.274),-l*.5-.013,w*.28,.0025,.002)
    for(let j=0;j<7;j++){
      const u=w*(j-3)*.035
      part(gold,u,h*.5,-l*.5-.013,.0028,h*.31,.003)
      part(gold,u,h*(.5+.132*((i+j)%3-1)),-l*.5-.013,.01,.0026,.003)
    }
    if(i%2)part(merlot,w*.5+.003,h*.57,.043,.039,.003,.024)
  }
  for(let i=0;i<4;i++)tome(i+1,7.016,.86+i*.071,5.63,.45-i*.019,.071,rand()*.35-.08)
  // An illuminated chart with handwritten marginalia lies open at the sill.
  const chart=paint(1024,704,(g,w,h)=>{
    g.fillStyle='#dac59c';g.fillRect(0,0,w,h)
    for(let i=0;i<9000;i++){
      g.fillStyle='#77411b32';g.fillRect(rand()*w,rand()*h,rand()*4,rand()*3)
    }
    for(let a of [0,512]){
      g.strokeStyle='#773a2c';g.lineWidth=3;g.strokeRect(a+32,33,448,638)
      g.fillStyle='#48321c';dial(g,a+256,a?218:477,153,a?10:8)
      for(let i=0;i<11;i++){
        const y=69+(a?354:0)+i*22
        let pen=a+55
        while(pen<a+442){
          g.fillStyle=pen<a+79?'#9b261c':'#48321c'
          g.fillRect(pen,y,rand()*7+2,3)
          g.fillRect(pen+2,y-8*rand(),3,rand()*12+2);pen+=7+rand()**4*22
        }
      }
    }
    for(let j=0;j<39;j++){
      g.fillStyle='rgba(60,29,14,'+(.52*(1-j/39)**2)+')'
      for(let s of pairs)g.fillRect(512+j*s,0,1,h)
    }
    weatherSurface(g,w,h,rand,'paper')
  })
  const ink=mat(0xffffff,0x282323,{map:chart,bumpMap:chart,bumpScale:.0009,side:T.DoubleSide})
  const gutter=6.034
  box(leather[3],gutter,.869,5.47,.591,.016,.401)
  for(let s of pairs)box(paper,gutter+s*.139,.904,5.47,.278,.054,.386)
  sheet(ink,44,27,(u,v)=>[gutter+(u-.5)*(.568+.009*cos(v*153)),.933+.021*sin(abs(.5-u)*tau)+.023*u**10*v**4,5.47+(.5-v)*(.389+.007*sin(u*172))])
  sheet(merlot,1,16,(u,v)=>[gutter+.011*(u-.5),.937-.14*v**9,5.523-.354*v])
  seed=bookSeed
  // Orbital brasswork silhouetted against the moon over the desk.
  const meridian=new T.TorusGeometry(.267,.009,7,48)
  for(const [h,r,w] of [[.886,.168,.052],[.926,.138,.031],[1.037,.035,.219],[1.099,.066,.031]]){
    post(brass,6.516,h,5.715,r,w)
  }
  orb(gold,6.516,1.405,5.715,.074,.074,.074)
  orb(covers[0],6.696,1.482,5.779,.039,.039,.039)
  orb(merlot,6.328,1.318,5.611,.031,.031,.031)
  for(let i=0;i<5;i++){
    const s=1.12-i*.074
    item(i%2?gold:brass,meridian,6.516,1.405,5.715,s,s,s,.23*i,i*1.173,i*.376)
  }
  for(let j=0;j<24;j++){
    const a=tau*j/24
    box(gold,6.516+.296*cos(a),1.405+.296*sin(a),5.715,.032,.006,.006,0,0,a)
  }
  stop(6.56,5.61,2.56,.84)
  // Each four-poster has turned timber finials, a gathered pelmet, tied
  // hanging drapes and a softly creased quilt spilling over the mattress.
  function bed(x,z,s){
    const X=t=>x+s*t
    const w=1.54,l=1.94
    stop(x,z,l+.08,w+.11)
    box(dark,x,.42,z,l,.34,w)
    box(smoked,x,.593,z,l+.1,.103,w+.08)
    box(merlot,x,.72,z,l,.22,w-.11)
    box(ivory,x,.812,z,l-.08,.083,w-.12)
    box(oak,X(.86),1.12,z,.15,1.11,w-.1)
    box(gold,X(.793),1.55,z,.034,.059,w-.1)
    for(let a of pairs){
      for(let b of pairs){
        const u=X(a*.926),v=z+b*.755
        post(dark,u,1.412,v,.056,2.824)
        for(const h of [.158,.62,1.76,2.475,2.743]){
          post(brass,u,h,v,.084,.061)
          post(oak,u,h+.06,v,.072,.064)
        }
        post(smoked,u,1.18,v,.071,.966)
        orb(gold,u,2.904,v,.092,.125,.092)
        item(gold,flame,u,3.03,v,.048,.144,.048)
        // Draped velvet, narrowing through the gold tie.
        const drape=(t,h)=>{
          const half=.165+.54*pow(abs(h-.39),1.05)+.046*cos(t*PI)
          const folds=sin(t*tau*4.5+sin(h*PI)*.7)*(.02+.09*abs(h-.39))
          return [u+s*a*(.021+folds),.28+2.45*h+.03*sin(t*PI*9)*(1-h),v-b*(t*half-.038)]
        }
        sheet(velvet,24,12,drape)
        sheet(gold,22,1,(t,h)=>{
          const p=drape(t,.365+h*.023)
          p[0]+=s*a*.003
          return p
        })
        const end=drape(.94,.37)
        item(gold,flame,end[0]+.009,end[1]-.073,end[2],.036,.146,.036)
      }
      box(merlot,x,2.659,z+a*.749,1.89,.285,.067)
      box(brass,x,2.761,z+a*.762,2,.053,.111)
      box(dark,x,.49,z+a*.758,1.85,.145,.075)
      box(brass,x,.525,z+a*.811,1.72,.025,.025)
      for(const i of [0,1,2]){
        const u=X((i-1)*.58)
        box(smoked,u,.413,z+a*.779,.493,.21,.023)
        orb(gold,u,.46,z+a*.812,.04,.04,.031)
      }
      box(smoked,X(a*.95),2.705,z,.134,.193,w+.11)
      box(gold,X(a*.951),2.79,z,.147,.044,w+.147)
      const front=(t,v)=>[X(a*(.972+.027*sin(t*tau*15.5))),2.702-(1-v)*(.245+.102*Math.abs(sin(t*tau))),z-.76+1.52*t]
      sheet(velvet,74,2,front)
      sheet(brass,74,1,(t,v)=>{const p=front(t,v*.085);p[0]+=s*a*.005;return p})
      for(let i=0;i<9;i++){
        const p=front((i+.5)/9,.02)
        item(gold,flame,p[0],p[1]-.041,p[2],.025,.106,.025)
      }
      // Cushions at the head of each bunk.
      orb(ivory,X(.616),.924,z+a*.329,.295,.179,.36,0,a*.1,s*.21)
      orb(covers[2],X(.385),.939,z+a*.29,.162,.18,.289,.1,a*.19,s*.28)
      orb(brass,X(.239),.969,z+a*.29,.021,.021,.021)
    }
    box(merlot,x,2.685,z,1.92,.05,1.51)
    function comforter(u,v){
      const x=-1.04+u*1.32,z1=(v-.5)*1.55
      const sag=Math.max(0,.135-u)*2.06+Math.max(0,abs(z1)-.7)*1.96
      return [X(x+.074*Math.exp(-u*26)),.941+.019*sin(19*u+v*6)*cos(12*v-u*5)+.013*cos(32*u+9*v)-sag,z+z1]
    }
    sheet(merlot,22,22,comforter)
    for(const t of [.216,.244,.834,.881]){
      sheet(gold,1,22,(u,v)=>{ const p=comforter(t+u*.012,v);p[1]+=.009;return p })
    }
    for(let j=0;j<6;j++){
      const p=comforter(.46,j*.13+.17)
      orb(brass,p[0],p[1]+.004,p[2],.026,.009,.025)
    }
    // Carved footboard, brass nameplate and a central rosette.
    box(oak,X(-.976),.555,z,.148,.534,1.38)
    box(smoked,X(-1.02),.803,z,.122,.087,1.386)
    box(gold,X(-1.086),.594,z,.024,.141,.379)
    box(dark,X(-1.102),.594,z,.016,.091,.291)
    for(let j=0;j<6;j++)box(gold,X(-1.117),.592,z-.11+j*.044,.018,.01+rand()*.068,.016)
  }
  for(let side of pairs)for(let z of [-.284,2.885])bed(6.62+side*1.57,z,side)
  function chest(x,z){
    box(covers[1],x,.303,z,1.06,.531,.74)
    box(dark,x,.587,z,1.092,.105,.776)
    for(let h of [.086,.526,.638])box(brass,x,h,z,1.092,.027,.779)
    for(let s of pairs){
      box(smoked,x+s*.337,.345,z,.085,.617,.784)
      box(gold,x+s*.337,.532,z-.404,.105,.134,.037)
      box(black,x+s*.337,.523,z-.43,.024,.061,.012)
      for(let a of pairs)for(let h of [.131,.585])box(brass,x+s*.492,h,z+a*.352,.114,.092,.091)
    }
    box(gold,x,.311,z-.391,.28,.118,.04)
    box(dark,x,.313,z-.428,.221,.051,.055)
    stop(x,z,1.1,.78)
  }
  chest(5.16,-2.157);chest(8.246,-2.107);chest(5.016,4.546)
  tome(2,5.16,.652,-2.157,.498,.078,.323)
  tome(3,5.016,.652,4.546,.438,.068,-.229)
  for(let side of pairs){
    const x=6.64+side*1.78
    box(dark,x,.53,1.31,1.15,1.06,1.079)
    box(smoked,x,1.065,1.31,1.27,.094,1.14)
    for(let i=0;i<3;i++){
      box(smoked,x-side*.583,.248+i*.28,1.31,.035,.243,.921)
      orb(brass,x-side*.642,.274+i*.28,1.31,.051,.044,.044)
    }
    candle(x-side*.41,1.126,1.024,.84)
    candle(x-side*.24,1.126,1.184,1.34)
    for(let i=0;i<4;i++){
      const yaw=side*(rand()*.78-.25)
      tome(i+1+side,x+.057*(rand()-.5),1.112+i*.089,1.542+.084*(rand()-.5),.52-i*.024,.089,yaw)
    }
    stop(x,1.31,1.25,1.12)
  }
  for(const z of [-1.41,1.35,4.08]){
    post(brass,6.62,3.236,z,.023,.649)
    post(dark,6.62,2.886,z,.285,.08)
    post(gold,6.62,2.846,z,.293,.026)
    for(let i=0;i<6;i++)candle(6.62+.237*cos(i*tau/6),2.912,z+.237*sin(i*tau/6),.69)
    orb(gold,6.62,2.746,z,.054,.13,.054)
  }

  // Velvet and parcel-gilt embroidered canopy fascias.
  const pelmet=paint(1024,180,(g,w,h)=>{
    const f=g.createLinearGradient(0,0,0,h)
    f.addColorStop(0,'#45141a');f.addColorStop(.65,'#8a2625');f.addColorStop(1,'#4b131c')
    g.fillStyle=f;g.fillRect(0,0,w,h)
    for(let y of [9,18,162,171]){
      g.fillStyle='#cd9c52';g.fillRect(0,y,w,3)
    }
    for(let j=0;j<13;j++){
      const x=68+j*74
      g.beginPath()
      for(let k=0;k<16;k++){
        const a=k*PI/8,r=k%2?12:k%4?21:29
        g.lineTo(x+r*cos(a),90+1.42*r*sin(a))
      }
      g.closePath();g.fill()
      g.strokeStyle='#efcc6c';g.lineWidth=2;g.beginPath();g.arc(x,90,34,0,tau);g.stroke()
    }
    for(let j=0;j<w;j++){
      g.fillStyle='rgba(35,4,13,'+(.1+.08*cos(j*.23)+.1*rand())+')';g.fillRect(j,0,1,h)
    }
  })
  const fascia=mat(0xffedb5,0x7b4221,{map:pelmet,emissiveMap:pelmet,side:T.DoubleSide})
  for(let s of pairs)for(let z of [-.284,2.885]){
    sheet(fascia,40,2,(u,v)=>[6.62+s*(.547+.012*sin(u*29*PI)),2.592+.174*v,z-.79+u*1.58])
  }
  // Warm candle halation, soft contact darkening under the furniture.
  const lightMap=paint(96,96,(g,w,h)=>{
    const l=g.createRadialGradient(48,48,0,48,48,48)
    for(const [r,a] of [[0,1],[.11,.65],[.25,.26],[.47,.073],[1,0]])l.addColorStop(r,'rgba(255,221,135,'+a+')')
    g.fillStyle=l;g.fillRect(0,0,w,h)
  })
  const halo=new T.MeshBasicMaterial({map:lightMap,color:0xff922e,transparent:true,opacity:.42,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending})
  const contactMap=paint(128,128,(g,w,h)=>{
    for(let j=0;j<26;j++){
      g.fillStyle='rgba(0,0,0,.042)';g.fillRect(j,j,w-2*j,h-2*j)
    }
  })
  const contact=new T.MeshBasicMaterial({map:contactMap,transparent:true,opacity:.92,depthWrite:false,side:T.DoubleSide})
  for(let [x,z,w,d] of blocks)sheet(contact,1,1,(u,v)=>[x+2.45*w*(u-.5),.021,z+2.46*d*(v-.5)])
  for(let s of pairs){
    const x=6.62+s*1.31
    sheet(halo,1,1,(u,v)=>[x+u-.5,1.18+v,1.013])
    sheet(halo,1,1,(u,v)=>[6.56+s*1.01+u-.5,.8+v,5.37])
    sheet(halo,1,1,(u,v)=>[6.3+s*1.34+u-.5,1.71+v,-3.39])
  }
  for(let z of [-1.41,1.35,4.08])sheet(halo,1,1,(u,v)=>[6.62+u*1.41-.705,2.51+v*1.41,z-.3])
  const moonbeam=new T.MeshBasicMaterial({map:lightMap,color:0x5aaddf,transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
  sheet(moonbeam,1,1,(u,v)=>[6.55+u*5.38-2.69,2.5+v*5.38-2.69,5.93])
  const motes=new T.BufferGeometry()
  motes.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:228},(_,j)=>j%3===0?5.45+rand()*2.35:j%3===1?rand()*3.35:rand()*7.6-2.35),3))
  const air=new T.Points(motes,new T.PointsMaterial({map:lightMap,color:new T.Color(3,1.31,.44),size:.042,opacity:.63,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
  barriers.push((x,z,y)=>{
    const u=abs(x+9),v=z-15
    if(y<68.9||u<3.65||u>10.05||v< -3.38||v>6.49)return false
    if(v< -2.88)return abs(u-6.3)>.62
    if(u<4.25||u>9.02||v>5.88||u*.9+v*.444>9.58)return true
    return blocks.some(([a,b,w,h])=>abs(u-a)<w&&abs(v-b)<h)
  })
  // The rooms have the same local coordinates after mirroring. Project the
  // moon through each of the three lancets onto the rug, bedposts and desk,
  // and keep the corridor's warm fill from flooding the far end of the room.
  function dormLight(shader){
    const varyings='varying vec3 dormPoint; varying vec3 dormNormal;\n'
    shader.vertexShader=varyings+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n dormPoint=position; dormNormal=normal;')
    shader.fragmentShader=varyings+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 roomP=dormPoint;
      vec3 roomN=normalize(dormNormal);
      if(!gl_FrontFacing)roomN=-roomN;
      float depthFromGlass=max(0.,6.10-roomP.z);
      vec2 pane=roomP.xy+vec2(-.185,.49)*depthFromGlass-vec2(5.128,.73);
      float blur=.016+.018*depthFromGlass;
      vec2 paneGap=min(pane,vec2(2.79,2.71)-pane);
      vec2 bars=abs(fract(pane/vec2(.93,.90)+.5)-.5);
      float pass=smoothstep(-blur,blur,min(paneGap.x,paneGap.y));
      pass*=smoothstep(.056-blur,.056+blur,min(bars.x,bars.y));
      vec2 leads=abs(fract(vec2(pane.x+pane.y*.77,pane.x-pane.y*.77)*4.85+.5)-.5);
      pass*=.52+.48*smoothstep(.0,.07+blur,min(leads.x,leads.y));
      vec3 toWindow=vec3(6.54,2.14,5.95)-roomP;
      vec3 toCandle=vec3(6.64+sign(roomP.x-6.64)*1.395,1.58,1.04)-roomP;
      float keyIncidence=max(0.,dot(roomN,normalize(vec3(-.185,.49,1.))));
      float skyIncidence=clamp(.5+.5*dot(normalize(toWindow),roomN),0.,1.);
      float candleIncidence=max(.06,dot(normalize(toCandle),roomN));
      float warmOcclusion=mix(.68,.165,smoothstep(-2.,3.9,roomP.z));
      outgoingLight*=warmOcclusion;
      vec3 cool=vec3(.31,.62,1.0)*(pass*keyIncidence*1.82+
        (.15+skyIncidence)*2.1/(1.5+.358*dot(toWindow,toWindow)));
      vec3 toPendant=vec3(6.62,2.69,1.35+2.75*clamp(floor((roomP.z+.02)/2.75),-1.,1.))-roomP;
      float pendantIncidence=max(.12,dot(normalize(toPendant),roomN));
      vec3 warm=vec3(1.95,.51,.088)*(.79*candleIncidence/(.097+dot(toCandle,toCandle))+
        1.61*pendantIncidence/(.92+dot(toPendant,toPendant)));
      outgoingLight+=diffuseColor.rgb*(warm+cool);
      #include <opaque_fragment>
    `)
  }
  for(const [material,b] of batches){
    if(material.isMeshStandardMaterial)material.onBeforeCompile=dormLight
    const geo=new T.BufferGeometry()
    for(const [name,values,dim] of [['position',b.v,3],['normal',b.n,3],['uv',b.uv,2]])geo.setAttribute(name,new T.Float32BufferAttribute(values,dim))
    geo.setIndex(b.id)
    const mesh=new T.Mesh(geo,material)
    mesh.receiveShadow=true
    room.add(mesh)
  }
  for(const side of pairs){
    const nest=room.clone();nest.name=side===1?'East dormitory':'West dormitory'
    nest.scale.x=side;nest.position.set(-9,69.2,15)
    const light=new T.PointLight(0xffbf72,8,4.8,1.75)
    light.position.set(6.62,2.77,1.36);nest.add(light)
    const dust=air.clone();nest.add(dust)
    scene.add(nest)
    updates.push((t,dt,camera)=>{
      const p=camera.position
      nest.visible=Math.hypot(p.x+9,p.z-15)<27&&p.y>52&&p.y<80
      dust.position.set(.125*cos(t*.56),.087*sin(t*.82),.11*cos(t*.384))
      light.intensity=8+.29*sin(5*t)+.21*sin(9*t)
    })
  }
}

// Material wear shared by the dorms, common rooms and gallery cupboards.
// Damage follows a ragged line into the board from one of its four corners.
// Separate clusters control dark tide marks, rubbed nap and exposed fibres.
export function weatherSurface(g,w,h,rnd,kind='hide'){
  const hide=kind==='hide',brass=kind==='brass',linen=kind==='linen'
  const unit=Math.min(w,h)
  g.save()
  for(let i=0;i<(brass?48:20);i++){
    const x=w*rnd(),y=h*rnd(),r=unit*(.034+.33*rnd()**2)
    const stain=g.createRadialGradient(x,y,.08*r,x,y,r)
    stain.addColorStop(0,brass?(i%3?'#1b493fde':'#331a0c95'):i%3?'#2f1b0e70':'#f6c88144')
    stain.addColorStop(.62,brass?'#33493640':'#44251221')
    stain.addColorStop(.81,i%4?'#48221212':'#3b1c0d44')
    stain.addColorStop(1,'#452f1500')
    g.fillStyle=stain;g.fillRect(x-r,y-r,2*r,2*r)
    for(let k=0;k<58;k++){
      const a=rnd()*6.283,b=r*rnd()
      g.fillStyle=k%3?(brass?'#47947f72':'#23160e3d'):'#edc68268'
      g.fillRect(x+b*Math.cos(a),y+b*Math.sin(a),unit*(.004+rnd()*.018),1+rnd()*2)
    }
  }
  const density=brass?420:linen?460:235
  for(let k=0;k<density;k++){
    const x=w*rnd(),y=h*rnd(),u=unit*(.014+.32*rnd()**3)
    g.lineWidth=.4+unit*rnd()**3*.011
    g.strokeStyle=k%2?(brass?'#ffdda36d':linen?'#f3d3a339':'#efbf755c'):'#160f0c55'
    g.beginPath();g.moveTo(x,y);g.lineTo(x+u,y+u*(linen?.036:rnd()-.5));g.stroke()
  }
  if(!brass)for(let k=0;k<4;k++){
    g.save()
    if(k===1){g.translate(w,0);g.rotate(Math.PI/2)}
    if(k===2){g.translate(w,h);g.rotate(Math.PI)}
    if(k===3){g.translate(0,h);g.rotate(-Math.PI/2)}
    const len=k%2?h:w,depth=(k%2?w:h)
    const severity=.48+rnd()*.98
    for(let j=0;j<len;j++){
      const t=j/len
      const fray=(.036+.086*Math.abs(t*2-1)**6)*severity*(.52+.6*rnd()+.25*Math.cos(55*t)+.2*Math.sin(17*t))
      g.fillStyle=hide?'#c49761c7':linen?'#cdb69256':'#87452080'
      g.fillRect(j,0,1.35,depth*fray)
      if(rnd()<.85){
        g.fillStyle=hide?'#f7d49cb0':'#3524196b';g.fillRect(j,0,1,depth*fray*rnd()*.78)
      }
    }
    if(hide){
      for(let cut=0;cut<2;cut++){
        const a=len*(.03+.94*rnd()),b=depth*(.069+.238*rnd()**2),r=len*(.021+.112*rnd()**2)
        const path=new Array(23).fill(0).map((_,i)=>[a+(i/11-1)*r,b*(1-Math.abs(i/11-1))*(.46+.6*rnd())])
        for(const [d,c] of [[.037,'#1f0e08'],[0,'#b88149'],[-.019,'#e5bc80']]){
          g.fillStyle=c;g.beginPath();g.moveTo(a-r,0)
          for(const [x,y] of path)g.lineTo(x,y+d*depth)
          g.lineTo(a+r,0);g.closePath();g.fill()
        }
      }
    }
    g.restore()
  }
  g.restore()
}
export function patinate(make,rnd,...mats){
  const map=make(320,320,(g,w,h)=>{
    g.fillStyle='#e2dbbd';g.fillRect(0,0,w,h)
    weatherSurface(g,w,h,rnd,'brass')
  })
  for(const m of mats)Object.assign(m,{map,bumpMap:map,bumpScale:.0042,roughnessMap:map,roughness:.67})
}
// Horizontal volumes: misaligned signatures, blind-tooled boards and
// individual slivers of leather lifted away from a softened back.
export function bindery(make,surface,box,sheet,brass,rnd){
  const leather=['#642d22','#352734','#214442','#423c28','#343446'].map((color,i)=>{
    const map=make(384,256,(g,w,h)=>{
      g.fillStyle=color;g.fillRect(0,0,w,h)
      g.strokeStyle='#c49755';g.lineWidth=2
      for(let a of [9,17,28])g.strokeRect(a,a,w-2*a,h-2*a)
      for(let j=0;j<4;j++){
        g.beginPath();g.ellipse(192,128,65+j*7,62+j*4,j*.14,0,Math.PI*2);g.stroke()
      }
      for(let j=0;j<14+i;j++){
        g.save();g.translate(192,128);g.rotate(j*Math.PI*2/(14+i))
        g.beginPath();g.moveTo(0,0);g.lineTo(-12,17);g.lineTo(0,58);g.lineTo(12,17);g.closePath();g.stroke();g.restore()
      }
      weatherSurface(g,w,h,rnd)
    })
    return surface(0xffeed4,{map,bumpMap:map,bumpScale:.004,roughness:.79})
  })
  const map=make(512,128,(g,w,h)=>{
    for(let i=0;i<h;i++){
      g.fillStyle=['#987e54','#cba677','#dec495','#b29266','#e6ca9c'][Math.floor(rnd()*5)]
      g.fillRect(0,i,w,1)
    }
    weatherSurface(g,w,h,rnd,'paper')
  })
  const edge=surface(0xffedd2,{map,bumpMap:map,bumpScale:.0013})
  return (x,y,z,w,d,h,angle)=>{
    const m=leather[Math.floor(rnd()*leather.length)]
    const c=Math.cos(angle),s=Math.sin(angle)
    const at=(u,v,t)=>[x+u*c+t*s,y+v,z+t*c-u*s]
    const part=(M,u,v,t,W,H,D)=>box(M,...at(u,v,t),W,H,D,0,angle)
    for(let j=0;j<3;j++)part(edge,(rnd()-.5)*.012,h*(.221+.277*j),.001,w-.012-rnd()*.016,h*.276,d-.013-rnd()*.019)
    for(let sign of [-1,1])part(m,0,h*(.5+.456*sign),0,w,.088*h,d)
    const rip=.12+rnd()*.72
    const back=(u,v,r=0)=>{
      const notch=Math.max(0,1-Math.abs(u-rip)*10)
      const tear=.39*notch*(.72+.28*Math.sin(u*184))
      return at((u-.5)*w,h*(v-v**4*tear),d*.5+.007*Math.sin(v*Math.PI)+r+.009*notch*v)
    }
    sheet(m,32,6,back)
    sheet(edge,8,2,(u,v)=>at(w*(rip-.587+.17*u),h*(.43+.52*v),d*.5-.001))
    for(let j of [.054,.244,.756,.946]){
      if(rnd()<.16)continue
      sheet(brass,1,6,(u,v)=>back(j+u*.025,v,.002))
    }
    if(rnd()<.44)part(edge,(rnd()-.5)*w*.75,h*.56,-.52*d,.09,.002,.035)
  }
}
