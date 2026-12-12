// Cut the tower hangings in one batch. The cloth coordinates follow the
// cutting pattern, so the embroidery gathers with the cloth at the ties.
export function curtains(ctx,kit){
  const {THREE:T,scene}=ctx
  const {painted,solid,V,bar,ball,gilt,brassWire,ebony}=kit
  const {sin,cos,PI,max}=Math,turn=2*PI
  let seed=18459
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const weave=painted(512,1024,(g,w,h)=>{
    g.fillStyle='#d1c4bb';g.fillRect(0,0,w,h)
    // Faded pointed leaves, stitched through the ground in offset rows.
    for(let j=-1;j<=8;j++)for(let i=-1;i<=4;i++){
      g.save()
      g.translate(128*i+(j%2?64:0),128*j)
      g.strokeStyle='#63584847';g.fillStyle='#fff0cb32';g.lineWidth=2.2
      for(let k=0;k<4;k++){
        g.rotate(PI*.5)
        g.beginPath();g.moveTo(0,6)
        g.bezierCurveTo(-22,23,4,30,0,53)
        g.bezierCurveTo(15,23,33,21,0,6)
        g.fill();g.stroke()
        g.beginPath();g.moveTo(0,10);g.quadraticCurveTo(6,24,0,43);g.stroke()
        g.beginPath();g.arc(27,26,3,0,turn);g.fill();g.stroke()
      }
      g.restore()
    }
    for(const x of [0,512]){
      g.fillStyle='#776244';g.fillRect(x-22,0,44,h)
      for(const d of [6,16,24]){
        g.fillStyle='#fbd591';g.fillRect(x+(x?-d:d)-1,0,2,h)
      }
      g.strokeStyle='#f6d08c';g.lineWidth=1.7
      for(let j=0;j<h;j+=20){
        const X=x+(x?-11:11)
        g.beginPath();g.moveTo(X,j);g.lineTo(X+4,j+10)
        g.lineTo(X,j+20);g.lineTo(X-4,j+10);g.closePath();g.stroke()
      }
    }
    for(let k=0;k<210;k++){
      const x=rand()*w,y=rand()*h,r=6+rand()**2*71
      const patch=g.createRadialGradient(x,y,0,x,y,r)
      patch.addColorStop(0,k%2?'#61453145':'#f7eed841')
      patch.addColorStop(1,'#c6b49500')
      g.fillStyle=patch;g.fillRect(x-r,y-r,r*2,r*2)
    }
    for(let i=0;i<h;i+=2){
      g.fillStyle='#463d331b';g.fillRect(0,i,w,1)
      g.fillRect(i,0,1,h)
    }
    for(let i=0;i<57000;i++){
      g.fillStyle=i%2?'#402d2751':'#fff7df69'
      g.fillRect(rand()*w,rand()*h,rand()*3+1,.7+rand())
    }
  })
  weave.wrapS=weave.wrapT=T.RepeatWrapping
  const velvet=solid(0xffffff,{map:weave,bumpMap:weave,bumpScale:.0047,side:T.DoubleSide,
    vertexColors:true,roughness:.97})
  const p=[],uv=[],index=[],colors=[]
  const cloth=(nx,ny,tint,shape)=>{
    const start=p.length/3,color=new T.Color(tint)
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const u=i/nx,v=j/ny
      const [point,gain,s=u,t=v]=shape(u,v)
      p.push(...point)
      colors.push(color.r*gain,color.g*gain,color.b*gain)
      uv.push(s,t)
      if(i< nx&&j<ny){
        const n=start+j*(nx+1)+i
        index.push(n,n+1,n+nx+1,n+1,n+nx+2,n+nx+1)
      }
    }
  }
  // A turned tassel in six sections, each skirt fluted like a small bundle
  // of silk fibres. Its cap sits directly under the braided cord.
  function tassel(F,x,y,z){
    const point=F(x,y,z)
    const sections=[[.017,0],[.049,-.048],[.034,-.108],[.042,-.134],[.084,-.244],[.089,-.302]]
    cloth(22,5,0xffd486,(u,v)=>{
      const [r,h]=sections[Math.round(v*5)],a=turn*u
      const ridge=cos(11*a)
      const R=r*(1+ridge*.105)
      return [F(x+sin(a)*R,y+h+ridge*v*.005,z+cos(a)*R),.76+.23*ridge,u,.25*v]
    })
    ball(gilt,point[0],y-.117,point[2],.055,.027,.055)
  }
  const sides=[-1,1]
  function bay(F,head,sill,back,shade){
    const rod=(x,d)=>V(...F(x,head,d))
    bar(ebony,rod(-1.76,.45),rod(1.76,.45),.038)
    for(const side of sides){
      ball(gilt,...F(1.76*side,head,.45),.066)
      bar(brassWire,rod(side*1.65,.45),rod(side*1.65,0),.026)
      const tie=.58+.085*rand(),phase=turn*rand()
      const drop=head-sill
      const pinch=1.39+.041*rand()
      const opening=.42+.13*rand()
      cloth(33,30,shade,(u,v)=>{
        const hi=max(0,1-v/tie),lo=max(0,(v-tie)/(1-tie))
        const spread=.27+.91*hi**1.64+opening*lo**.69
        const centre=pinch-.423*hi**1.85-.088*lo+.05*sin(5*v+phase)*(hi+lo)
        const wave=turn*(u*4.42+.086*sin(6*v+phase+8*u)+.068*sin(12*u+phase)+.11*v)
        const fullness=.047+.068*(hi**.66+lo**.55)
        const fold=sin(wave)+.19*sin(2*wave+2.9*v)
        const x=centre+(u-.5)*spread+.018*cos(wave)
        const y=head-drop*v-.076*hi*sin(u*PI)+v**8*(.04+.032*sin(9*u+phase))-.18*(1-u)*sin(PI*hi)
        const d=.395+fullness*fold+.106*sin(PI*hi)+.075*lo+.03*lo**6*sin(23*v+8*u)
        const pile=(.75+.28*fold)*(.58+.37*(hi**.48+lo**.48))*(1-.32*v**7)
        return [F(side*x,y,d),pile*(1+.47*(1-u)**4),u,drop*v*.42]
      })
      // Gathered folds narrow to a bundle over a pair of crossed silk cords.
      const y=head-drop*tie
      for(const h of [-1,1]){
        cloth(24,1,0xf4ce89,(u,v)=>{
          const a=turn*u
          return [F(side*(pinch+.173*sin(a)),y+h*.047*cos(a)+.033*(v-.5),.395+.093*cos(a)),.7+.2*cos(a),v,.31*u]
        })
      }
      const tail=.242+rand()*.155
      const knot=F(side*pinch,y,.495)
      const x=side*(pinch-.055)
      ball(brassWire,...knot,.052)
      bar(brassWire,V(...knot),V(...F(x,y-tail,.558)),.013)
      tassel(F,x,y-tail,.558)
    }
    // Broad layered festoon. Its folds sag progressively toward the fringe.
    const sag=(back?.76:.61)+.14*rand()
    function festoon(u,v){
      const bowl=sin(PI*u)**.81
      const x=(u-.5)*(3.45-.31*v)
      const wave=turn*(v*3.8+.18*bowl+.047*sin(7*u+v))
      const roll=1-(1-v)**12
      const y=head+.028-.197*v-bowl*(.071*roll+v*sag)
      const d=.45+roll*(.162+(.03+.061*bowl)*sin(wave)+.037*bowl)
      const gleam=.78+.27*sin(wave)
      return {x,y,d,gleam}
    }
    cloth(44,22,back?0x977060:0x866450,(u,v)=>{
      const {x,y,d,gleam}=festoon(u,v)
      return [F(x,y,d),gleam,v,u*1.42]
    })
    for(const q of [-1,0,1]){
      const {x,y,d}=festoon(.5+13*q/44,1)
      bar(brassWire,V(...F(x,y,d)),V(...F(x,y-.106,d)),.012)
      tassel(F,x,y-.097,d)
    }
  }
  for(const s of sides){
    bar(ebony,V(s*.23,8.48,-10),V(s*.23,8.48,10),.092)
    bar(ebony,V(s*5.1,6.24,-10),V(s*5.1,6.24,10),.094)
    for(let i=-2;i<=2;i++){
      const z=i*4
      const floor=[1.86,1.16,.54,0,0][i+2]
      bay((x,y,d)=>[s*(6.96-d),y,z+x],5.11,floor,false,i%2?0xad8968:0xa38470)
      // Suspended canopy. The apex and perimeter are fixed to longitudinal
      // timbers. Gravity pulls the middle of each panel down between them.
      const dip=1.13+.18*rand(),phase=rand()*turn
      cloth(32,24,i%2?0x70504d:0x775049,(u,v)=>{
        const sag=sin(PI*v),side=sin(PI*u)
        const a=turn*5.19*u+.63*sin(phase+v*4+u*7)
        const x=s*(.23+4.87*v)
        const y=8.48-2.24*v-dip*sag-.18*side*sag+(.08+.06*sag)*sin(a)
        return [[x,y,z+(u-.5)*(3.21-.23*sag)+.04*cos(a)],.62+.23*sin(a),u,v*1.1]
      })
    }
  }
  for(const x0 of [-4.1,0,4.1]){
    bay((x,y,d)=>[x+x0,y,-9.98+d],6.52,1.86,true,x0?0xbd956d:0x9f7960)
  }
  const geo=new T.BufferGeometry()
  for(const [key,array,n] of [['position',p,3],['color',colors,3],['uv',uv,2]]){
    geo.setAttribute(key,new T.Float32BufferAttribute(array,n))
  }
  geo.setIndex(index)
  geo.computeVertexNormals()
  const fabric=new T.Mesh(geo,velvet)
  fabric.name='Divination · gathered silk and velvet'
  fabric.receiveShadow=true
  scene.add(fabric)
}
