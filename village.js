// Hogsmeade · each front has its own lean, shop paint, plaster and roof profile.
// All dimensions are in metres. Local +z looks from the shop into the lane.
import {ageOak,metalwork} from './artisan.js'

export function build(ctx){
  const {scene,THREE:T,materials,rect,circle,updates,renderer}=ctx
  const streetLights=ctx.streetLights=[]
  const {stone,trim,dark,roof}=materials
  const {sin,cos,PI,hypot,min,max}=Math, tau=PI*2
  let seed=48201
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const wood=new T.MeshStandardMaterial({color:0x653a24,roughness:.78})
  const iron=new T.MeshStandardMaterial({color:0x211f1d,metalness:.48,roughness:.52})
  const gold=new T.MeshStandardMaterial({color:0xffcc6e,emissive:0x311506,metalness:.56})
  ageOak(wood);metalwork(gold,iron)
  const paints=['#24534d','#76362a','#334759','#792449','#34413a','#69512c','#264864','#782732']
  const paint=paints.map(c=>new T.MeshStandardMaterial({color:c,roughness:.74}))
  ageOak(...paint)
  const glow=new T.MeshBasicMaterial({color:new T.Color(3.18,1.42,.36),vertexColors:true})
  const snow=new T.MeshStandardMaterial({color:0xf5fbff,roughness:.93,emissive:0x141a21})
  const ice=new T.MeshStandardMaterial({color:0xbfd3d9,roughness:.2})
  const whitewash=trim.clone();whitewash.color.set(0xb8aca1)
  const slate=stone.clone();slate.color.set(0x757986)
  const umber=stone.clone();umber.color.set(0x9f7866)
  const walls=[slate,whitewash,stone,umber]
  const names=[
    'THE THREE BROOMSTICKS','HONEYDUKES','DERVISH & BANGES','MADAM PUDDIFOOT’S',
    'POST OFFICE','GLADRAGS','SCRIVENSHAFT’S','ZONKO’S JOKE SHOP',
    'THE MAGIC NEEP','TOMES & SCROLLS','SPINTWITCHES','THE HOG’S HEAD',
    'DOGWEED & DEATHCAP','THE OLD APOTHECARY','THE MUSIC SHOP','BROOM REPAIRS'
  ]
  function atlas(w,h,fn){
    const c=document.createElement('canvas')
    c.width=w;c.height=h;fn(c.getContext('2d'))
    const map=new T.CanvasTexture(c)
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
    return map
  }
  // Snowmelt runs down the lap joints. Salt, chips and streaks cut through
  // the shop paint. Keep weathering randomness separate from the town plan.
  let wearSeed=2003
  const wear=()=>((wearSeed=Math.imul(1664525,wearSeed)+1013904223>>>0)/4294967296)
  // Frost, compressed wind crust and rain channels share one height field.
  // The ridge shapes below are in metres and only the small clumps tile.
  let iceSeed=61425
  const frost=()=>((iceSeed=Math.imul(iceSeed,1664525)+1013904223>>>0)/4294967296)
  const grains=Float32Array.from({length:65536},()=>frost()-.5)
  function wind(x,y){
    const a=Math.floor(x),b=Math.floor(y)
    let s=x-a,t=y-b
    s=s*s*(3-2*s);t=t*t*(3-2*t)
    const i=a&255,j=(a+1)&255,k=(b&255)<<8,l=((b+1)&255)<<8
    return (1-t)*(grains[i+k]*(1-s)+grains[j+k]*s)+t*(grains[i+l]*(1-s)+grains[j+l]*s)
  }
  const powder=atlas(512,512,g=>{
    const img=g.createImageData(512,512)
    for(let y=0,n=0;y<512;y++)for(let x=0;x<512;x++){
      const a=wind(x/128,y/64),b=wind(x/32,y/32)
      const groove=wind(x/8+a*2+b*.55,y/128)
      const rime=wind(x/8,y/8),corn=wind(x/2,y/2)
      const lum=221+31*a+19*b+20*rime+18*corn+22*(frost()-.5)
       -Math.max(0,.5*groove+.3*a+.22*b-.043)*176
      img.data[n++]=lum-7;img.data[n++]=lum;img.data[n++]=lum+6;img.data[n++]=255
    }
    g.putImageData(img,0,0)
  })
  powder.wrapS=powder.wrapT=T.RepeatWrapping
  powder.repeat.set(.15,.15)
  const cover=new T.MeshStandardMaterial({map:powder,bumpMap:powder,bumpScale:.026,
    vertexColors:true,roughness:.88})
  const flues=[]
  function flake(g,x,y,w,h){
    g.beginPath()
    for(let i=0;i<11;i++){
      const a=i*tau/11,r=.43+wear()*.82
      g.lineTo(x+cos(a)*w*r,y+sin(a)*h*r)
    }
    g.closePath();g.fill()
  }
  const peel=atlas(1024,512,g=>{
    g.fillStyle='#e2ddd7';g.fillRect(0,0,1024,512)
    for(let j=0;j<10;j++){
      const y=j*51.2
      g.fillStyle='#564332';g.fillRect(0,y,1024,2)
      g.fillStyle='#fffaea';g.fillRect(0,y+2,1024,1)
      for(let i=0;i<90;i++){
        const x=wear()*1024
        g.fillStyle=i%2?'#4c271baf':'#6c504c9d'
        flake(g,x,y+wear()*5,1+wear()**4*34,1+wear()**3*5)
      }
    }
    for(let j=0;j<540;j++){
      const x=wear()*1024,y=wear()*512,d=wear()**2*170
      const stain=g.createLinearGradient(x,y,x,y+d+.01)
      stain.addColorStop(0,'#20181848');stain.addColorStop(1,'#44312d01')
      g.fillStyle=stain;g.fillRect(x,y,1+wear()**2*8,d)
    }
    for(let i=0;i<22000;i++){
      g.fillStyle=i%3?'#41201c29':'#fdf4d842'
      g.fillRect(wear()*1024,wear()*512,1+wear()**7*183,1+wear()*1.6)
    }
  })
  peel.wrapS=peel.wrapT=T.RepeatWrapping;peel.repeat.set(.27,.54)
  for(const m of paint){m.map=peel;m.bumpMap=peel;m.bumpScale=.030}
  // Cast hand-painted badges on uneven quarter-sawn boards. The shop
  // fittings use a private seed so a lettering edit never moves the houses.
  const signs=atlas(1536,1024,g=>{
    let state=5321
    const mark=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
    for(let i=0;i<5;i++){
      g.save()
      g.translate(512*(i%3),512*Math.floor(i/3))
      g.beginPath();g.rect(0,0,512,512);g.clip()
      g.fillStyle=['#493125','#4b2e23','#2c4740','#51452f','#30534d'][i]
      g.fillRect(0,0,512,512)
      for(let j=0;j<5000;j++){
        const x=mark()*530-58,y=mark()*512
        g.fillStyle=j%2?'#e3b47621':'#160e0b44'
        g.fillRect(x,y,mark()**2*213,1+mark()*2)
      }
      for(let y=84;y<512;y+=116){
        g.fillStyle='#171009cd';g.fillRect(0,y,512,4)
        g.fillStyle='#dea4695f';g.fillRect(0,y+4,512,2)
      }
      const ink=['#e4c07d','#cfa958','#dfd2a4','#e4d394','#cdaf63'][i]
      const stroke=(points,width=7,color=ink)=>{
        g.strokeStyle=color;g.lineWidth=width;g.beginPath()
        for(const [x,y] of points)g.lineTo(x,y)
        g.stroke()
      }
      const line=(text,x,y,size,width,font='Georgia')=>{
        g.textAlign='center';g.font='bold '+size+'px '+font+',serif'
        g.fillStyle='#23130f';g.fillText(text,x+3,y+5,width)
        g.fillStyle=ink;g.fillText(text,x,y,width)
      }
      if(i===0){
        line('THREE',256,156,55,279)
        line('BROOMSTICKS',256,380,47,407)
        for(let a of [-.8,0,.8]){
          g.save();g.translate(256,238);g.rotate(a)
          stroke([[0,-70],[0,28]],9)
          for(let k=-3;k<=3;k++)stroke([[k*2,18],[k*6,59]],5)
          stroke([[-12,28],[12,28]],6,'#a26438')
          g.restore()
        }
      }else if(i===1){
        // A winged envelope. Gold leaf remains on the raised vanes.
        for(const k of [-1,1])for(let j=0;j<4;j++){
          g.beginPath();g.moveTo(256+65*k,204+j*30)
          g.quadraticCurveTo(256+145*k,205+j*28,256+(207-16*j)*k,129+j*37)
          g.quadraticCurveTo(256+142*k,241+j*22,256+62*k,230+j*31)
          g.fillStyle=ink;g.fill()
        }
        stroke([[181,213],[331,213],[331,331],[181,331],[181,213],[256,286],[330,214]],10)
      }else if(i===2){
        for(const k of [-1,1]){
          g.save();g.translate(256,253);g.scale(k,1)
          stroke([[0,-48],[27,-69],[151,-84],[153,71],[44,82],[0,107],[0,-48]],12)
          for(let y=-40;y<70;y+=21)stroke([[26,y],[127,y-17]],4)
          g.restore()
        }
      }else if(i===3){
        // A pear-shaped apothecary flask and suspended bubbles.
        for(const k of [-1,1]){
          g.beginPath();g.moveTo(256+k*46,118);g.lineTo(256+k*46,145)
          g.lineTo(256+k*27,145);g.lineTo(256+k*27,210)
          g.bezierCurveTo(256+k*116,303,256+k*162,392,256,392)
          g.strokeStyle=ink;g.lineWidth=12;g.stroke()
        }
        stroke([[214,119],[298,119]])
        stroke([[178,287],[243,302],[321,281]],10)
        for(const [x,y,r] of [[229,330,13],[284,314,9],[263,237,11]]){
          g.beginPath();g.arc(x,y,r,0,tau);g.stroke()
        }
      }else{
        line('Honeydukes',256,342,253,455,'Baskerville')
        for(const y of [73,412])stroke([[19,y],[493,y]],10)
      }
      // Expose oak fibres through the painted figures. Each board has a
      // distinct split, nail stains and softened, chipped edges.
      for(let j=0;j<3500;j++){
        const x=mark()*512,y=mark()*512
        g.fillStyle=j%4?'#1e110c63':'#ce995359'
        g.fillRect(x,y,1+mark()**6*43,1+mark()*3)
      }
      for(let j=0;j<5;j++){
        const y=mark()*472+20,x=mark()<.5?0:512,k=x?-1:1
        stroke([[x,y],[x+56*k,y+1],[x+87*k,y-3],[x+173*k*mark(),y-6]],2+mark()*4,'#130c0ac6')
      }
      for(const x of [137,375]){
        const shade=g.createLinearGradient(0,46,0,214)
        shade.addColorStop(0,'#2b1404d5');shade.addColorStop(1,'#47240b00')
        g.fillStyle=shade;g.fillRect(x-4,46,11,168)
      }
      g.restore()
    }
  })
  seed=1579650633
  const sign=new T.MeshStandardMaterial({map:signs,bumpMap:signs,bumpScale:.014,
    emissive:0xffcf84,emissiveMap:signs,emissiveIntensity:.34,roughness:.87})
  // Silhouettes of stock on lit shelves. The panes refract slightly different
  // colours and each projecting window receives actual timber glazing bars.
  const stock=atlas(2048,1024,g=>{
    for(let i=0;i<8;i++){
      g.save();g.translate((i%4)*512,Math.floor(i/4)*512)
      g.beginPath();g.rect(0,0,512,512);g.clip()
      const source=[135,356,94,227,408,175,338,172][i]
      const ramp=g.createRadialGradient(source,132+i*22,3,source,132+i*22,353)
      ramp.addColorStop(0,'#ffe69d');ramp.addColorStop(.52,i%2?'#ffbd61':'#ffad52')
      ramp.addColorStop(1,'#391e19');g.fillStyle=ramp;g.fillRect(0,0,512,512)
      for(let j=0;j<2;j++){
        const y=466-j*153
        g.fillStyle='#602917cc';g.fillRect(0,y,512,10)
        for(let k=0;k<15;k++){
          const x=k*35+rnd()*8,w=17+rnd()*16,h=16+rnd()*75
          g.fillStyle=['#863a1caa','#512a26c8','#933721b3','#504436aa'][Math.floor(rnd()*4)]
          if(i%3===0) {
            g.save();g.translate(x,y);g.rotate(rnd()*.17-.085)
            g.fillRect(0,-h,w,h);g.fillStyle='#c79150aa';g.fillRect(2,-h+7,w-4,2);g.fillRect(2,-6,w-4,2)
            g.restore()
          } else {
            g.beginPath();g.roundRect(x,y-h,w,h,8);g.fill()
            g.fillRect(x+w*.29,y-h-13,w*.39,17)
            g.fillStyle='#ffdb8180';g.fillRect(x+w*.1,y-h*.64,w*.8,h*.34)
          }
        }
      }
      for(let j=0;j<8;j++){
        const x=18+rnd()*462,y=11+rnd()*144
        g.fillStyle='#794019';g.fillRect(x,0,3,y)
        g.fillStyle='#ffefb3';g.beginPath();g.arc(x+1,y+10,8,0,tau);g.fill()
      }
      for(let j=0;j<9400;j++){
        g.fillStyle=j%2?'#3626191a':'#ffffe92e'
        g.fillRect(rnd()*512,rnd()*512,1+rnd()*5,2)
      }
      g.restore()
    }
  })
  const shoplit=new T.MeshBasicMaterial({map:stock,color:new T.Color(1.78,1.29,.93),vertexColors:true})
  const casement=atlas(1024,256,g=>{
    for(let i=0;i<4;i++){
      g.save();g.translate(i*256,0)
      const grad=g.createRadialGradient(118,151,7,124,128,171)
      grad.addColorStop(0,'#ffedc5');grad.addColorStop(.52,'#ffd78e');grad.addColorStop(1,'#945635')
      g.fillStyle=grad;g.fillRect(0,0,256,256)
      for(let x=0;x<256;x++){
        const fold=.23+.12*cos(x*.4)+.11*sin(x*.17)
        const draw=[.18,.52,.75,.29][i]
        g.fillStyle='rgba(70,37,23,'+fold+')'
        g.fillRect(x,0,1,256)
        if(x<draw*148||x>216+i*7){
          g.fillStyle='rgba(39,23,17,'+(.28+fold)+')'
          g.fillRect(x,0,1,256)
        }
      }
      for(let j=0;j<2400;j++){
        g.fillStyle=j%2?'#46261c35':'#fff3d134'
        g.fillRect(frost()*256,frost()*256,1+frost()*3,1+frost()**8*39)
      }
      g.restore()
    }
  })
  const apartment=new T.MeshBasicMaterial({map:casement,color:new T.Color(2.24,1.39,.65),vertexColors:true})
  let shopPower=1
  const warmth=new T.MeshBasicMaterial({map:atlas(128,128,g=>{
    const d=g.createRadialGradient(64,64,0,64,64,63)
    d.addColorStop(0,'#ffd897ed');d.addColorStop(.42,'#f9b16369');d.addColorStop(1,'#f9893900')
    g.fillStyle=d;g.fillRect(0,0,128,128)
  }),transparent:true,opacity:.44,vertexColors:true,depthWrite:false,blending:T.AdditiveBlending})
  const village=new T.Group(),details=new T.Group()
  village.name='Hogsmeade · snowbound High Street';details.name='Gilded signs and window displays'
  scene.add(village);village.add(details)
  const masses=new Map(),small=new Map()
  let batch=masses
  function frame(x,z,a=0){
    const c=cos(a),s=sin(a)
    return {a,x,z,p:(X,y,Z)=>[x+c*X+s*Z,31+y,z+c*Z-s*X],at:(X,Z,A=0)=>frame(x+c*X+s*Z,z+c*Z-s*X,A+a)}
  }
  function tri(m,a,b,c,u=0,v=0,w=1,h=0,x=0,y=1){
    if(!batch.has(m))batch.set(m,{p:[],uv:[]})
    const B=batch.get(m);B.p.push(...a,...b,...c);B.uv.push(u,v,w,h,x,y)
    if(m.vertexColors){
      B.rgb??=[]
      for(const pt of [a,b,c]){
        const k=pt.tint??shopPower
        B.rgb.push(k,k*(m===cover?1:.88+.11*k),k)
      }
    }
  }
  function quad(m,a,b,c,d,w=1,h=1,u=0,v=0){
    tri(m,a,b,c,u,v,u+w,v,u+w,v+h)
    tri(m,a,c,d,u,v,u+w,v+h,u,v+h)
  }
  function box(m,F,x,y,z,w,h,d,lean=0){
    const p=F.p,U=x-w/2,V=x+w/2,I=z-d/2,J=z+d/2
    const A=p(U,y,J),B=p(V,y,J),C=p(V,y,I),D=p(U,y,I)
    const E=p(U+lean,y+h,J),G=p(V+lean,y+h,J),H=p(V+lean,y+h,I),K=p(U+lean,y+h,I)
    quad(m,A,B,G,E,w,h,U,y);quad(m,B,C,H,G,d,h,I,y)
    quad(m,C,D,K,H,w,h,U,y);quad(m,D,A,E,K,d,h,I,y)
    quad(m,E,G,H,K,w,d,U,I);quad(m,D,C,B,A,w,d,U,I)
  }
  function image(m,F,x,y,z,w,h,index=0,cols=1,rows=1){
    if(m===apartment){index=Math.floor(frost()*4);cols=4}
    quad(m,F.p(x-w/2,y,z),F.p(x+w/2,y,z),F.p(x+w/2,y+h,z),F.p(x-w/2,y+h,z),
      .992/cols,.992/rows,((index%cols)+.004)/cols,1-(Math.floor(index/cols)+.996)/rows)
  }
  function drum(m,F,x,y,z,r,R,h,n=8){
    for(let i=0;i<n;i++){
      const a=(i-.5)*tau/n,b=(i+.5)*tau/n
      const p=(a,r,y)=>F.p(x+r*sin(a),y,z+r*cos(a))
      const A=p(a,r,y),B=p(b,r,y),C=p(b,R,y+h),D=p(a,R,y+h)
      quad(m,A,B,C,D,r*tau/n,h)
      if(R)tri(m,D,C,F.p(x,y+h,z))
      if(r)tri(m,B,A,F.p(x,y,z))
    }
  }
  function drift(F,x,y,z,w,h,d){
    let previous
    for(let j=0;j<=3;j++){
      const a=(j-.24)*.575,v=y+sin(a)*h,P=[]
      for(let i=0;i<=10;i++){
        const b=i*tau/10
        P.push(F.p(x+w*cos(a)*sin(b),v,z+d*cos(a)*cos(b)))
        if(i&&previous)quad(snow,previous[i-1],previous[i],P[i],P[i-1])
      }
      previous=P
    }
  }
  function roofline(F,w,d,eave,rise,lean,body,near,id){
    const W=w*.5
    // Consume the original two fascia offsets and stack co-ordinates in
    // their original order, preserving the footprints and walking route.
    const offset=[rnd()*tau]
    const melts=()=>Array.from({length:near?12:0},()=>rnd())
    const lengths=[melts()]
    offset.push(rnd()*tau);lengths.push(melts())
    const X=(rnd()<.5?-1:1)*W*(.41+.25*frost()),Z=-d*(.33+.46*rnd()),H=eave+rise*(.76+rnd()*.49)
    const crest=.19+.28*frost()
    const roofBend=z=>.105*cos(z*.73+id)+.049*cos(1.7*z-id)
    const snowLine=z=>crest+.14*sin(z*1.6+id)+.069*cos(z*4.31)
    const wash=2.4+frost()*13
    for(const s of [-1,1]){
      // Bent ridge, dipped eaves, and three courses on the gable end.
      const faceZ=s===1?0:-d
      const f=(x,y)=>F.p(x*s,y,faceZ)
      tri(body,f(-W,eave-.1),f(W,eave-.1),f(s*lean,eave+rise),0,0,w,0,W,rise)
      const p=(t,z,o=0)=>{
        const y=eave+rise*t
        return F.p((W+.57)*(1-t)*s+lean*t+s*o,y,z)
      }
      const A=.77*s+(s===1?0:-d),B=-.77*s+(s===1?-d:0)
      quad(roof,p(0,A),p(0,B),p(1,B),p(1,A),d+1.55,hypot(W,rise))
      const N=near?29:15,M=near?18:10
      const phase=offset[s>0?1:0],run=hypot(W+.57-lean*s,rise)
      const blanket=[]
      // Ice bridges the eave, compresses in the lee of the chimney and
      // thins to expose individual slates where warm air clears the roof.
      for(let i=0;i<=N;i++){
        const u=i/N,z=A+(B-A)*u,row=[]
        const sag=.21*sin(PI*u)+.092*cos(2*z+phase)+.058*sin(4.94*z)
        for(let j=0;j<=M;j++){
          const t=j/M,v=1-t,x=(W+.57)*v*s+lean*t
          const puff=wind(z*1.06+phase,t*4)+.39*wind(z*2.7,t*9+phase)
          const chimney=Math.hypot(x-X*1.05,(z-Z)*.87)
          const soot=1-T.MathUtils.smoothstep(chimney,.46,2.19)
          const eddy=wind(z*.54+phase,t*3+wash)
          const trough=1-T.MathUtils.smoothstep(Math.abs(t-.52),.18,.51)
          const crust=.24+.13*sin(id*2.37+s)+.12*sin(z*.71+phase)+.19*puff+.12*eddy
          const slough=trough*(.46*soot+.6*Math.max(0,-eddy-.11))
          const depth=crust-slough
          const xx=x+s*v*(depth+.28*v**6)+roofBend(z)*t*t
          const yy=eave+rise*t+v*(depth-sag*v)+t*snowLine(z)+.14*puff*t*v
          const q=F.p(xx,yy,z)
          q.tint=(.56+.44*t)*(.93+.17*eddy+.22*puff)*(1-.71*soot)
            *(.37+.63*T.MathUtils.smoothstep(depth,.0,.18))*(.89+.19*sin(phase))
          row.push(q)
          if(i&&j)quad(cover,blanket[i-1][j-1],row[j-1],q,blanket[i-1][j],
             (d+1.54)/N,run/M,phase+(i-1)*(d+1.54)/N,wash+(j-1)*run/M)
        }
        blanket.push(row)
        if(i){
          const l=blanket[i-1][0],r=row[0]
          const lip=q=>[q[0]-.14*s*cos(F.a),q[1]-.265,q[2]+.14*s*sin(F.a)]
          quad(snow,lip(l),lip(r),r,l)
          quad(snow,p(0,A+(B-A)*(i-1)/N),p(0,z),lip(r),lip(l))
        }
        if(i===0||i===N)for(let j=1;j<=M;j++){
          const U=p((j-1)/M,z),V=row[j-1],R=row[j],S=p(j/M,z)
          if(i===0)quad(snow,U,V,R,S)
          else quad(snow,S,R,V,U)
        }
      }
      const x=(W+.41)*s
      box(wood,F,x-.1*s,eave-.36,-d/2,.35,.48,d+1.47)
      if(near){
        const l=(W+.51)*s
        for(const [dx,y] of [[0,-.25],[s*.29,-.03]]){
          box(wood,F,l+dx,eave+y,.56,.36,rise+.25,.29,lean-l)
        }
        for(let i=0;i<12;i++){
          const z=.61-i*.42
          const height=.22+lengths[s>0?1:0][i]**2*.88
          drum(ice,F,(W+.83)*s,eave+.065-height,z,.003,.066,height,5)
        }
      }
      // A shorter roof breaks through the main one on selected windward
      // pitches. Set the fronts above the sliding snow, clear of the pots.
      const streetEnd=(id<2&&s===(id===0?-1:1))||([3,9,15].includes(id)&&s===-1)
      if(streetEnd||((id+2*s)%5===0&&rise>7.2)){
        const n=streetEnd&&id===0?2:1
        for(let i=0;i<n;i++){
          const z=-d*(i?.72:.23)
          if(s*X>0&&Math.abs(z-Z)<1.79)continue
          const G=F.at((s*(W+.57)*.58+lean*.42)+s*.61,z,s*PI/2)
          const y=eave+.42*rise,r=1.01+.15*frost(),top=y+1.75
          box(body,G,0,y-.42,-1.35,1.76,2.17,2.73)
          tri(body,G.p(-.88,top,.015),G.p(.88,top,.015),G.p(0,top+r,.015),0,0,1.76,0,.88,r)
          attic(G,0,y,.072,.97,1.52,i===0,wood,true)
          for(const k of [-1,1]){
            const g=G.at(0,0,k>0?0:PI)
            const hi=k>0?.35:2.88,lo=k>0?-2.88:-.35
            const Q=(x,z)=>g.p(x,top+r*(1-x/1.08),z)
            quad(roof,Q(1.08,hi),Q(1.08,lo),Q(0,lo),Q(0,hi),3.23,1.51)
            box(wood,G,k*1.04,top-.14,.25,.174,r+.16,.153,-k*1.04)
            for(let j=0;j<6;j++)drift(G,j*k*.207,top+r*(1-j*.18),.09,.21,.22,.46)
            const P=(x,z)=>g.p(x,top+.23+r*(1-x/1.08),z)
            quad(snow,P(1.11,hi),P(1.11,lo),P(0,lo),P(0,hi))
            quad(snow,Q(1.08,hi),Q(1.08,lo),P(1.11,lo),P(1.11,hi))
          }
        }
      }
    }
    // Scalloped wind lip, with no box edge projecting beyond the gable.
    for(let i=0;i<7;i++){
      const z=.02-i*d/6
      drift(F,lean+roofBend(z),eave+rise+snowLine(z)*.67,z,.25+frost()*.19,.21+.23*frost(),.83+d*.07)
    }
    // The paired stone chimney stacks lean away from the ridge.
    box(body,F,X,eave-.04,Z,1,H-eave,1.28,X*.094)
    box(trim,F,X*1.094,H-.61,Z,1.26,.21,1.47)
    box(dark,F,X*1.094,H-.08,Z,1.31,.21,1.59)
    drift(F,X*1.094,H+.08,Z,.76,.31,.87)
    const pots=[3,1,1,2,3,2,1,2][id%8],r=pots===3?.197:pots===1?.32:.259
    for(let j=0;j<pots;j++){
      const h=.45+rnd()*.91,z=Z+(j-(pots-1)*.5)*(r*2.31)
      const K=X*1.094
      drum(id%3===1?slate:umber,F,K,H,z,r,r*.83,h)
      drum(dark,F,K,H+h,z,r*1.12,r*1.02,.14)
      drum(snow,F,K,H+h+.14,z,r*1.08,r,.094)
      drum(iron,F,K,H+h+.235,z,r*.71,r*.7,.04)
      if(j===0&&id%3!==1)flues.push(F.p(K,H+h+.27,z))
    }
    if(id%4===0||id===5){
      const y=eave+rise*.86,x=-X*.87,z=-d*.22
      box(umber,F,x,eave,z,.86,y-eave,1.02,-x*.05)
      box(dark,F,x*.95,y-.23,z,1.17,.36,1.33)
      drift(F,x*.95,y+.11,z,.64,.18,.69)
      drum(iron,F,x*.95,y,z,.26,.19,.66)
      drum(dark,F,x*.95,y+.66,z,.41,.16,.24)
    }
  }
  function sill(F,x,y,z,w,m){
    box(m,F,x,y,z,w,.17,.32)
    box(snow,F,x,y+.17,z+.015,w+.03,.11,.34)
    drift(F,x+w*.14,y+.24,z,.32*w,.106,.19)
  }
  function attic(F,x,y,z,w,h,lit,m,near){
    const power=shopPower
    shopPower=.11+.81*(.5+.5*sin(F.z*11+x*7+y*16))**2
    box(iron,F,x,y,z,w,h,.31)
    image(lit?apartment:dark,F,x,y+.12,z+.172,w-.17,h-.24)
    const count=w<.93?1:w>1.35?3:2,rows=h<1.68?3:4
    for(let k=0;k<=count;k++)box(m,F,x+(k/count-.5)*w*.96,y,z+.22,.091,h,.136)
    for(let i=1;i<rows;i++)box(m,F,x,y+i*h/rows,z+.23,w,.067,.082)
    if(near){
      sill(F,x,y-.12,z+.19,w+.39,m)
      box(m,F,x,y+h,z+.15,w+.28,.17,.29)
      if(cos(F.z+x)>-.32)for(const s of [-1,1]){
        box(m,F,x+s*(w*.5+.22),y+.085,z+.04,.315,h-.1,.115)
        for(const r of [.17,.74])box(iron,F,x+s*(w*.5+.22),y+h*r,z+.11,.341,.075,.07)
      }
      if(lit)image(warmth,F,x,y-h*.37,z+.24,w*2.23,h*1.78)
    }
    shopPower=power
  }
  function lamp(F,x,y,z,power){
    const base=F.at(x,z)
    const old=shopPower
    shopPower=power
    drum(iron,base,0,y,0,.14,.245,.134,6)
    drum(power?glow:iron,base,0,y+.13,0,.203,.246,.44,6)
    for(let i=0;i<6;i++){
      const p=base.at(0,0,(i+.5)*tau/6)
      box(iron,p,0,y+.11,.208,.031,.52,.031)
    }
    drum(iron,base,0,y+.57,0,.33,.106,.235,6)
    drum(snow,base,0,y+.65,0,.29,.079,.225,6)
    drum(gold,base,0,y+.86,0,.054,.014,.17,6)
    if(power){
      streetLights.push({x:base.x,z:base.z,y:y+.37,power,radius:3.69})
      for(let i=0;i<2;i++)image(warmth,base.at(0,0,i*PI/2),0,y-.65,.03,2.16,2.19)
    }
    shopPower=old
  }
  // Bow fronts use three individually glazed faces. Sink the end returns
  // into the wall, with the sill following the same angles around the bay.
  function bowFront(F,x,y,w,h,id,m){
    const P=F.at(x,.09)
    box(m,P,0,.04,.11,w-.071,h+y-.02,.39)
    for(const k of [-1,1,0]){
      const X=k*w*.375,depth=w*.25,Z=.54*Math.abs(k)
      const Q=P.at(X,.819-Z*.5,Math.atan2(k*.54,depth))
      const width=k?hypot(depth,.54):w*.5
      box(m,Q,0,.02,-.161,width+.071,y+h,.34)
      box(iron,Q,0,y,.036,width,h,.09)
      image(shoplit,Q,0,y+.04,.089,width-.073,h-.12,(id+k+8)%8,4,2)
      const panes=k?2:4
      for(let i=0;i<=panes;i++)box(m,Q,(i/panes-.5)*width,y,.125,i%panes?.051:.121,h,.09)
      for(const b of [.31,.69,.86])box(m,Q,0,y+h*b,.14,width,.063,.091)
      sill(Q,0,y-.13,.1,width+.06,m)
      box(m,Q,0,y+h-.06,.071,width+.09,.15,.33)
      for(let i=0;i<4;i++)box(gold,Q,width*(i-1.5)*.23,y+h-.04,.252,.04,.058,.038)
    }
    const light=P.at(0,1.08)
    streetLights.push({x:light.x,z:light.z,y:y+h*.56,power:shopPower*.84,radius:4.42})
    image(warmth,P,0,y-h*.29,1.06,w*1.25,h*1.49)
  }
  function bay(F,x,y,z,w,h,id,m){
    if([0,3,5,7,12].includes(id))return bowFront(F,x,y,w,h,id,m)
    const P=F.at(x,z)
    box(m,P,0,y-.42,0,w+.15,.49,.81)
    box(m,P,0,y+h-.03,.07,w+.21,.24,.88)
    box(iron,P,0,y,.22,w,h,.29)
    image(shoplit,P,0,y,.401,w,h,id%8,4,2)
    box(gold,P,0,y+h-.14,.462,w,.048,.077)
    const panes=w<2.25?3:id===9?8:id===15?4:6
    for(let j=0;j<=panes;j++){
      const thick=(j===0||j===panes||2*j===panes) ? .126 : .049
      box(m,P,w*(j/panes-.5),y,.46,thick,h,.11)
    }
    for(let j=1;j<4;j++)box(wood,P,0,y+h*j/4,.485,w,.045,.073)
    for(const s of [-1,1]){
      const G=P.at(s*w*.5,0,s*PI/2)
      image(shoplit,G,0,y,.067,.79,h,(id+1)%8,4,2)
      for(let i=1;i<4;i++)box(m,G,0,y+h*i/4,.115,.84,.083,.124)
      box(m,G,0,y,.13,.1,h,.14)
    }
    sill(P,0,y-.15,.48,w+.27,m)
    if(shopPower>.07){
      const offset=(id%2?-.18:.16)*w
      const source=P.at(offset,.52)
      streetLights.push({x:source.x,z:source.z,y:y+h*.5,power:shopPower*.84,radius:4.42})
      image(warmth,P,offset,y-h*.29,.56,w*1.12,h*1.51)
    }else{
      // Shutters are hung in two leaves with an uneven meeting stile.
      for(const side of [-1,1]){
        const B=P.at(side*w*.249,.573,side*.013)
        for(let j=0;j<7;j++)box(m,B,(j-3)*w/14,y,0,w/14-.012,h-.04,.077)
        for(const dy of [.17,h-.29])box(wood,B,0,y+dy,.068,w*.491,.116,.061)
        box(wood,B,side*w*.205,y+.261,.07,.111,h-.54,.076,-side*w*.414)
        for(const dy of [.23,h-.234])box(iron,B,side*w*.164,y+dy,.117,w*.155,.06,.038)
      }
    }
  }
  function tradeSign(F,x,id){
    // Elliptical pub board, postal shield, bookseller's cut corners and
    // a narrow scalloped chemist's badge. All are hung clear of the snow.
    const i=[0,4,9,13].indexOf(id)
    const [w,h,y,z,twist]=[
      [1.57,1.09,3.12,1.94,.062],[1.17,1.04,3.41,1.74,-.084],
      [.925,.78,3.02,1.685,.113],[.871,1.216,3.311,1.621,-.052]
    ][i]
    const P=F.at(x,z,PI*.5+twist)
    const B=F.at(x,0,PI*.5),beam=y+.5*h+.414
    const depth=.061
    const edge=a=>{
      const c=cos(a),s=sin(a)
      const angular=i===2?1/Math.pow(c**8+s**8,1/8):1
      const nick=1-.021*(.5+.5*sin(a*21+i))**4
      const taper=i===1?.91+.129*s:i===3?.913+.074*cos(6*a):1
      return [c*angular*nick*taper,s*angular*nick]
    }
    const board=(u,v,d)=>P.p(u*w*.5,y+v*h*.5+.018*u,d)
    const inlay=(u,v,side)=>[((i%3)+.5+.483*side*u)/3,
      1-(Math.floor(i/3)+.5-.483*v)/2]
    const steps=43
    for(let j=0;j<steps;j++){
      const [a,b]=edge(tau*j/steps),[c,d]=edge(tau*(j+1)/steps)
      quad(wood,board(a,b,-depth),board(c,d,-depth),board(c,d,depth),board(a,b,depth),
        .127,.121,j*.127,.337)
      for(const s of [-1,1]){
        const u=s>0?[a,b]:[c,d],v=s>0?[c,d]:[a,b]
        const face=(x,y)=>board(x,y,depth*s)
        tri(sign,face(0,0),face(...u),face(...v),inlay(0,0,s),inlay(...u,s),inlay(...v,s))
        // A narrow raised lip around the two faces, missing on the oldest.
        if(i===0||i===3){
          const lip=(x,y,k)=>board(x*k,y*k,(depth+.004)*s)
          quad(i===0?gold:wood,lip(...u,.906),lip(...u,.944),lip(...v,.944),lip(...v,.906))
        }
      }
      if(b>.67&&j%2===0)drift(P,a*w*.5,y+b*h*.5+.016*a,0,.132,.041+.023*sin(j),.074)
    }
    // Forged backplate, diagonal brace, curlicue and hand-linked chains.
    box(iron,B,-.21,beam-.61,0,.092,.862,.18)
    box(iron,B,-(z+w*.59)/2,beam,0,z+w*.59,.061,.069)
    box(iron,B,-.218,beam-.561,0,.054,.605,.069,-.954)
    drum(gold,B,-z-w*.59,beam,0,.057,.042,.084,8)
    for(let j=0;j<18;j++){
      const a=j*PI*.083
      box(iron,B,-1.09+.174*cos(a),beam-.194+.169*sin(a),0,.056,.056,.042)
    }
    for(const s of [-1,1]){
      const u=s*w*.218,hanger=beam-y-h*.33
      const links=Math.ceil(hanger/.064)
      for(let j=0;j<links;j++){
        const hook=B.at(-z+u,-sin(twist)*u*j/links,j%2?PI/2:0)
        const level=beam-(j+.5)*hanger/links
        for(const k of [-1,1]){
          box(iron,hook,k*.023,level-.048,0,.013,.096,.013)
          box(iron,hook,0,level+k*.041,0,.052,.014,.014)
        }
      }
      for(const k of [-1,1]){
        box(iron,P,u,y+h*.318,k*.07,.049,.156,.016)
        box(gold,P,u,y+h*.336,k*.083,.032,.031,.023)
      }
    }
  }
  function counter(F,w,e,id,m){
    const doorX=[-1,0,1,-1,1,-1,0,1,-1,-1,-1,0,1,0,0,-1][id]*w*.275
    const door=F.at(doorX,.09)
    box(m,F,0,.04,.05,w+.07,3.73,.22)
    // A plaster spandrel or a row of corbels picks out the older tenements.
    if([2,4,6,10,13].includes(id)){
      const fill=id===2||id===4?whitewash:slate
      box(fill,F,0,2.65,.17,w-.69,.78,.093)
      const count=id%2===0?6:9
      for(let i=1;i<count;i++){
        const u=(i/count-.5)*(w-.65)
        box(wood,F,u,2.62,.24,.124,.84,.132)
        box(dark,F,u,3.22,.31,.189,.26,.216)
      }
    }else if(id!==1){
      for(let j=0;j<9;j++){
        const u=(j-4)*w*.107
        box(wood,F,u,3.24,.267,.105,.25,.47)
        box(m,F,u,3.04,.212,.105,.21,.29)
        if(id%2===1)box(gold,F,u,3.31,.512,.05,.06,.018)
      }
    }
    box(wood,F,0,3.45,.19,w+.36,.32,.58)
    box(gold,F,0,3.48,.53,w+.19,.05,.065)
    if(id===1){
      box(wood,F,.18,2.72,.348,3.67,.665,.394)
      image(sign,F,.18,2.746,.548,3.56,.609,4,3,2)
    }
    box(wood,F,0,3.69,.47,w+.54,.29,.92)
    box(snow,F,0,3.96,.45,w+.65,.23,.98)
    for(let i=0;i<8;i++)drift(F,(i-3.5)*w/8,4.08,.57,w*.13,.19+.11*rnd(),.52)
    for(const s of [-1,1]){
      box(m,F,s*(w*.5-.243),0,.28,.41,3.75,.54)
      box(gold,F,s*(w*.5-.24),2.52,.39,.57,.14,.49)
      box(wood,F,s*(w*.5-.24),.04,.33,.54,.44,.6)
      // Lanterns are hung on the entrance side at different heights.
      // Empty brackets and spent wicks mark the shuttered shops.
      const entry=doorX===0?(id===1?1:-1):Math.sign(doorX)
      const power=s===entry?[.74,.97,.22,.56,.87,.03,.59,1,.26,.82,0,.49,.11,.83,.46,.64][id]:
        id===0||id===7?.29:0
      if(power||s===entry){
        const high=1.73+.216*sin(id*17.87+s)
        const lateral=s*(w*.5-.32)
        box(iron,F,lateral,high+.9,.68,.087,.12,.87)
        lamp(F,lateral,high,1.09,power)
      }
    }
    // Stained timber entrance and brass latch.
    box(iron,door,0,.05,.094,1.65,2.5,.17)
    const oak=id%3===0?wood:paint[(id+4)%8]
    for(let i=0;i<8;i++)box(oak,door,(i-3.5)*.178,.08,.18,.17,2.41,.1)
    if(id%3!==0){
      for(const x of [-.317,.317])box(wood,door,x,.31,.231,.54,.66,.049)
      for(const x of [-.317,.317])box(oak,door,x,.38,.262,.42,.52,.028)
      box(gold,door,0,1.03,.269,.54,.126,.037)
      box(iron,door,0,1.072,.289,.414,.034,.014)
    }
    for(const s of [-1,1])box(m,door,s*.827,.04,.26,.21,2.57,.21)
    image(apartment,door,0,1.21,.253,1.01,.89)
    for(let j=-1;j<=1;j++){
      box(wood,door,j*.51,1.12,.285,.079,1.07,.111)
      box(wood,door,0,1.634+j*.49,.29,1.09,.084,.127)
    }
    drum(gold,door,.52,.89,.338,.081,.079,.19)
    if([0,5,8,11,15].includes(id)){
      for(const k of [-1,1]){
        box(wood,door,k*.89,2.39,.42,.144,.52,.49)
        box(wood,door,k*.89,2.78,.62,.188,.173,.91)
      }
      box(roof,door,0,2.9,.66,2.42,.17,1.4)
      box(snow,door,0,3.07,.66,2.48,.131,1.43)
      for(let j=0;j<5;j++)drift(door,(j-2)*.45,3.19,1.12,.45,.095+.15*frost(),.38)
    }
    box(trim,door,0,.005,.43,1.85,.145,.92)
    box(snow,door,0,.15,.43,1.95,.058,.98)
    if(doorX===0)for(const k of [1,-1])bay(F,k*w*.284,.57,.469,w*.259,1.92,id,m)
    else bay(F,-Math.sign(doorX)*w*.121,.56,.465,w*.502,1.93,id,m)
    // Worn-through timber on the edge of the stall, nail heads and split varnish.
    for(let j=0;j<36;j++){
      const x=(wear()-.5)*(w-.5),r=wear()*.28+.045
      box(j%5?wood:iron,F,x,3.71+wear()*.17,.94,r,.007+wear()*.04,.007)
    }
    for(const side of [-1,1]){
      for(let j=0;j<19;j++){
        const x=side*(w*.5-.24)+(wear()-.5)*.23
        const y=wear()**1.5*1.94+.44
        box(wood,F,x,y,.555,.02+wear()**3*.108,.024+wear()*.17,.011)
      }
    }
    if([0,4,9,13].includes(id))tradeSign(F,[0,9].includes(id)?w*.286:-w*.322,id)
    for(let i=0;i<4;i++)drift(F,(i===0?-1:1)*(w*.47-.76*rnd()),.015,.76,.48+rnd()*.91,.18+rnd()*.36,.32+rnd()*.47)
  }
  function barrel(F,x,z,s){
    const B=F.at(x,z)
    drum(wood,B,0,0,0,.36*s,.48*s,.59*s,10)
    drum(wood,B,0,.59*s,0,.48*s,.36*s,.59*s,10)
    for(const h of [.17,.46,.73,1.01]){
      const r=(.499-.20*Math.abs(.59-h))*s
      drum(iron,B,0,h*s,0,r,r,.064*s,10)
    }
    drift(B,0,1.17*s,0,.41*s,.17*s,.41*s)
    circle(B.x,B.z,.47*s)
  }
  const packing=new T.MeshStandardMaterial({color:0xae845a,roughness:.94})
  const hemp=new T.MeshStandardMaterial({color:0xd8c195,roughness:.91})
  ageOak(packing,hemp)
  // A grocer's slatted box and post-office deliveries sit out of the cart
  // ruts. Keep the footprints in the collision map at their actual offsets.
  function crate(F,x,z,y,a,size,parcels){
    const B=F.at(x,z,a),w=size,d=.76*w,h=.74*w
    if(y===0)circle(B.x,B.z,w*.61)
    box(wood,B,0,y+.03,0,w,.097,d)
    box(dark,B,0,y+.125,0,w-.055,h-.16,d-.048)
    for(const k of [-1,1]){
      for(let j=0;j<4;j++){
        box(packing,B,0,y+j*h/4,k*d*.5,w,h/4-.017,.043)
        box(packing,B,k*w*.5,y+j*h/4,0,.049,h/4-.012,d)
      }
      for(const s of [-1,1]){
        box(wood,B,s*w*.459,y,k*d*.5,.083,h,.115)
        for(const n of [.19,.81])box(iron,B,s*w*.459,y+h*n,k*(d*.5+.061),.032,.03,.012)
      }
      box(wood,B,-w*.383,y+.025,k*(d*.5+.036),.097,h-.05,.055,w*.766)
    }
    for(let j=0;j<5;j++)box(packing,B,0,y+h,(j-2)*d/5,w,.045,d/5-.012)
    if(!parcels){
      drift(B,.08,y+h+.06,0,w*.51,.085,d*.51)
      return
    }
    let top=y+h+.046
    for(const [u,v,dy,turn] of [[.68,.47,.275,-.19],[.38,.29,.17,.28]]){
      const P=B.at(turn*.24,.043,turn)
      box(packing,P,0,top,0,u,dy,v)
      box(hemp,P,-u*.14,top,0,.018,dy+.012,v+.008)
      box(hemp,P,0,top,0,u+.011,dy+.008,.019)
      box(hemp,P,-u*.14,top+dy,0,.067,.037,.059)
      box(paint[3],P,.08,top+dy,0,.084,.024,.065)
      top+=dy+.012
    }
  }
  // Street survey. The old inns and their stables run along the street, the
  // merchants' narrow plots run across it. Each house keeps its own building
  // line, ridge, and party wall. The last two values are setback and skew.
  const houses=[
    [8.16,8.85,7.28, -.43,-.015], [7.65,5.03,9.21, 1.52, .058],
    [6.83,5.38,6.45, 1.81, .101], [8.16,7.84,4.48, -.23,-.014],
    [7.93,7.24,6.21,  .08, .011], [7.51,9.71,9.18, -.44, .015],
    [7.62,4.79,4.22, -.66,-.023], [6.72,5.34,8.38, 1.28,-.083],
    [8.11,7.31,10.8,  .63, .028], [7.93,7.25,6.33,  .16, .01 ],
    [7.81,5.74,6.71, 2.15,-.059], [8.17,6.82,5.17, -.68,-.034],
    [6.88,9.25,5.86,  .05,-.015], [7.77,4.86,6.38,  .87, .057],
    [7.88,6.79,8.74, -.58, .028], [6.91,7.54,4.65, 1.42,-.093]
  ]
  // A corbelled corner stair and a timber watch turret mark the two inns.
  function turret(F,x,top,r,wall,painted){
    const P=F.at(x,-.35)
    const n=8
    for(const [h,a,b] of [[4.1,.36,.66],[4.43,.66,.7],[4.59,.7,.91],[4.86,.91,1]])
      drum(trim,P,0,h,0,r*a,r*b,.36,n)
    drum(wall,P,0,5.1,0,r,r,top-5.1,n)
    for(const y of [5.1,top-2.59,top-.54,top-.25])
      drum(dark,P,0,y,0,r+.083,r+.083,.17,n)
    for(let i=-2;i<=2;i++){
      const G=P.at(0,0,i*PI/4),z=.928*r
      attic(G,0,top-2.33,z,.62,1.57,i!==1,painted,false)
      box(trim,G,0,top-2.38,z+.13,.86,.108,.23)
      box(wood,G,.375*r,5.25,z,.093,top-5.48,.12)
    }
    const h=r*3.26
    drum(roof,P,0,top-.1,0,r+.37,.018,h,n)
    drum(snow,P,0,top+.28,0,r+.41,.051,h-.14,n)
    for(let i=0;i<8;i++){
      const G=P.at(0,0,i*PI/4)
      drift(G,.08,top+.26,r+.22,.56,.15+.18*frost(),.28)
      drum(ice,G,.09,top-.24,r+.22,.004,.047,.56,5)
    }
    drum(gold,P,0,top+h,0,.131,.086,.24)
    drum(iron,P,0,top+h+.22,0,.045,.005,.85)
    tri(painted,P.p(0,top+h+.78,0),P.p(.77,top+h+.61,0),P.p(0,top+h+.42,0))
  }
  // Crow-stepped sandstone copings, built from individually capped courses.
  function skews(F,w,e,rise,peak,wall){
    const n=Math.round(rise/.74),step=rise/n
    for(const s of [-1,1]){
      const b=(w*.5+.52-peak*s)/n
      for(let j=0;j<n;j++){
        const x=peak+s*(j+.5)*b,y=e+rise-step*j
        box(wall,F,x,y-step-.24,.44,b+.02,step+.74,.94)
        box(trim,F,x,y+.49,.44,b+.14,.132,1.08)
        box(snow,F,x,y+.62,.44,b+.112,.09,1.03)
        if(j%2)drift(F,x,y+.68,.61,b*.61,.14,.43)
      }
    }
    box(trim,F,peak,e+rise+.61,.46,.43,.65,.64)
    drum(iron,F,peak,e+rise+1.25,.46,.13,.03,.85)
  }
  // Two and three light projecting bays with a snow-capped timber hood.
  function oriel(F,x,y,w,m,n){
    const G=F.at(x,.41)
    box(m,G,0,y-.21,0,w+.19,2.08,.93)
    for(let i=0;i<n;i++)attic(G,((i+.5)/n-.5)*w,y,.505,w/n-.08,1.63,i%3!==2,m,false)
    for(const k of [-1,1]){
      const P=G.at(k*w*.5,0,k*PI/2)
      attic(P,.03,y,.112,.76,1.63,true,m,false)
      box(wood,G,k*w*.38,y-.58,0,.19,.5,.69)
    }
    sill(G,0,y-.21,.58,w+.28,m)
    box(wood,G,0,y+1.75,.17,w+.53,.25,1.36)
    box(snow,G,0,y+2,.17,w+.48,.16,1.36)
    drift(G,-w*.17,y+2.13,.47,w*.43,.22,.59)
  }
  function building(x,z,a,w,d,e,rise,id,near){
    const F=frame(x,z,a),body=walls[([2,1,3,0,1,2,0,1,3,0,2,3,1,0,1,3][id]??id)%4],m=paint[id%8]
    const longhouse=[0,3,6,9,11,15,19,22].includes(id)
    const stepped=[4,10,12].includes(id)
    const C=F.at(0,-d*.5)
    rect(C.x,C.z,d+.15,w-.08)
    if(near){
      const L=F.at(0,.35)
      rect(L.x,L.z,1.24,w-.24)
    }
    batch=masses
    box(body,F,0,-.24,-d*.5,w,e+.24,d)
    box(dark,F,0,-.18,-d*.5,w+.24,.71,d+.16)
    const peak=stepped?0:(rnd()-.5)*w*.315
    shopPower=[.72,1.05,.016,.36,.65,.11,.96,.59,.19,.75,.009,.98,.021,.52,.29,.84][id]??.51
    if(longhouse)roofline(F.at(w*.5,-d*.5,PI*.5),d,w,e,rise,peak,body,near,id)
    else roofline(F,w,d,e,rise,peak,body,near,id)
    if(stepped)skews(F,w,e,rise,peak,body)
    if(id===0)turret(F,-w*.338,11.91,1.59,body,m)
    if(id===11)turret(F,-w*.353,9.14,1.17,body,m)
    for(const k of [-1,1]){
      // The side elevation is exposed rubble with three timber-framed
      // bays. Frame the masonry rather than sheathing the entire facade.
      const side=F.at(w*.5*k,-d*.5,k*PI/2)
      for(const y of [.56,3.34,e-.36])box(wood,side,0,y,.075,d+.21,.23,.21)
      for(let j=0;j<=3;j++)box(wood,side,(j/3-.5)*d,.29,.044,.24,e-.12,.24)
      for(let j=0;j<3;j++){
        const x=(j-1)*d/3
        box(wood,side,x-d/6+.15,3.43,.1,.156,e-3.75,.16,d/3-.29)
        if(e>6.38&&j===1)attic(side,0,4.01,.17,1.33,1.54,true,m,false)
      }
      for(let j=0;j<3;j++){
        const S=F.at(w*.5*k,-(j+.5)*d/3,k*PI/2)
        attic(S,0,1.08,.14,1.17,1.68,rnd()>.54,wood,false)
      }
    }
    const rear=F.at(0,-d,PI)
    for(const k of [-1,1])attic(rear,k*w*.235,1.45,.035,1.26,1.68,rnd()>.57,wood,false)
    if(!longhouse)attic(rear,-peak*.31,e+.94,.03,1.17,1.53,rnd()>.56,wood,false)
    if(!near){
      for(const i of [-1,0,1])attic(F,i*w*.257,1.1,0,1.26,1.83,rnd()>.46,wood,false)
      if(!longhouse)attic(F,peak*.33,e+.48,0,1.39,1.9,rnd()>.53,wood,false)
      return
    }
    box(m,F,0,.03,.04,w,3.71,.17)
    box(wood,F,0,e-.26,.036,w+.52,.26,.26)
    // Jetty over the shop floor. The rafters lean towards the cocked ridge.
    const side=e>=6.44
    if(id===0||id===11)oriel(F,1.07,4.59,3.35,m,3)
    else if(id===5||id===9)oriel(F,-.16,4.71,4.53,m,4)
    else if(side)for(const s of [-1,1]){
      attic(F,w*.235*s,4.52,.075,1.34,1.46,rnd()>.33,m,true)
    }
    if(e>8.5)for(let j=-1;j<=1;j++){
      if(id===0&&j===-1)continue
      attic(F,w*.264*j,6.99,.065,1.19,1.49,rnd()>.45,wood,true)
    }
    const h=rise>8.25?2.27:1.87
    if(longhouse){
      box(wood,F,0,e-.56,.21,w+.2,.19,.47)
      for(let i=0;i<9;i++)box(wood,F,w*(i-4)/9,e-.58,.37,.135,.39,.59)
    }else if(id===2||id===8){
      oriel(F,peak*.24,e+.37,2.46,m,2)
    }else if(id%3===1){
      for(const k of [-1,1])attic(F,peak*.22+k*.81,e+.41,.023,1.08,h,rnd()>.45,m,true)
    }else attic(F,peak*.22,e+.43,.021,1.43,h,rnd()>.29,m,true)
    if(!longhouse&&rise>7.3)attic(F,peak*.57,e+rise*.48,.017,1,1.34,rnd()>.43,wood,false)
    batch=small
    for(const dir of [-1,1]){
      const X=w*.415*dir
      box(wood,F,X,3.73,.21,.19,e-3.73,.21,.21*dir)
      if(!longhouse&&!stepped){
        box(wood,F,X,e-.11,.26,.19,rise*.39,.19,-X*.52+peak*.33)
        box(wood,F,X,e+.02,.31,.17,rise*.19,.11,-X*.76+peak*.22)
      }
      for(let i=0;i<4;i++)drum(ice,F,X+rnd()*.61-.27,3.25+rnd()*.22,.913,.003,.066,.68,5)
    }
    counter(F,w,e,id,m)
    if(id===4){
      crate(F,1.94,1.78,0,.24,1.04,true)
      crate(F,1.04,1.63,0,-.14,.65,false)
      crate(F,2.96,1.67,0,-.29,.74,false)
    }else if(id===9){
      crate(F,-2.45,1.76,0,-.13,1.03,false)
      crate(F,-1.41,1.67,0,.27,.82,false)
    }
    if(id%3===1||id%5===0){
      barrel(F,w*.39,1.43,.92)
      barrel(F,w*.28,1.34,.68)
    }
  }
  for(let row=0;row<2;row++)for(let i=0;i<8;i++){
    const k=row===0?1:-1
    const id=i*2+row
    const [w,e,rise,setback,skew]=houses[id]
    const x=22-k*(7.22+setback),z=374.83-8.61*i+(rnd()-.5)*.19
    building(x,z,k*PI*.5+skew,w,7.5+rnd()*2.75,e,rise,id,true)
  }
  for(const k of [1,-1])for(let i=0;i<7;i++){
    const x=22-k*(20.91+rnd()*2.4),z=375-i*10.27
    building(x,z,k*PI*.5+.19*(rnd()-.5),8.46+rnd()*.4,9,5.95+rnd()*3.3,8.8+rnd()*5.34,i+18,false)
  }
  // Local bounce on the woodwork and packages. Each vertex only receives
  // light from sources visible on its front side and within the lamp radius.
  const lanterns=new Set([wood,packing,hemp,...paint])
  for(const mat of lanterns){
    mat.onBeforeCompile=shader=>{
      shader.vertexShader='attribute float bounce; varying float vBounce;\n'+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\n vBounce=bounce;')
      shader.fragmentShader='varying float vBounce;\n'+shader.fragmentShader
        .replace('#include <opaque_fragment>',`
          outgoingLight+=vBounce*vec3(1.45,.79,.36)*(diffuseColor.rgb+vec3(.011));
          #include <opaque_fragment>
        `)
    }
  }
  function flush(data,parent){
    for(const [mat,{p,uv,rgb}] of data){
      const geometry=new T.BufferGeometry()
      geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
      geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      if(rgb)geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
      geometry.computeVertexNormals();geometry.computeBoundingSphere()
      if(lanterns.has(mat)){
        const bounce=new Float32Array(p.length/3),normal=geometry.attributes.normal.array
        for(let i=0;i<p.length;i+=3){
          if(p[i+1]>37||Math.abs(p[i]-22)>10)continue
          for(const source of streetLights){
            const dz=source.z-p[i+2]
            if(Math.abs(dz)>3.8)continue
            const dx=source.x-p[i],dy=31+source.y-p[i+1]
            const d2=dx*dx+dy*dy+dz*dz
            const facing=(normal[i]*dx+normal[i+1]*dy+normal[i+2]*dz)/Math.sqrt(.001+d2)
            bounce[i/3]+=source.power*(.21+.79*max(0,facing))*max(0,1-d2/14)/(.39+d2)
          }
        }
        geometry.setAttribute('bounce',new T.BufferAttribute(bounce,1))
      }
      if(mat===cover){
        // The snow surface is continuous, even where the batched timber
        // and stone geometry requires hard edges.
        const normals=geometry.attributes.normal,shared=new Map(),samples=[]
        for(let i=0;i<normals.count;i++){
          const key=[p[3*i],p[3*i+1],p[3*i+2]].join(',')
          let q=shared.get(key)
          if(!q){q=new T.Vector3();shared.set(key,q)}
          q.x+=normals.getX(i);q.y+=normals.getY(i);q.z+=normals.getZ(i)
          samples.push(q)
        }
        for(const q of shared.values())q.normalize()
        samples.forEach((q,i)=>normals.setXYZ(i,q.x,q.y,q.z))
      }
      const m=new T.Mesh(geometry,mat)
      m.castShadow=m.receiveShadow=!mat.isMeshBasicMaterial
      if(mat===warmth)m.renderOrder=3
      parent.add(m)
    }
    data.clear()
  }
  flush(masses,village);flush(small,details)
  // Wisps peel off individual pots and bend into the same prevailing wind.
  // The lighter perimeter disappears before a wisp reaches its loop point.
  const chimney=new T.BufferGeometry(),origins=[],ages=[]
  for(const origin of flues){
    const start=frost()
    for(let i=0;i<22;i++){
      origins.push(...origin)
      ages.push((i/22+start)%1)
    }
  }
  chimney.setAttribute('position',new T.Float32BufferAttribute(origins,3))
  chimney.setAttribute('age',new T.Float32BufferAttribute(ages,1))
  const time={value:0},height={value:900}
  const vapor=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time,height,noiseMap:{value:powder}},
    vertexShader:`
      uniform float time,height;
      attribute float age;
      varying vec2 puff;
      void main(){
        float t=fract(age+time*.115);
        float offset=position.z*.19+time*1.55;
        vec3 P=position+vec3(-6.6*t*t+.64*t*sin(t*8.-offset),7.*t,2.7*t*t+.55*t*cos(t*7.-offset));
        vec4 v=modelViewMatrix*vec4(P,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp((.27+2.71*t)*height*projectionMatrix[1][1]*.5/max(.1,-v.z),1.,190.);
        puff=vec2(t,smoothstep(.0,.085,t)*(1.-smoothstep(.1,1.,t))*(1.-smoothstep(60.,153.,length(v.xyz))));
      }`,
    fragmentShader:`
      uniform sampler2D noiseMap;
      varying vec2 puff;
      void main(){
        vec2 d=gl_PointCoord-.5;
        float cloud=texture2D(noiseMap,d*.38+puff.x).r;
        float alpha=(1.-smoothstep(.01,.24,dot(d,d)))*(.015+.106*cloud)*puff.y;
        gl_FragColor=vec4(.12,.152,.18,alpha);
      }`
  })
  const smoke=new T.Points(chimney,vapor)
  smoke.frustumCulled=false
  smoke.name='Hearth smoke'
  village.add(smoke)
  updates.push((t,dt,cam)=>{
    const p=cam.position,dist=hypot(p.x-22,p.y-34,p.z-344)
    village.visible=dist<480
    details.visible=dist<157
    smoke.visible=dist<185
    time.value=t
    height.value=renderer?.domElement?.height||900
  })
}
