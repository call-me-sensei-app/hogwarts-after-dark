// The bridge lions. Profiles are in metres, with the snout facing local +Z.
// Cast all four from the same sculpt. Oxidation collects in the undercuts.
export function guardians({scene,THREE:T}) {
  const p=[],colors=[],index=[]
  const {PI,sin,cos}=Math
  const V=(...a)=>new T.Vector3(...a)
  const bronze=new T.Color(0xb77b3f),gilt=new T.Color(0xeec577)
  const copper=new T.Color(0x80502d),green=new T.Color(0x446158),black=new T.Color(0x221b16)
  const yellow=new T.Color(0xffce68)
  const temp=new T.Color()
  function cast(v,finish,tone=1) {
    const {x,y,z}=v
    const n=sin(17*x+9*y+z)*sin(11*y+9*z)+.35*sin(57*x+43*z+29*y)
    const oxidation=finish===bronze||finish===copper?Math.max(0,(n-.37)*.64):0
    temp.copy(finish).lerp(green,oxidation).multiplyScalar(tone*(1+n*.09))
    p.push(x*(.943+.057*Math.min(1,Math.max(0,y))),Math.max(y,0),z)
    colors.push(temp.r,temp.g,temp.b)
  }
  // Sweep a series of ovals along each curved sculpting stroke.
  function stroke(m,rows,n=8,flute=0) {
    const pts=rows.map(r=>V(...r.slice(0,3)))
    let u=V(1,0,0),base=p.length/3
    for(let i=0;i<rows.length;i++){
      const r=rows[i]
      const axis=pts[Math.min(i+1,rows.length-1)].clone().sub(pts[Math.max(0,i-1)]).normalize()
      if(Math.abs(axis.dot(u))>.975)u=Math.abs(axis.y)<.8?V(0,1,0):V(0,0,1)
      u.addScaledVector(axis,-u.dot(axis)).normalize()
      const b=axis.clone().cross(u)
      for(let j=0;j<n;j++){
        const a=j*2*PI/n, k=1+flute*cos(a*5+i*.16)
        const v=pts[i].clone().addScaledVector(u,k*r[3]*cos(a)).addScaledVector(b,k*(r[4]??r[3])*sin(a))
        cast(v,m,(r[5]??1)*(1+flute*2*cos(5*a+i*.16)))
        if(i){
          const l=base+n*(i-1)+j,h=base+n*(i-1)+(j+1)%n
          index.push(l,h,l+n,h,h+n,l+n)
        }
      }
    }
  }
  function oval(m,x,y,z,w,h,d,n=10,k=6) {
    const rows=[]
    for(let i=0;i<=k;i++) {
      const a=(i/k-.5)*PI,r=Math.max(.004,cos(a))
      rows.push([x,y+sin(a)*h,z,w*r,d*r,.9+.1*sin(a)])
    }
    stroke(m,rows,n)
  }
  stroke(bronze,[
    [0,.025,-.29,.25,.38],[0,.18,-.32,.48,.57],[0,.56,-.33,.54,.62],
    [0,.93,-.19,.43,.55],[0,1.28,.02,.49,.53],[0,1.53,.09,.57,.53],
    [0,1.79,.14,.52,.51],[0,2.01,.21,.36,.38],[0,2.2,.28,.27,.2]
  ],18,.028)
  for(const s of [-1,1]){
    oval(bronze,s*.417,.525,-.395,.329,.503,.48,12,8)
    stroke(bronze,[
      [s*.52,.05,-.59,.156],[s*.54,.17,-.57,.213],[s*.54,.25,-.35,.151],
      [s*.54,.48,-.21,.189],[s*.5,.63,-.17,.206]
    ],10)
    oval(bronze,s*.524,.113,.022,.175,.115,.262)
    stroke(bronze,[
      [s*.332,.102,.594,.183,.208],[s*.325,.254,.503,.17,.181],
      [s*.318,.38,.452,.115,.137],[s*.324,.498,.403,.119,.133],
      [s*.348,.755,.362,.149,.184],[s*.37,.89,.28,.169,.199],
      [s*.405,1.093,.18,.18,.212],[s*.399,1.37,.14,.239,.266],
      [s*.371,1.535,.14,.214,.204],[s*.35,1.692,.143,.084]
    ],12,.043)
    oval(bronze,s*.329,.126,.647,.214,.136,.281,12)
    for(let j=-1;j<=1;j++){
      const x=s*(.329+j*.124)
      oval(bronze,x,.112,.828-.045*j*j,.087,.114,.163,8,4)
      stroke(gilt,[[x,.125,.917-.047*j*j,.038],[x,.102,.972-.047*j*j,.035],[x,.038,1.004-.047*j*j,.003]],6)
      oval(bronze,s*(.534+j*.105),.084,.228,.069,.076,.126,8,4)
    }
  }
  // The cheekbone overlaps the jaw and lower fringe of the mane.
  oval(copper,0,2.174,.196,.58,.651,.486,20,10)
  oval(bronze,0,2.291,.444,.394,.422,.394,16,10)
  for(const s of [-1,1]){
    stroke(bronze,[
      [s*.229,2.44,.398,.177],[s*.349,2.612,.321,.131,.091],
      [s*.438,2.745,.259,.078,.042],[s*.481,2.795,.206,.002]
    ])
    stroke(gilt,[
      [s*.05,2.359,.805,.036],[s*.125,2.391,.786,.074],
      [s*.26,2.441,.705,.078],[s*.385,2.441,.543,.004]
    ])
    oval(black,s*.163,2.304,.785,.114,.055,.044)
    oval(yellow,s*.151,2.307,.82,.059,.036,.025,8,4)
    oval(black,s*.155,2.307,.843,.011,.028,.006,6,4)
    oval(bronze,s*.245,2.18,.651,.14,.147,.152,10,6)
    oval(bronze,s*.103,2.097,.861,.135,.106,.143,12,6)
    stroke(gilt,[[s*.159,2.063,.918,.033],[s*.163,2.027,.924,.027],[s*.159,1.955,.929,.003]],6)
  }
  stroke(bronze,[[0,2.101,.916,.128,.082],[0,2.19,.872,.107,.117],
    [0,2.339,.76,.066,.094],[0,2.503,.674,.098,.067],[0,2.589,.591,.047]],12)
  stroke(black,[[0,2.091,1.004,.022,.02],[0,2.16,1.007,.108,.045],[0,2.192,.995,.107,.037],[0,2.214,.979,.018]],10)
  oval(black,0,2,.855,.179,.09,.101)
  oval(bronze,0,1.951,.802,.191,.113,.143)
  // Gilded mane. Alternating locks curl back across each other and
  // terminate at a point just above the breastbone.
  for(let s of [-1,1]){
    for(let layer=0;layer<2;layer++)for(let j=0;j<=8;j++){
      const a=.06+j*.349+layer*.146
      const r=layer?.395:.273
      const row=(R,H,y,z,w,d,t,slip=0)=>[
        s*(R*sin(a)+slip),2.272+H*cos(a)+y,z,w,d,t
      ]
      const sag=.121*(1-cos(a))
      const q=layer?.198:0
      stroke(layer===1?copper:j%3===0?gilt:bronze,[
        row(r,r,0,.544-q,.081,.086,.63),
        row(r+.086,r+.112,.027,.592-q,.114,.121,1.12,.041),
        row(r+.172,r+.213,-sag*.14,.556-q,.117,.145,.98,.073),
        row(r+.227,r+.254,-sag*.33,.503-q,.108,.127,1.03,.083),
        row(r+.264,r+.293,-sag*.47,.466-q,.079,.103,.9,.045),
        row(r+.246,r+.307,-sag*.8,.435-q,.042,.061,.83,.026),
        row(r+.215,r+.321,-sag,.408-q,.003,.003,.64,.061),
      ],9,.102)
    }
    for(let j=0;j<4;j++){
      const x=.064+j*.117,h=j*.068
      stroke(bronze,[
        [s*x,1.806+h,.523-j*.02,.11,.093],
        [s*(x+.04),1.676+h,.608-j*.021,.107,.114],
        [s*(x-.035),1.523+h,.603-j*.027,.103,.096],
        [s*(x-.062),1.367+h,.572-j*.026,.067,.063],
        [s*(x-.028),1.227+h,.521-j*.031,.004,.007]
      ],10,.115)
    }
    stroke(gilt,[[s*.243,2.516,.471,.032],[s*.339,2.602,.454,.042],
      [s*.401,2.686,.378,.026],[s*.475,2.772,.248,.003]],6)
    for(let j=0;j<3;j++){
      stroke(copper,[[s*.121,2.211-j*.033,.837,.017],
        [s*.209,2.226-j*.052,.812,.021],
        [s*.294,2.254-j*.067,.786,.019],
        [s*.407,2.327-j*.119,.715,.002]],6)
    }
  }
  // Folded primary and covert feathers overlap along a sweeping spar.
  // Each feather has a separate raised quill catching the low sun.
  for(const s of [-1,1]){
    stroke(copper,[
      [s*.331,1.261,-.092,.128,.182],
      [s*.518,1.497,-.126,.159,.286],
      [s*.656,1.799,-.198,.158,.347],
      [s*.752,2.031,-.244,.144,.322],
      [s*.861,2.219,-.308,.091,.259],
      [s*.929,2.441,-.413,.072,.204],
      [s*1.007,2.656,-.493,.021,.084]
    ],12,.045)
    for(let k=0;k<2;k++)for(let j=0;j<10-k*3;j++){
      const t=j/(9-k*3),h=(1-t)**.61
      const A=V(s*(.409+.053*h+.119*k),1.244+.12*h,-.18-.224*t+.102*k)
      const B=V(s*(.65+.303*h+.078*k),1.428+.779*h-.266*k,-.753+.508*h+.208*k)
      const C=V(s*(.498+.856*h-.135*k+.11*sin(t*PI)),1.311+2.037*h-.744*k,-1.226+.376*h+.459*k)
      const feather=[],quill=[]
      for(let i=0;i<7;i++){
        const f=i/6
        const xyz=A.clone().multiplyScalar((1-f)**2).addScaledVector(B,2*f*(1-f)).addScaledVector(C,f*f)
        const w=[.055,.109,.139,.135,.116,.079,.002][i]*(k?.85:1)
        const tone=[.62,.81,.93,1,1.18,1.09,.88][i]
        xyz.x+=s*(j%2)*.022
        feather.push([xyz.x,xyz.y,xyz.z,w*.55,w,tone])
        if(i>0)quill.push([xyz.x+s*w*.47,xyz.y,xyz.z+w*.093,w*.139,w*.139,tone])
      }
      stroke((j+k)%2===0?bronze:copper,feather,8)
      if(!k)stroke(gilt,quill,5)
    }
    stroke(gilt,[
      [s*.527,1.458,.083,.018],
      [s*.711,1.724,.069,.043],
      [s*.851,2.066,-.031,.048],
      [s*.963,2.363,-.156,.036],
      [s*1.019,2.667,-.399,.007]
    ],8)
  }
  stroke(bronze,[
    [0,.642,-.627,.083],[0,.49,-.908,.072],
    [.161,.307,-.955,.059],[.44,.141,-.837,.054],
    [.642,.101,-.69,.059],[.702,.132,-.491,.067],
    [.709,.331,-.347,.069],[.704,.48,-.292,.061],
    [.696,.571,-.146,.049],[.656,.609,-.012,.051]
  ],8)
  stroke(gilt,[[.656,.609,-.012,.052],[.65,.578,.041,.072],
    [.634,.504,.093,.087],[.61,.398,.108,.046],[.64,.337,.132,.004]],10,.11)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.36,roughness:.35})
  const figures=new T.InstancedMesh(geometry,metal,4)
  figures.castShadow=figures.receiveShadow=true
  figures.name='Guardians of the viaduct'
  let i=0
  for(const x of [17.45,26.55])for(const z of [76,187]){
    const yaw=Math.atan2(22-x,133-z)
    figures.setMatrixAt(i++,new T.Matrix4().makeRotationY(yaw).setPosition(x,42.08,z))
  }
  scene.add(figures)
}
