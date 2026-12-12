// The Vigil • the assembly in the Great Hall.
// In the hall's local coordinates, the dais is north (-Z). A single wardrobe
// pattern is tailored into individual cuts, each shared by a handful of extras.
export function build(ctx) {
  const {THREE:T,scene,updates}=ctx
  const cast=new T.Group()
  cast.name='Assembly in the nave'
  cast.position.set(22,40,17)
  cast.visible=false
  scene.add(cast)
  const seconds={value:0}
  updates.push((t,dt,camera)=>{
    const p=camera.position
    cast.visible=!!ctx.hallAssembly?.value && !ctx.room && Math.abs(p.x-22)<26 &&
      p.z> -12 && p.z<105 && p.y>39 && p.y<75
    if(!cast.visible)return
    if(!cast.children.length)assemble(T,cast,seconds)
    seconds.value=ctx.vigilTime??ctx.rideTime??t
  })
}

// Desks and seating have slightly different positions in each room. Read
// the physical seats and desk edges after the lesson has built its furniture.
export function pupils(ctx){
  if(ctx.id<33||ctx.id>36)return
  const {THREE:T,scene,updates,id,obstacles}=ctx
  const cast=new T.Group(),seconds={value:0}
  cast.name='Pupils at study'
  cast.visible=false
  scene.add(cast)
  const poses=[]
  const add=(x,y,z,turn,seat,reach,hand,activity)=>{
    poses.push({x,y,z,turn,seat,reach,hand,activity})
  }
  if(id===35){
    const chairs=obstacles.filter(o=>o.r===.318)
    const tables=obstacles.filter(o=>o.r>.65&&o.r<.725)
    chairs.forEach(({x,z},i)=>{
      const t=tables[Math.floor(i/2)]
      if(!t||i===0||i===11||i===19)return
      const dx=t.x-x,dz=t.z-z,range=Math.hypot(dx,dz)
      // At compact tables leave the chair nearest the trailing cloth free.
      if(range<1.036)return
      const yaw=Math.atan2(dx,dz)*.71
      const y=ctx.walkHeight(x,z)+.017
      const reach=Math.min(.668,range-.53)
      add(x,y,z,Math.PI+yaw,.437,reach,dx>0?-1:1,range<1.32?'tea':'listen')
    })
  }else if(id===36){
    for(const {x,z,w,d} of obstacles.filter(o=>Math.abs(o.w-1.99)<.002)){
      // Stand in the spaces between planting labels, facing the cuttings.
      const side=Math.sign(x)
      add(x-.973*side,.003,z+d+.304,.09*side,0,.677,side,'tend')
      if(z<2)add(x+.524*side,.003,z+d+.396,-.156*side,0,.632,-side,'tend')
    }
  }else{
    let desk
    for(const o of obstacles){
      if(o.w>1.55&&o.w<1.61&&o.d<.7)desk=o
      if(!desk||o.r!==.34)continue
      const dist=o.z-desk.z-desk.d
      const hand=id===34?Math.sign(desk.x-o.x):Math.sign(o.x-desk.x)
      const turn=.104*Math.sin(o.z*9.89+o.x)
      const activity=dist>.772?'listen':id===34?'write':'mix'
      add(o.x,.003,o.z,turn,.529,Math.min(.788,dist+.121),hand||1,activity)
    }
  }
  if(!poses.length)return
  updates.push(t=>{
    cast.visible=ctx.classInSession===true
    if(!cast.visible)return
    if(!cast.children.length){
      assemble(T,cast,seconds,{id,poses})
      ctx.dressClass?.(cast,poses)
    }
    seconds.value=t
  })
}

export function ensemble(T,cast,seconds,poses){
  assemble(T,cast,seconds,{id:0,poses})
}

function assemble(T,cast,seconds,lesson=null){
  const {sin,cos,PI,abs,pow}=Math
  const tau=PI*2
  let seed=17197+(lesson?.poses[0]?.seed??0)*87583
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const jitter=amount=>(rnd()+rnd()-1.)*amount
  const pick=list=>list[Math.floor(rnd()*list.length)]
  const clothes=new T.ShaderMaterial({
    side:T.DoubleSide, uniforms:{seconds,origin:{value:cast.position},lessonID:{value:lesson?.id??0}},
    vertexShader:`
      uniform float seconds;
      attribute vec3 dye,traits;
      attribute vec3 face;
      attribute vec4 identity;
      attribute vec3 hair;
      varying vec3 worldN,hallP,localP,surface;
      varying vec4 portrait;
      varying vec2 fibre;
      void main(){
        vec3 p=position,n=normal;
        float t=seconds,id=identity.x;
        // Keep the eye sockets and lids attached while varying face length
        // and width, even between figures in the same draw.
        p.x*=1.+traits.y*.052*sin(3.85*id);
        p.y+=traits.y*(p.y-1.488)*.046*cos(2.4*id);
        // Weight shifts at the ankles, breathing at the shoulders and small
        // independent looks toward the platform. The shoes remain planted.
        float upper=smoothstep(.25,1.52,p.y);
        float turn=traits.y*(.048*sin(t*.74+id)+.163*smoothstep(.56,1.,sin(t*.91+id*4.61)));
        mat2 yaw=mat2(cos(turn),-sin(turn),sin(turn),cos(turn));
        p.xz=yaw*(p.xz-vec2(0.,-.037))+vec2(0.,-.037);
        n.xz=yaw*n.xz;
        p.x+=upper*(.009*sin(t*.81+id)+.017*cos(t*.54+id*6.));
        p.z+=upper*.013*sin(t*.67+id*3.);
        p.y+=upper*.004*sin(t*1.83+id*5.);
        if(traits.z<0.){
          float stroke=t*4.2+id;
          p.x-=traits.z*.018*sin(stroke);
          p.z-=traits.z*.011*cos(stroke*1.83);
        }else p.z+=traits.z*.009*sin(2.44*t+id+position.x*10.+p.y*4.);
        vec4 pos=instanceMatrix*vec4(p,1.);
        hallP=pos.xyz;
        localP=position;
        portrait=vec4(face,identity.x);
        worldN=normalize(mat3(instanceMatrix)*n);
        surface=dye;
        if(traits.x<.5)surface*=identity.y;
        else if(traits.x<1.5)surface*=hair;
        else if(traits.x<2.5)surface*=identity.z;
        fibre=vec2(1.-smoothstep(.01,.21,abs(traits.x-1.)),identity.w);
        gl_Position=projectionMatrix*modelViewMatrix*pos;
      }
    `,
    fragmentShader:`
      uniform float seconds;
      uniform vec3 origin;
      uniform float lessonID;
      varying vec3 worldN,hallP,localP,surface;
      varying vec4 portrait;
      varying vec2 fibre;
      float noiseAt(vec3 p){
        p=fract(p*.1031);p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      // Face coordinates in millimetres, before the neck, tilt and gaze.
      // Ash reflected in the whites keeps the eyes inside their sockets.
      float oval(vec2 uv,vec2 size){
        vec2 q=uv/size;
        return exp(-dot(q,q));
      }
      vec3 complexion(vec3 base,vec2 uv,float id,float width){
        float variation=cos(id*7.31);
        float signX=sign(uv.x);
        vec2 p=vec2(abs(uv.x),uv.y);
        float browDepth=sin(id*4.53);
        p.y+=.8*signX*variation;
        vec3 blush=vec3(1.073,.809,.818);
        float cheek=oval(p-vec2(44.,-22.),vec2(23.,17.));
        float nose=oval(p-vec2(0.,-28.),vec2(15.,12.));
        vec3 skin=base*mix(vec3(1.),blush,.94*cheek+.77*nose);
        // Small variation in the philtrum, lip line and corners.
        float halfLip=22.+2.*browDepth;
        float x=p.x/halfLip;
        float corner=min(1.,x*x);
        float lip=p.y+55.+variation+corner*(1.+variation*2.)+.92*cos(x*6.31);
        float lipWidth=1.-smoothstep(.63,1.12,x);
        float pigment=exp(-lip*lip*.037)*lipWidth;
        skin*=mix(vec3(1.),vec3(.806,.427,.449),pigment);
        skin*=1.-.58*lipWidth*(1.-smoothstep(.2,1.21+width,abs(lip)));
        skin+=base*.126*oval(vec2(p.x,lip+3.),vec2(10.,1.71));
        skin*=1.-.24*oval(vec2(p.x,lip+9.8),vec2(14.,3.));
        skin*=1.-.18*oval(p-vec2(3.,-44.),vec2(2.8,6.5));
        skin*=1.-.77*oval(p-vec2(7.8,-34.5),vec2(3.5,1.79));
        // Upper lid shades a narrow almond. Blink timing and eye spacing
        // are independent even on two figures wearing the same robe.
        vec2 e=p-vec2(32.+1.72*variation,0.);
        e.y-=e.x*(.066+.054*variation);
        float u=e.x/(13.57+variation);
        float arch=max(0.,1.-u*u);
        float blink=1.-smoothstep(.031,.123,abs(mod(seconds+id*3.02,4.1+1.12*variation)-1.17));
        float upper=(4.55+.55*variation-7.4*blink)*arch;
        float lower=-2.97*arch;
        float mask=1.-smoothstep(.89,1.05,abs(u));
        float lidShadow=oval(e-vec2(0.,4.),vec2(19.,10.));
        skin*=1.-.355*lidShadow-.161*oval(e+vec2(0.,6.),vec2(15.,4.));
        float brow=e.y-14.7-browDepth*2.25+e.x*e.x*.008+abs(e.x-5.)*.12;
        float density=exp(-brow*brow*.159)*smoothstep(-23.,-15.,e.x)*(1.-smoothstep(8.,24.,e.x));
        skin*=1.-(.58+.16*variation)*density;
        float opening=smoothstep(lower-width,lower+width,e.y)*(1.-smoothstep(upper-width,upper+width,e.y))*mask*(1.-blink);
        vec2 pupil=e-vec2(.81*signX*sin(id+seconds*.66),.35+variation*.59);
        float iris=length(pupil);
        vec3 eye=mix(vec3(.34,.283,.232),vec3(.048,.042,.037),1.-smoothstep(4.8-width,5.93+width,iris));
        eye*=.28+.72*smoothstep(1.68,3.11,iris);
        eye*=.64+.36*smoothstep(.84,3.84,upper-e.y);
        eye+=vec3(.191,.204,.214)*oval(pupil-vec2(1.8*signX,1.3),vec2(.92));
        skin=mix(skin,eye,opening);
        skin*=1.-.71*mask*(1.-smoothstep(.24,1.38+width,abs(e.y-upper)));
        skin*=1.-.14*mask*(1.-smoothstep(.29,1.6+width,abs(e.y-upper-3.3)));
        return skin;
      }
      void main(){
        vec3 n=normalize(worldN)*(gl_FrontFacing?1.:-1.);
        vec3 V=normalize(cameraPosition-origin-hallP);
        vec3 key=normalize(vec3(-.51,.87,-.65));
        float edge=pow(1.-clamp(dot(n,V),0.,1.),3.);
        float facing=max(0.,dot(n,key));
        float lift=smoothstep(.08,1.56,localP.y);
        float high=.51+.49*smoothstep(.9,1.6,localP.y);
        float cut=hallP.z-.48*hallP.x;
        float outside=.45+.42*smoothstep(.19,.98,cos(cut*1.012))+.18*max(0.,-hallP.x/9.);
        vec3 skylight=vec3(.69,.80,.95)*outside*high;
        float row=clamp(floor(hallP.z/6.15+.5),-3.,3.);
        vec3 bulb=vec3(8.75*sign(hallP.x),3.99,row*6.15)-hallP;
        vec3 L=normalize(bulb);
        float flame=.91+.065*sin(seconds*6.1+row)+.051*cos(seconds*8.63+row*3.);
        vec3 torch=vec3(1.,.53,.215)*flame*6.1/(2.+dot(bulb,bulb));
        // Cloth nap, darker roots and narrow, broken highlights on locks.
        float weave=noiseAt(floor(localP*718.));
        float direction=localP.x*925.+localP.z*801.+3.5*sin(localP.y*29.+fibre.y);
        float strand=.73*sin(direction)+.27*sin(direction*2.63+1.93*sin(localP.y*77.+fibre.y));
        float grain=mix(.9+.19*weave,.94+.19*strand+.25*weave,fibre.x);
        float hairLight=pow(max(0.,dot(n,normalize(key+V))),9.)*fibre.x;
        vec3 diffuse=skylight*(.27+.81*facing)+torch*max(0.,dot(L,n));
        if(lessonID>0.){
          vec3 side=normalize(vec3(-1.,.44,.12));
          vec3 fill=lessonID==33.?vec3(.28,.62,.64):vec3(.56,.69,.84);
          vec3 warmth=lessonID==36.?vec3(.41,.55,.37):vec3(1.,.59,.29);
          diffuse+=fill*(.14+.32*max(dot(n,side),0.))
                  +warmth*.31*max(dot(n,normalize(vec3(.44,.3,.76))),0.);
        }
        vec3 rim=(skylight*(.019+.109*facing)+torch*.11)*edge*lift;
        vec3 pigment=surface;
        float width=clamp(length(fwidth(portrait.xy))*.42,.39,2.81);
        if(portrait.z>.0) {
          float capture=1.-smoothstep(4.,12.,distance(cameraPosition,origin+hallP));
          capture*=smoothstep(62.,88.,portrait.z);
          if(capture>.001){
            pigment=mix(pigment,complexion(surface,portrait.xy,portrait.w,width),capture);
            grain=mix(grain,.974+.052*weave,capture);
          }
        }
        vec3 c=pigment*diffuse*grain+rim+skylight*hairLight*(.023+.022*strand);
        c*=mix(.34,1.,lift);
        c+=vec3(.008,.011,.014)*smoothstep(2.,27.,distance(cameraPosition,origin+hallP));
        gl_FragColor=vec4(c,1.);
      }
    `
  })
  // Rings are sections of the dressed form. Ripple the hem independently
  // from the heavy shoulder pleats and cut a triangular point in the hood.
  const rgb=hex=>new T.Color(hex).toArray()
  const wool=rgb(0x23242b),lining=rgb(0x16181e),cloak=rgb(0x2c2e38)
  const linen=rgb(0xe8dfc7),shoe=rgb(0x221d1e),skin=rgb(0xc59377)
  function tailor(index){
    const staff=index>=24
    const pose=lesson?.id?lesson.poses[index]:null,seat=pose?.seat||0
    const studying=pose&&pose.activity!=='listen'
    const bend=studying?(seat?.226:.164):.063
    const lower=seat?.867-seat:0
    let limb='base'
    const pos=[],dye=[],traits=[],face=[],indices=[]
    const part=(count,profile,color,kind=0,adjust=null,head=false)=>{
      const start=pos.length/3
      profile.forEach(([y,rx,rz,x=0,z=0],j)=>{
        for(let i=0;i<count;i++){
          const a=tau*i/count
          const q=[x+rx*sin(a),y,z+rz*cos(a),1.]
          if(adjust)adjust(q,a,j)
          if(head&&kind===2)face.push(1000*q[0],1000*(q[1]-1.59),-1000*(q[2]+.033))
          else face.push(0,0,0)
          if(head){
            const X=q[0],Z=q[2]+.033
            q[0]=X*cos(gaze)+Z*sin(gaze)
            q[2]=Z*cos(gaze)-X*sin(gaze)-.033
            q[1]+=X*tilt+Z*bow
          }
          if(pose){
            if(limb==='base'&&seat)q[2]-=.374
            if(limb==='body'||limb==='robe'&&j>=4){
              q[2]-=Math.max(0,q[1]-.906)*bend
              q[1]-=lower
            }
          }
          pos.push(q[0],q[1],q[2])
          dye.push(color[0]*q[3],color[1]*q[3],color[2]*q[3])
          traits.push(kind,+head,kind===0?Math.max(0,1.-y*1.3):0)
          if(j){
            const a=start+(j-1)*count+i,b=start+(j-1)*count+(i+1)%count
            indices.push(a,b,a+count,b,b+count,a+count)
          }
        }
      })
    }
    const gaze=staff?jitter(.1):jitter(studying?.19:.47),tilt=jitter(.105),bow=studying?.286+jitter(.089):.054+jitter(.188)
    const d=jitter(.014),hip=jitter(.031),lean=jitter(.032),angle=tau*rnd()
    const bottom=staff?.028:.099+.14*rnd(),folds=6+Math.floor(rnd()*3)
    // Loft along the actual shoulder, elbow and wrist instead of warping a
    // hanging sleeve. A student's working hand and quill share one stroke.
    function studyArm(s){
      const {activity,hand,reach}=pose,work=s===hand&&studying
      const H=1.35-lower
      const shoulder=[s*.185,H,-.03-bend*.46]
      const lap=[s*.098,seat+.207,-.285]
      const height=activity==='tea'?.920:activity==='write'?1.064:activity==='mix'?1.179:1.162
      const wrist=work?[s*.124,height,-reach+.074]:(seat?lap:[s*.216,.996,-.251])
      const elbow=work?[s*.274,height-.025,-.337]:[s*.251,H-.292,-.052]
      const motion=work?(activity==='write'?1.:.61):0
      const V=([x,y,z])=>new T.Vector3(x,y,z)
      const between=(a,b,t)=>V(a).lerp(V(b),t).toArray()
      function sweep(knots,widths,material,kind,weights,count=12){
        const start=pos.length/3
        for(let j=0;j<knots.length;j++){
          const P=V(knots[j])
          const tangent=V(knots[Math.min(j+1,knots.length-1)]).sub(V(knots[Math.max(0,j-1)])).normalize()
          const side=new T.Vector3(1,0,0).cross(tangent).normalize()
          const cross=tangent.clone().cross(side)
          for(let i=0;i<count;i++){
            const a=i*tau/count,r=widths[j]*(kind===0?1.+.093*cos(5*a+j*.4):1.)
            const q=P.clone().addScaledVector(side,r*cos(a)).addScaledVector(cross,r*sin(a))
            pos.push(q.x,q.y,q.z)
            const tone=kind===0?.93+.14*sin(4*a+j):.975
            dye.push(...material.map(c=>c*tone))
            traits.push(kind,0,-motion*(weights?.[j]??1))
            face.push(0,0,0)
            if(j){
              const a=start+(j-1)*count+i,b=start+(j-1)*count+(i+1)%count
              indices.push(a,b,a+count,b,b+count,a+count)
            }
          }
        }
      }
      sweep([between(shoulder,elbow,-.113),shoulder,between(shoulder,elbow,.48),
        between(shoulder,elbow,.82),elbow,between(elbow,wrist,.26),between(elbow,wrist,.91),wrist],
        [.036,.084,.077,.066,.079,.076,.064,.064],wool,0,[0,0,0,.03,.13,.4,.94,1])
      const handAt=(dx,dy,dz)=>[wrist[0]+dx*s,wrist[1]+dy,wrist[2]+dz]
      sweep([between(elbow,wrist,.958),wrist,handAt(-.008,-.009,-.052),handAt(-.021,-.016,-.093)],
        [.061,.049,.039,.009],skin,2)
      for(let i=-1;i<=2;i++){
        const dx=(i-.5)*.014
        sweep([handAt(dx,-.009,-.052),handAt(dx-.016,-.012,-.096),handAt(dx-.025,-.032,-.116)],
          [.011,.01,.006],skin,2,null,6)
      }
      sweep([handAt(-.017,-.006,-.017),handAt(-.042,-.011,-.06),handAt(-.046,-.026,-.092)],[.015,.012,.006],skin,2,null,6)
      if(work&&(activity==='write'||activity==='mix')){
        const write=activity==='write'
        const end=handAt(-.041,write?-.078:-.101,-.115)
        sweep([end,handAt(-.027,0,-.083),handAt(.036,.146,-.021)],[.002,.005,.006],rgb(0xa87b43),3,null,6)
        if(write)sweep([handAt(.011,.094,-.045),handAt(.061,.203,-.009),handAt(.123,.265,.062)],
          [.005,.022,.001],linen,3,null,7)
      }
    }
    for(const s of [-1,1]){
      const x=s*(.086+rnd()*.058),z=jitter(.084)
      part(9,[[.004,.058,.119,x,z-.046],[.054,.061,.126,x,z-.051],[.089,.052,.097,x,z-.033],[.106,.042,.056,x,z]],shoe)
      part(8,[[.062,.043,.062,x,z],[.236,.054,.064,x,z],[.516,.067,.081,x*.79,z*.4]],lining)
    }
    limb='robe'
    part(28,[
      [bottom,.255,.209,hip,.032],[bottom+.036,.251,.201,hip,.032],
      [.483,.222,.181,hip*.8,.032],[.738,.191,.159,hip*.69,.019],
      [.951,.164+d,.135,hip*.51,.004],[1.067,.157+d,.129,hip*.4],
      [1.21,.174+d,.136,hip*.2,-.006],[1.328,.198+d,.14,0,-.011],
      [1.391,.226+d,.119,0,-.018],[1.435,.198+d,.101,0,-.025],
      [1.467,.093,.082,0,-.028],[1.475,.031,.03,0,-.024]
    ],staff?lining:wool,0,(q,a,j)=>{
      const f=sin(a*folds+angle+.97*q[1])+.53*cos(a*11.-q[1]*2.1+angle)
      const r=(.032-.016*q[1])*f
      q[0]+=sin(a)*r;q[2]+=cos(a)*r+lean*(1.-q[1])
      if(j<2)q[1]+=sin(a*3+angle)*.019+sin(a*7)*.006
      if(seat&&j<4){
        q[2]-=[.425,.421,.397,.194][j]
        q[2]+=cos(a)*[-.102,-.092,-.063,.149][j]
        q[1]=[.149,.193,seat+.069,seat+.141][j]+.009*sin(3*a+angle)
      }
      q[3]=.79+.29*f
    })
    limb='body'
    for(const s of [-1,1]){
      const b=s*(.247+d),elbow=.067*rnd(),front=.024+.109*rnd()
      if(pose){
        studyArm(s)
        continue
      }
      part(12,[
        [.817,.058,.104,b,-front],[.832,.065,.099,b,-front],[.985,.057,.078,b,-front*.65],
        [1.076,.069,.084,b+elbow*s*.4,.008],[1.131,.078,.081,b+elbow*s*.36,.006],
        [1.20,.069,.087,b-.013*s,.003],[1.321,.083,.094,b-.029*s,-.008],
        [1.391,.072,.082,b-.049*s,-.012],[1.434,.021,.041,b-.069*s,-.017]
      ],wool,0,(q,a,j)=>{q[2]+=.009*sin(5*a+j*.37);q[1]+=.012*sin(3*a+j);q[3]=.86+.21*cos(5*a-j*.68)})
      // Loose, slightly flexed fingers emerge from the dark sleeve lining.
      // Palm normal points inward. The thumb lies on the forward edge.
      part(11,[[.832,.061,.091,b,-front],[.853,.026,.039,b,-front]],lining,3)
      part(8,[[.756,.015,.033,b,-front],[.781,.022,.044,b,-front],
        [.804,.025,.039,b,-front],[.853,.026,.029,b,-front+.008]],skin,2)
      for(let finger=0;finger<4;finger++){
        const knuckle=-front-.026+.018*finger,len=[.064,.076,.071,.052][finger]
        const flex=.017+.005*cos(index*1.884+finger+s)
        part(6,[
          [.758-len,.002,.003,b-flex*s,knuckle+.008],
          [.764-len,.007,.007,b-.94*flex*s,knuckle+.007],
          [.764-len*.47,.009,.009,b-.004*s,knuckle+.002],
          [.768,.011,.009,b,knuckle]
        ],skin,2,(q,a,j)=>{q[3]=[.61,.86,.79,.67][j]+.11*sin(a)})
      }
      part(7,[[.736,.005,.006,b-.026*s,-front-.044],
        [.744,.011,.01,b-.022*s,-front-.047],
        [.77,.013,.016,b-.012*s,-front-.041],[.798,.012,.014,b,-front-.022]],skin,2)
    }
    part(15,[[1.417,.08,.068,0,-.033],[1.464,.084,.077,0,-.031],[1.501,.072,.071,0,-.036]],staff?lining:linen,3)
    part(12,[[1.47,.057,.054,0,-.034],[1.56,.059,.058,0,-.041]],skin,2)
    part(24,[
      [1.30,.056,.038,0,.146],[1.366,.151,.061,0,.115],[1.404,.177,.064,0,.082],
      [1.457,.149,.061,0,.054],[1.478,.093,.055,0,.041],[1.465,.069,.044,0,.035]
    ],cloak,0,(q,a,j)=>{
      const t=cos(a)
      q[1]-=Math.max(0,t)*(.15-.03*j)+.021*sin(a+angle)
      q[2]+=.011*sin(6*a+q[1]*6);q[3]=.71+.28*cos(5*a+j*.47)
    })
    // Contour rings follow the chin, lips, cheeks, orbit and brow ridge.
    // Vary jaw width and nose profile independently from hair and stature.
    const jaw=.005*sin(index*4.716),tip=.0032*cos(index*2.26)
    part(24,[
      [1.489,.009,.025,0,-.067],[1.494,.036+jaw,.047,0,-.079],
      [1.506,.049+jaw,.06,0,-.072],[1.52,.061+jaw,.062,0,-.067],
      [1.533,.069+jaw,.074,0,-.061],[1.539,.071+jaw,.078,0,-.058],
      [1.55,.074,.081,0,-.052],[1.565,.079,.086,0,-.045],
      [1.578,.081,.095,0,-.038],[1.589,.08,.098,0,-.034],
      [1.601,.081,.101,0,-.033],[1.609,.082,.105,0,-.034],
      [1.625,.081,.106,0,-.034],[1.65,.081,.104,0,-.033],
      [1.689,.06,.081,0,-.03],[1.716,.01,.012,0,-.03]
    ],skin,2,(q,a,j)=>{
      const x=abs(q[0]),front=Math.max(0,-cos(a))
      const socket=Math.exp(-(((x-.031)/.021)**2+((q[1]-1.591)/.012)**2))
      const cheek=Math.exp(-(((x-.046)/.026)**2+((q[1]-1.567)/.018)**2))
      q[2]+=front*(.0051*socket-.0111*cheek-.004*sin(a)**2)
      q[1]+=(1.-front)*Math.max(0,1.542-q[1])*.73
      q[3]=[.34,.57,.94,.82,.93,.89,.87,.99,.92,.81,.76,1.,.966,.86,.73,.65][j]-.069*socket
    },true)
    part(12,[[1.55,.006,.004,0,-.133],[1.554,.013,.011,0,-.136],
      [1.559,.015,.012+tip,0,-.139],[1.566,.012,.014+tip,0,-.141],
      [1.578,.009,.011+tip*.56,0,-.137],[1.598,.007,.01,0,-.132],
      [1.612,.012,.007,0,-.13]],skin,2,(q,a,j)=>{
        q[3]=[.47,.55,.86,1.,.98,.89,.97][j]
        if(j===2)q[2]+=.004*cos(a)*sin(a)**2
      },true)
    for(const s of [-1,1]){
      part(10,[[1.547,.004,.006,.079*s,-.027],[1.554,.011,.012,.079*s,-.024],
        [1.574,.013,.018,.082*s,-.026],[1.592,.014,.019,.082*s,-.023],
        [1.604,.009,.013,.081*s,-.021],[1.609,.003,.005,.081*s,-.023]],skin,2,(q,a,j)=>{
        const shell=(j===2||j===3)?Math.max(0,s*sin(a))**4:0.
        q[0]-=.007*s*shell;q[3]=.861-.45*shell
      },true)
    }
    // Tapered locks blend into the crown. Vary the parting, hairline,
    // turn of the head and the amount of curl along the lower edge.
    const style=index%8,curl=style===3||style===6,ponytail=index===7||index===15
    const fall=[.013,.06,.13,.093,.31,.198,.25,.032][style]*(1.+.149*sin(index*2.44))
    const radius=curl?.012:.004
    const lock=rgb(0xf5eee2)
    part(26,[
      [1.548,.082,.101,0,-.018],[1.592,.092,.115,0,-.021],
      [1.652,.096,.116,0,-.022],[1.699,.083,.091,0,-.024],
      [1.722,.052,.061,.004,-.021],[1.735,.018,.023,.009,-.018],
      [1.734,0,0,.009,-.018]
    ],lock,1,(q,a,j)=>{
      const front=Math.max(0,-cos(a)),r=radius*(sin(a*10+angle+1.7*j)+.47*cos(6*a-j))
      const fringe=front**1.5*(.093+.017*cos(5*a+angle))
      const length=fall*(1.-front)**.71
      if(j<2){
        const weight=j===0?1.:.49
        q[1]+=weight*(fringe-length+.016*sin(a*7+angle))
        q[2]+=weight*length*.596-.015*front**2
        q[0]+=weight*length*.138*sin(a)
      }
      q[0]+=r*sin(a);q[2]+=r*cos(a)
      q[1]+=.006*cos(a*4+angle)*(j<5?1.:0.)
      q[3]=.73+j*.048+.24*sin(a*12+j*.27)
    },true)
    // Side-swept fringe, little loose locks at the temples and a tied-back
    // silhouette on two cuts. Ends thin gradually instead of forming a cap.
    const parting=index%3===1?-1.:1.
    if(!ponytail&&style!==0)for(let i=0;i<8;i++){
      const x=(i-3.5)*.0176,frac=abs(x)/.065
      const bottom=1.646+.012*sin(1.57*i+index)-.018*frac
      const z=-.149+.033*frac*frac
      part(6,[
        [bottom,.0017,.002,x+.006*parting,z],
        [bottom+.014,.009,.006,x+.004*parting,z-.001],
        [1.673,.014,.009,x-.008*parting,z+.016],
        [1.705,.012,.012,.71*x-.012*parting,-.101+.026*frac],
        [1.721,.005,.006,.42*x-.011*parting,-.064]
      ],lock,1,(q,a,j)=>{q[3]=.65+.29*cos(i*3.5)+.044*j},true)
    }
    if(ponytail){
      part(14,[[1.575,.028,.023,0,.087],[1.607,.035,.038,0,.074],[1.655,.046,.039,0,.073]],lock,1,null,true)
      part(12,[[1.564,.031,.026,0,.094],[1.579,.034,.032,0,.092]],lining,3,null,true)
      for(let i=0;i<8;i++){
        const a=i*tau/8,X=.027*sin(a),Z=.026*cos(a),x=parting*.042
        part(6,[
          [1.207+.043*sin(3*i),.002,.002,x+X,.236+Z],
          [1.31,.017,.017,x+X,.229+Z],
          [1.414,.019,.019,x*.68+X,.204+Z],
          [1.502,.021,.018,X,.161+Z],
          [1.574,.011,.012,X*.68,.093+Z*.68]
        ],lock,1,(q,a,j)=>{q[0]+=.007*sin(i+j*3.);q[3]=.77+.22*cos(1.2*i+a)},true)
      }
    }
    if(style>=2 && style!==7){
      for(let k=0;k<10;k++){
        const a=-1.58+k*.351+jitter(.072),t=fall*(.91+.31*rnd()),end=1.53-t
        const x=sin(a)*.073,z=cos(a)*.088
        part(6,[
          [end,.004,.005,x*1.17,z-.019+t*.55],
          [end+t*.24,.02,.016,x*1.28,z-.011+t*.551],
          [end+t*.61,.029,.022,x*1.15,z-.009+t*.34],
          [1.563,.028,.03,x*1.11,z-.012],
          [1.65,.016,.021,x,z-.022]
        ],lock,1,(q,a,j)=>{q[0]+=.011*sin(k*2+j*1.68);q[3]=.64+.33*sin(k*4.61+j*.28)},true)
      }
    }
    const geometry=new T.BufferGeometry()
    for(const [name,values] of [['position',pos],['dye',dye],['traits',traits],['face',face]])
      geometry.setAttribute(name,new T.Float32BufferAttribute(values,3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    return geometry
  }

  // Preserve the cross aisle and the two wide margins at the wall sconces.
  // Stagger distinct small groups with an occasional empty space between.
  const people=[],patterns=Array.from({length:27},()=>[])
  const dummy=new T.Object3D()
  function place(type,x,y,z,turn,h,width){
    dummy.position.set(x,y,z)
    dummy.scale.set(width,h/1.728,width)
    dummy.rotation.set(0,turn,0)
    dummy.updateMatrix()
    const person={matrix:dummy.matrix.clone(),x,y,z,adult:type>=24}
    patterns[type].push(person)
    people.push(person)
  }
  if(lesson){
    lesson.poses.forEach((person,i)=>{
      const {x,y,z,turn=0,h=1.728,width=.96+.046*sin(i*4),seed=i}=person
      place(Math.abs(Math.floor(seed))%24,x,y,z,turn,h,width)
    })
  }else{
  for(const [north,south,rows] of [[-15.32,-4.51,12],[1.28,15.79,16]]){
    for(const side of [-1,1]){
      let offset=jitter(.072)
      for(let row=0;row<rows;row++){
        const groupShift=.18*sin(.81*row+side)+offset
        const z=north+(south-north)*row/(rows-1)
        for(let col=0;col<11;col++){
          if(rnd()<(row===0?.055:.105))continue
          const x=side*(1.634+col*.668+groupShift+jitter(.052))
          const depth=z+.097*sin(col*.92+side+row)+jitter(.149)
          const turn=.48*Math.atan2(x,19.8+depth)+jitter(.228)
          const stature=1.635+jitter(.19)+.047*(row/rows-.5)
          place(Math.floor(rnd()*24),x,.034,depth,turn,stature,.965+jitter(.115))
        }
      }
    }
  }
  place(24,0,.534,-19.7,PI+.046,1.897,1.173)
  place(25,1.,.034,-16.9,PI+.23,1.87,1.096)
  place(26,1.8,.534,-20.7,PI-.32,1.805,.98)
  }
  const swatches=[0x181517,0x241c19,0x372922,0x34251b,0x3b2b24,0x493328,0x5e4230,0x61452f,0x896145,0xa97e5a,0xbba27a,0xcbb896]
  for(const [i,castList] of patterns.entries()){
    if(!castList.length)continue
    const count=castList.length,form=tailor(i)
    const identity=[],hair=[]
    const mesh=new T.InstancedMesh(form,clothes,count)
    mesh.name=i>=24?'Staff on the dais':'Robed gathering • cut '+(i+1)
    for(const [j,person] of castList.entries()){
      mesh.setMatrixAt(j,person.matrix)
      identity.push(rnd()*80,.91+jitter(.32),pick([.31,.52,.72,.84,1.,1.06]),rnd()*8.)
      const tone=i>=24?[0x261e1b,0x928d84,0x362e2b][i-24]:swatches[Math.floor(pow(rnd(),1.46)*swatches.length)]
      hair.push(...rgb(tone))
    }
    form.setAttribute('identity',new T.InstancedBufferAttribute(new Float32Array(identity),4))
    form.setAttribute('hair',new T.InstancedBufferAttribute(new Float32Array(hair),3))
    cast.add(mesh)
  }
  const soft=new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`
      varying vec2 st;
      void main(){
        st=uv-.5;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      void main(){
        vec2 q=st*2.;
        vec2 feet=vec2(abs(q.x)-.212,q.y-.091);
        float opacity=.67*exp(-3.7*dot(q,q))+.39*exp(-44.*dot(feet,feet));
        gl_FragColor=vec4(.00038,.00051,.00073,opacity*(1.-smoothstep(.73,1.,dot(q,q))));
      }`
  })
  const shadows=new T.InstancedMesh(new T.PlaneGeometry(1.,1.12),soft,people.length)
  shadows.name='Soft contact around hems'
  for(const [i,{x,y,z}] of people.entries()){
    dummy.position.set(x,y+.012,z+.041)
    dummy.rotation.set(-PI/2,0,0)
    dummy.scale.setScalar(1)
    dummy.updateMatrix()
    shadows.setMatrixAt(i,dummy.matrix)
  }
  cast.add(shadows)
}
