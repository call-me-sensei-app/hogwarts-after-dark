import {ageOak,metalwork} from './artisan.js'
// Lakeside approach, in metres. A single set of staircase endpoints drives
// both the tapered masonry and the continuous surface under the walk camera.
export function build({scene,THREE:T,rect,materials,updates,floors}){
  const {stone,trim,dark,glass,roof}=materials
  const root=new T.Group()
  root.name='Boat landing · The Black Lake'
  const mat=(color,metalness=.04)=>new T.MeshStandardMaterial({color,metalness,roughness:.72})
  const oak=mat(0x786c57), board=mat(0x948575), walnut=mat(0x433b35), gilt=mat(0xcf9a4c,.6), teal=mat(0x203e43), cord=mat(0xab8556)
  ageOak(oak,board,walnut);metalwork(gilt)
  let batches=new Map()
  function triangle(m,a,b,c,u,v,w){
    if(!batches.has(m))batches.set(m,{p:[],uv:[]})
    const s=batches.get(m)
    s.p.push(...a,...b,...c)
    s.uv.push(...u,...v,...w)
  }
  const dist=(a,b)=>Math.hypot(...a.map((t,i)=>t-b[i]))
  function quad(m,a,b,c,d,u=0,v=0){
    const w=dist(a,b),h=dist(a,d)
    triangle(m,a,b,c,[u,v],[u+w,v],[u+w,v+h])
    triangle(m,a,c,d,[u,v],[u+w,v+h],[u,v+h])
  }
  function flush(target){
    for(const [m,s] of batches){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(s.p,3))
      g.setAttribute('uv',new T.Float32BufferAttribute(s.uv,2))
      g.computeVertexNormals()
      const mesh=new T.Mesh(g,m)
      mesh.castShadow=mesh.receiveShadow=m!==glass
      target.add(mesh)
    }
    batches.clear()
  }
  // Eight corners: lower southwest, southeast, northeast, northwest; then upper.
  function block(m,p){
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      quad(m,p[i],p[j],p[j+4],p[i+4],p[i][0]+p[i][2],p[i][1])
    }
    quad(m,p[4],p[5],p[6],p[7])
    quad(m,p[3],p[2],p[1],p[0])
  }
  function box(m,x,y,z,w,h,d){
    const X=w/2,Y=h/2,Z=d/2
    block(m,[-Y,Y].flatMap(i=>[[x-X,y+i,z+Z],[x+X,y+i,z+Z],[x+X,y+i,z-Z],[x-X,y+i,z-Z]]))
  }
  function pole(m,x,y,z,b,t,h,n=8){
    const a=(i,r,Y)=>[x+r*Math.sin(2*Math.PI*i/n),Y,z+r*Math.cos(2*Math.PI*i/n)]
    for(let i=0;i<n;i++){
      const A=a(i,b,y),B=a(i+1,b,y),C=a(i+1,t,y+h),D=a(i,t,y+h)
      if(t>0){
        quad(m,A,B,C,D)
        triangle(m,[x,y+h,z],D,C,[.5,.5],[0,0],[1,1])
      } else triangle(m,A,B,C,[0,0],[1,0],[.5,1])
    }
  }
  function beam(m,a,b,w,d=w){
    const y=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
    const x=new T.Vector3().crossVectors(y,Math.abs(y.z)<.96?new T.Vector3(0,0,1):new T.Vector3(0,1,0)).normalize()
    const z=new T.Vector3().crossVectors(x,y).normalize()
    const p=(at,i,j)=>new T.Vector3(...at).addScaledVector(x,w*i/2).addScaledVector(z,d*j/2).toArray()
    block(m,[a,b].flatMap(at=>[p(at,-1,1),p(at,1,1),p(at,1,-1),p(at,-1,-1)]))
  }
  function lamp(x,y,z,s=1){
    pole(dark,x,y,z,.27*s,.18*s,.17*s,6)
    pole(glass,x,y+.17*s,z,.16*s,.21*s,.43*s,6)
    pole(gilt,x,y+.6*s,z,.29*s,.035*s,.26*s,6)
    pole(gilt,x,y+.83*s,z,.045*s,0,.17*s,6)
    for(let i=0;i<6;i++){
      const off=(r,h)=>[x+r*s*Math.sin(i*Math.PI/3),y+h*s,z+r*s*Math.cos(i*Math.PI/3)]
      beam(dark,off(.17,.15),off(.22,.6),.026*s)
    }
  }
  const spans=[]
  function surface(x,z,w,d,y){
    spans.push({x,z,w:w/2,d:d/2,y:typeof y==='function'?y:()=>y})
  }
  function fixed(m,x,y,z,w,h,d){
    box(m,x,y,z,w,h,d)
    rect(x,z,w,d)
  }
  function landing(x,y,z,sides){
    surface(x,z,4,4,y)
    box(stone,x,(y-2)/2,z,3.75,y+2,3.75)
    for(const [off,w,h] of [[-.46,4.18,.42],[-.14,4,.28],[-1.05,3.92,.14],[-1.5,3.92,.14]])box(trim,x,y+off,z,w,h,w)
    for(let h=3.2;h<y-2.2;h+=5.46){
      box(trim,x,h,z,3.91,.22,3.91)
      box(dark,x,h-.2,z,3.83,.18,3.83)
    }
    box(dark,x,.24,z,4,.84,4)
    for(const [dx,dz] of sides){
      fixed(stone,x+dx*1.87,y+.41,z+dz*1.87,dx?.29:4,.82,dz?.29:4)
      box(trim,x+dx*1.87,y+.88,z+dz*1.87,dx?.41:4,.15,dz?.41:4)
    }
    for(const dx of [-1,1]) for(const dz of [-1,1]){
      const X=x+dx*1.85,Z=z+dz*1.85
      box(trim,X,y+.54,Z,.44,1.1,.44)
      box(trim,X,y+1.1,Z,.54,.14,.54)
      if(sides.some(([i,j])=>dx===i)&&sides.some(([i,j])=>dz===j)) lamp(X,y+1.17,Z,1.2)
    }
  }
  // Local X moves downhill and local Z measures across the flight.
  function flight(x,y,z,X,Y,Z){
    const L=Math.hypot(X-x,Z-z),c=(X-x)/L,s=(Z-z)/L
    const p=(u,h,v)=>[x+c*u-s*v,h,z+s*u+c*v]
    const cub=(m,u,h,v,w,t,d)=>box(m,...p(u,h,v),c?w:d,t,c?d:w)
    const top=u=>y+u/L*(Y-y)
    const N=Math.max(1,Math.ceil((y-Y)/.218)),run=L/N
    surface((x+X)/2,(z+Z)/2,c?L:4,c?4:L,(a,b)=>top(c*(a-x)+s*(b-z)))
    for(let i=0;i<N;i++){
      const u=(i+.5)*run,h=top(u)
      cub(stone,u,h-.42,0,run,.84,3.72)
      cub(trim,u,h-.055,0,run+.038,.11,3.79)
    }
    for(const sign of [-1,1]){
      const v=sign*1.87
      const [a,,b]=p(L/2,0,v)
      rect(a,b,c?L:.31,c?.31:L)
      for(const [B,C,W,m] of [[-.55,.75,.29,stone],[.75,.93,.4,trim],[-.83,-.59,.42,trim]]){
        block(m,[B,C].flatMap(H=>[p(0,y+H,v+W/2),p(L,Y+H,v+W/2),p(L,Y+H,v-W/2),p(0,y+H,v-W/2)]))
      }
      for(let i=1;i<Math.round(L/3);i++){
        const u=i*L/Math.round(L/3)
        cub(trim,u,top(u)+.46,v,.35,1.14,.43)
        cub(trim,u,top(u)+1.07,v,.43,.13,.51)
      }
    }
    // Barrel vaults below the flights, tapering to the shore.
    const bays=Math.ceil(L/7.5)
    for(let j=0;j<bays;j++){
      const u0=L*j/bays,u1=L*(j+1)/bays,w=u1-u0,r=w/2
      if(top(u1)<2.6){
        block(stone,[false,true].flatMap(f=>[p(u0,f?top(u0)-.56:-3,1.76),p(u1,f?top(u1)-.56:-3,1.76),p(u1,f?top(u1)-.56:-3,-1.76),p(u0,f?top(u0)-.56:-3,-1.76)]))
        continue
      }
      const base=top(u1)-r-1.3
      for(const u of [u0,u1]) if(base> -1){
        cub(stone,u,(base-2)/2,0,1.06,base+2,3.54)
        cub(trim,u,base,0,1.18,.31,3.78)
      }
      for(let k=0;k<16;k++){
        const t=i=>Math.PI*(k+i)/16
        const A=u0+r-r*Math.cos(t(0)),B=u0+r-r*Math.cos(t(1))
        const lower=i=>base+(r-.46)*Math.sin(t(i))
        block(stone,[false,true].flatMap(f=>[p(A,f?top(A)-.53:lower(0),1.76),p(B,f?top(B)-.53:lower(1),1.76),p(B,f?top(B)-.53:lower(1),-1.76),p(A,f?top(A)-.53:lower(0),-1.76)]))
        for(const v of [-1.8,1.8])beam(trim,p(A,lower(0)+.11,v),p(B,lower(1)+.11,v),.24,.15)
      }
    }
  }
  box(trim,48,39.97,70.5,4,.19,9)
  surface(48,70.5,4,9,40.065)
  flight(48,40.065,75,48,34,87)
  landing(48,34,89,[[-1,0],[0,1]])
  flight(50,34,89,69,23,89)
  landing(71,23,89,[[1,0],[0,-1]])
  flight(71,23,91,71,21,95)
  landing(71,21,97,[[1,0],[0,1]])
  flight(69,21,97,50,10.5,97)
  landing(48,10.5,97,[[-1,0],[0,-1]])
  flight(48,10.5,99,48,10.5,101)
  landing(48,10.5,103,[[-1,0],[0,1]])
  flight(50,10.5,103,62,1.2,103)
  landing(64,1.2,103,[[1,0],[0,-1]])
  floors.push((x,z)=>{
    if(x<45||x>76||z<66||z>146)return
    for(const a of spans)if(Math.abs(x-a.x)<=a.w+.001&&Math.abs(z-a.z)<=a.d+.001)return a.y(x,z)
  })
  // Three parallel piers. Flooded slipways continue under the carved archways.
  let seed=3781
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const plank=[oak,board,mat(0x825030),mat(0x75452d),mat(0x8b5a40)]
  function pier(x,w,a,b){
    surface(x,(a+b)/2,w,b-a,1.2)
    box(walnut,x,.932,(a+b)/2,w-.12,.218,b-a)
    const n=Math.ceil((b-a)/.262)
    for(let i=0;i<n;i++){
      const z=a+(b-a)*(i+.5)/n
      box(plank[Math.floor(rand()*5)],x,1.118-rand()*.008,z,w+.054*rand(),.16,(b-a)/n-.008)
    }
    for(const t of [-1,1]){
      const X=x+t*(w/2-.16)
      box(walnut,X,.88,(a+b)/2,.27,.38,b-a)
      for(let j=0;j<=Math.round((b-a-1)/3.5);j++){
        const z=a+.5+j*(b-a-1)/Math.round((b-a-1)/3.5)
        const h=1.65+rand()*.25
        pole(walnut,X,-1,z,.18,.15,h+1)
        pole(gilt,X,h-.12,z,.166,.164,.065)
        for(let q=0;q<3;q++)pole(cord,X,1.28+q*.058,z,.167,.171,.049)
        if(!j||z>b-1)lamp(X,h,z,.9)
      }
    }
  }
  pier(64,3.15,105,141)
  for(const x of [56.8,71.2])pier(x,2.35,108,134)
  for(const x of [60.2,67.8]){
    box(stone,x,-.45,109,4.6,3.21,3.9)
    box(trim,x,1.086,109,4.7,.22,3.95)
  }
  surface(64,109,16.4,3.9,1.2)

  // Boat shed, measured to the bargeboards. Local front faces +Z.
  const front=128,back=108
  for(const x of [55.5,72.5]){
    fixed(stone,x,3.35,118,.9,10.7,20)
    for(const [y,w,h] of [[.1,1.22,1.1],[1.3,1.28,.32],[3.45,1.14,.15],[8.45,1.25,.45]])box(trim,x,y,118,w,h,20)
    const sign=x<64?-1:1
    for(let j=0;j<=5;j++){
      const z=108.4+3.84*j
      const u=x+sign*.52
      box(stone,u,3.15,z,1.23,8.8,.89)
      for(const y of [1.45,5.9,7.5])box(trim,u,y,z,1.4,.2,1.03)
      pole(roof,u,7.6,z,.69,.03,1.83,4)
      if(j===5)continue
      // Recessed paired lancets on both sides of the wall.
      for(const side of [-1,1]){
        for(const q of [-.48,.48]){
          const Z=z+1.92+q,X=x+side*.46
          for(const [m,r,H] of [[trim,.5,.016],[dark,.39,.039],[glass,.29,.065]]){
            const f=(offset,y)=>[X+side*H,y,Z+offset]
            const a=f(-r,6.55),b=f(r,6.55),c=f(0,7.46)
            box(m,X+side*H,5.21,Z,.033,2.69,r*2)
            triangle(m,a,b,c,[0,0],[1,0],[.5,1])
            triangle(m,c,b,a,[.5,1],[1,0],[0,0])
          }
          box(dark,X+side*.101,5.54,Z,.054,3.3,.05)
          for(const y of [4.4,5.3,6.2])box(dark,X+side*.105,y,Z,.07,.045,.64)
        }
      }
    }
  }
  // Open portals and vertical supports.
  for(const x of [55.5,61.96,66.04,72.5]){
    const w=Math.abs(64-x)>4?1.29:.8
    fixed(stone,x,2.56,front,w,8.25,1.25)
    for(const y of [1.26,1.65,4.68])box(trim,x,y,front,w+.3,.25,1.53)
    for(const q of [-1,1])pole(trim,x+q*w*.41,1.38,front+.65,.136,.11,3.22)
    box(dark,x,3.9,front+.93,.25,.16,.7)
    lamp(x,3.98,front+1.14,.92)
  }
  for(const x of [58.8,64,69.2]){
    const w=x===64?3.3:5.4
    function arc(i,h,r=0){
      const u=i/16
      return [x+(u-.5)*(w+r),4.65+(h+r)*Math.sqrt(Math.max(0,1-Math.pow((u-.5)*2,2)))*(1-.26*Math.abs((u-.5)*2))]
    }
    for(let i=0;i<16;i++){
      const A=arc(i,x===64?3:2.49),B=arc(i+1,x===64?3:2.49)
      block(stone,[0,1].flatMap(k=>[[A[0],k?8.7:A[1],front+.62],[B[0],k?8.7:B[1],front+.62],[B[0],k?8.7:B[1],front-.62],[A[0],k?8.7:A[1],front-.62]]))
      for(const [m,r,dep,y] of [[trim,.31,.68,.31],[dark,.08,.66,.59]])beam(m,[A[0],A[1]+y,front+dep],[B[0],B[1]+y,front+dep],r,r)
    }
  }
  for(const x of [58.7,69.3]){
    fixed(stone,x,3.35,back,6.75,10.7,.85)
    for(const y of [1.17,4.31,8.48])box(trim,x,y,back,6.85,.28,1.07)
    for(const q of [-.97,.97]){
      box(dark,x+q,5.97,back,.99,2.9,1)
      box(glass,x+q,5.97,back,.78,2.62,1.06)
      for(const y of [5.2,6.1,7])box(trim,x+q,y,back,.9,.052,1.15)
    }
  }
  box(stone,64,7.25,back,4.15,2.9,.87)
  // Hammer beams and high, weathered slate roof.
  for(const sign of [-1,1]){
    const a=64+sign*9.35
    for(const i of [0,1]){
      const aY=8.48+i*.35,bY=17.65+i*.35
      const p=[[a,aY,129.24],[64,bY,129.24],[64,bY,106.8],[a,aY,106.8]]
      if((sign===1)===Boolean(i))p.reverse()
      quad(i?roof:walnut,...p)
    }
    box(walnut,a,8.53,118,.34,.49,22.8)
    for(let j=0;j<=7;j++){
      const z=106.98+j*3.16
      beam(j===0||j===7?trim:dark,[a,8.86,z],[64,18.08,z],.19,.21)
      beam(oak,[a,8.3,z],[64,17.47,z],.35,.41)
      if(j>0&&j<7){
        beam(walnut,[64+sign*7.87,5.7,z],[64+sign*3.2,11.3,z],.3,.36)
        if(sign===1){
          box(oak,64,8.3,z,16,.41,.42)
          box(oak,64,12.5,z,.29,8.6,.29)
          beam(gilt,[64,8.1,z],[64,6.84,z],.033)
          lamp(64,5.82,z,1.14)
          box(dark,64,5.75,z,.69,.09,.69)
        }
      }
    }
  }
  box(gilt,64,18.04,118,.27,.25,23)
  for(const [z,sign] of [[front,1],[back,-1]]){
    const a=[55,8.67,z-.51],b=[73,8.67,z-.51],c=[64,17.8,z-.51]
    const [A,B,C]=[a,b,c].map(([x,y,Z])=>[x,y,Z+1.02])
    triangle(stone,c,b,a,[9,9],[18,0],[0,0])
    triangle(stone,A,B,C,[0,0],[18,0],[9,9])
    box(trim,64,8.58,z,18.35,.37,1.63)
    // A traceried oculus and cut stone voussoirs.
    const ring=(r,i,d)=>[64+r*Math.sin(i*Math.PI/16),11.92+r*Math.cos(i*Math.PI/16),z+sign*d]
    for(let i=0;i<32;i++){
      const a=ring(2.23,i,.54),b=ring(2.23,i+1,.54),c=[64,11.92,z+sign*.54]
      triangle(glass,a,b,c,[0,0],[1,0],[.5,1])
      triangle(glass,c,b,a,[.5,1],[1,0],[0,0])
      for(const [r,m,w] of [[2.28,trim,.32],[2.07,dark,.146],[1.81,gilt,.063],[.63,dark,.11]])beam(m,ring(r,i,.66),ring(r,i+1,.66),w,w)
      if(i%2===0)beam(dark,ring(.63,i,.66),ring(2.12,i,.66),.109,.12)
      if(i%4===0)for(const j of [-1,1])beam(dark,ring(1.15,i,.66),ring(1.81,i+j*2,.66),.08,.08)
    }
    for(const i of [-1,1]){
      beam(trim,[64+8.7*i,8.61,z+.62*sign],[64,17.25,z+.62*sign],.32,.31)
      beam(gilt,[64+8.39*i,8.61,z+.63*sign],[64,16.91,z+.63*sign],.076,.154)
    }
    pole(gilt,64,17.89,z+sign*.79,.098,.045,1.84)
    pole(gilt,64,18.67,z+sign*.79,.249,.1,.47)
  }
  // The open belfry straddles the ridge above the boat lanterns.
  pole(oak,64,14.78,117,2.19,2.13,3.36,8)
  pole(trim,64,17.94,117,2.43,2.23,.43,8)
  pole(glass,64,18.37,117,1.68,1.71,2.5,8)
  for(let i=0;i<8;i++)pole(walnut,64+1.83*Math.sin(i*Math.PI/4),18.36,117+1.83*Math.cos(i*Math.PI/4),.21,.14,2.71,6)
  pole(walnut,64,20.68,117,2.23,2.68,.43,8)
  pole(roof,64,21.11,117,2.72,1.64,1.03,8)
  pole(roof,64,22.14,117,1.64,.11,6.47,8)
  pole(gilt,64,28.48,117,.15,.035,1.74)
  pole(gilt,64,28.84,117,.3,.05,.53)
  for(const x of [57.4,70.6]){
    box(stone,x,10.08,111,1.34,6.92,1.42)
    for(const y of [12.68,13.33])box(trim,x,y,111,1.64,.27,1.74)
    for(const z of [110.66,111.34]){
      pole(stone,x,13.48,z,.315,.29,1.18,8)
      pole(dark,x,14.59,z,.38,.38,.16,8)
    }
  }
  // A pair of lamps marks the last rise at the cliff edge.
  for(const x of [46.13,49.87]){
    fixed(stone,x,40.74,74.68,.69,1.43,.71)
    box(trim,x,41.41,74.68,.82,.22,.82)
    lamp(x,41.52,74.68,1.41)
  }
  // Mooring stores, coils of hemp and racks of spare oars.
  function barrel(x,z,s){
    rect(x,z,.69*s,.69*s)
    pole(oak,x,1.2,z,.352*s,.399*s,.492*s,12)
    pole(oak,x,1.2+.492*s,z,.399*s,.352*s,.492*s,12)
    pole(board,x,1.2+.974*s,z,.33*s,.33*s,.023*s,12)
    for(const t of [.074,.28,.704,.91]){
      const r=(.371+Math.min(t,1-t)*.1)*s
      pole(dark,x,1.2+t*s,z,r,r,.058*s,12)
    }
  }
  for(const x of [57.41,70.59]){
    barrel(x,110.22,.89)
    barrel(x,111.09,.78)
    barrel(x,124,.99)
    for(let i=0;i<4;i++){
      const z=113.58+i*.71,q=x<64?-1:1
      const start=[x+q*.84,1.21,z],end=[x+q*1.57,4.52,z+.23]
      beam(board,start,end,.072)
      beam(oak,[x+q*1.47,4.01,z+.18],end,.155,.071)
    }
  }
  for(const [x,z] of [[62.86,126],[65.08,116.8],[65.12,134.21],[56.99,122.46]]){
    const coil=i=>{
      const r=.12+i*.003
      return [x+r*Math.sin(i*.38),1.234+i*.0003,z+r*Math.cos(i*.38)]
    }
    for(let i=0;i<75;i++)beam(cord,coil(i),coil(i+1),.045)
  }
  // Low, double-ended clinker boats. Each strake follows the keel and flares
  // out to the gunwale; the planks turn up toward both stems.
  flush(root)
  const boats=new T.Group()
  boats.name='Lantern boats'
  root.add(boats)
  function boat(x,z,yaw,paint){
    const c=Math.cos(yaw),s=Math.sin(yaw)
    function world(u,y,v){return [x+u*c+v*s,y,z+v*c-u*s]}
    function hull(i,j,q){
      const t=i/12-1
      const width=Math.max(.026,Math.pow(1-t*t,.69)*.93)
      const flare=[.48,.66,.86,.96,1][j]
      const y=-.28+j*.211+.43*t**4+.12*t
      return world(width*q*flare,y,t*(2.61+j*.108))
    }
    for(const q of [-1,1]){
      for(let i=0;i<24;i++){
        for(let j=0;j<4;j++){
          const a=hull(i,j,q),b=hull(i+1,j,q),d=hull(i,j+1,q),g=hull(i+1,j+1,q)
          if(q>0){quad(paint,b,a,d,g);quad(oak,a,b,g,d)}
          else{quad(paint,a,b,g,d);quad(oak,b,a,d,g)}
          if(j===3)beam(gilt,d,g,.064)
          if(j===2)beam(walnut,d,g,.034)
        }
        if(q===1)quad(walnut,hull(i,0,-1),hull(i+1,0,-1),hull(i+1,0,1),hull(i,0,1))
      }
      for(let i=2;i<24;i+=2)beam(board,hull(i,0,q),hull(i,4,q*.936),.054,.077)
      const p=q>0?24:0
      beam(gilt,hull(p,2,0),hull(p,4,0),.124)
      const [X,Y,Z]=hull(p,4,0)
      pole(gilt,X,Y,Z,.089,.038,.232,8)
    }
    for(const i of [5,10,15,20]){
      beam(board,hull(i,3,-1),hull(i,3,1),.092,.29)
    }
    for(const q of [-1,1]){
      beam(walnut,world(q*.67,.47,-1.92),world(q*.6,.47,1.62),.055)
      beam(board,world(q*.6,.47,1.31),world(q*.62,.47,1.95),.12,.076)
    }
    const [X,Y,Z]=hull(20,3,0)
    lamp(X,Y+.056,Z,.82)
  }
  for(const [x,z,a,m] of [[60.1,119,-.007,walnut],[67.8,123,.015,teal],[60.45,132,.039,teal],[67.5,136,-.16,oak],[73.7,128,.068,walnut],[53.9,138,-.57,oak]]){
    boat(x,z,a,m)
  }
  flush(boats)
  const quay=new T.Vector3(64,9,120)
  updates.push((time,dt,camera)=>{
    const d=camera.position.distanceToSquared(quay)
    boats.visible=d<500*500
    boats.position.y=.04*Math.sin(time*1.47)+.018*Math.sin(time*2.6)
  })
  scene.add(root)
}
