import {weatheredInstruments} from './astronomy.js'
import {fountain} from './fountain.js'
import {ageOak,metalwork} from './artisan.js'
import {staircase} from './stairs.js'
// The school is laid out in metres about a pair of interlocking quadrangles.
// Build the masonry in batches so the hundreds of arcades share a draw call.
export function build({scene,THREE:T,rect,circle,materials,floors=[],barriers=[],updates=[],motion={}}) {
  const {stone,trim,roof,dark,glass}=materials
  const lead=new T.MeshStandardMaterial({name:'Leadwork',color:0x546777,roughness:.65,metalness:.23})
  const patina=new T.MeshStandardMaterial({name:'Patinated copper',color:0x4d7571,roughness:.65,metalness:.28})
  const unlit=new T.MeshStandardMaterial({name:'Unlit interior',color:0x1e2731,roughness:.3,metalness:.23})
  // Light scattering in the humid air immediately outside each lit reveal.
  const spillClock={value:0}
  const spill=new T.ShaderMaterial({
    uniforms:{clock:spillClock},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`varying vec2 p;varying float flicker;uniform float clock;
     void main(){
       p=uv*2.-1.;
       float shift=position.y*.77+position.x*.48+position.z*.33;
       flicker=.97+.06*sin(shift+clock*1.23)+.04*cos(shift+clock*8.63);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
    fragmentShader:`varying vec2 p;varying float flicker;
     void main(){
       vec2 q=p;
       float light=exp(-dot(q,q)*7.1)+.34*exp(-dot(q,q)*2.81);
       float s=max(0.,1.-dot(q,q));
       gl_FragColor=vec4(vec3(.211,.086,.023)*light*s*flicker,1.);
     }`
  })
  updates.push(t=>spillClock.value=t)
  // These exterior panes have leaded lozenges in physical metres, a deep
  // unlit edge, and a small hot spot where a nearby torch catches the glass.
  // Keep this on the outer skin. Interior sightlines use windows.js.
  const lantern=new T.MeshBasicMaterial({name:'Gothic casements · crown glass'})
  const casements=[]
  const phaseOf=(F,x,y)=>.5+.5*sin((F.x+x*cos(F.a))*91.213+(F.z-x*sin(F.a))*67.385+y*16.833)
  function glaze(F,x,y,w,h,lit,loft=false){
    const p=phaseOf(F,x,y),q=phaseOf(F,x+4.39,y+.42)
    const energy=lit?(loft?.62:1)*(.19+1.38*q**1.25):0
    let at=casements.length/4
    const batch=batches.get(lantern)
    const origin=F.p(x,y)
    const ax=cos(F.a),az=-sin(F.a)
    for(let i=at*3;i<batch.p.length;i+=3){
      const u=((batch.p[i]-origin[0])*ax+(batch.p[i+2]-origin[2])*az)/w
      const v=(batch.p[i+1]-origin[1])/h
      batch.uv[i/3*2]=u*w
      batch.uv[i/3*2+1]=v*h
      casements.push(u,v,p,energy)
    }
  }
  lantern.customProgramCacheKey=()=> 'castle-casement'
  lantern.onBeforeCompile=s=>{
    s.uniforms.hearthClock=spillClock
    s.uniforms.quarryNoise={value:stone.map}
    s.vertexShader=`attribute vec4 panel;
      varying vec4 vPanel;
      varying vec2 vGlass;
      varying vec3 vGlassNormal,vRay;
    `+s.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vGlass=uv;
      vPanel=panel;
      vGlassNormal=mat3(modelMatrix)*normal;
      vRay=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
    `)
    s.fragmentShader=`uniform float hearthClock;
      uniform sampler2D quarryNoise;
      varying vec4 vPanel;
      varying vec2 vGlass;
      varying vec3 vGlassNormal,vRay;
    `+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 panel=vPanel.xy;
      float seed=vPanel.z,ignite=vPanel.w;
      vec3 V=normalize(vRay);
      vec3 N=normalize(vGlassNormal);
      float angle=clamp(dot(N,V),0.,1.);
      vec3 R=reflect(-V,N);
      // Close up, each lozenge carries slightly different coloured glass.
      // Fade the lead to its mean coverage under minification.
      vec2 panes=vec2(vGlass.x+.55*vGlass.y,vGlass.x-.55*vGlass.y)*3.21;
      vec2 aa=max(fwidth(panes),vec2(.004));
      vec2 seam=abs(fract(panes+.5)-.5);
      vec2 came=mix(smoothstep(.021-aa*.5,.043+aa*.5,seam),vec2(.934),smoothstep(.19,.81,aa));
      float lead=came.x*came.y;
      float speck=texture2D(quarryNoise,(vGlass+seed*2.)*.14).g;
      float tint=fract(sin(dot(floor(panes),vec2(7.21,31.3))+seed)*611.34);
      float pane=mix(.72+.54*tint,1.,smoothstep(.09,.62,aa.x))*(.76+.41*speck);
      // Damp reveals and sediment around the foot of each sash.
      float frameDist=min(.5-abs(panel.x),min(panel.y,1.-panel.y));
      float edge=smoothstep(-.017,.11,frameDist+.035*(speck-.45));
      vec3 skyColour=vec3(.022,.049,.086)*(.27+smoothstep(-.05,.72,R.y));
      float glint=pow(max(dot(R,normalize(vec3(-.77,.294,-.65))),0.),135.);
      vec3 sheen=skyColour*(.35+.8*pow(1.-angle,2.))+vec3(.74,.89,1.)*glint*.63;
      float shift=seed*39.;
      float shimmer=1.+.051*sin(shift+hearthClock*2.8)+.034*sin(shift*1.6-hearthClock*7.73);
      float veil=smoothstep(.33,.48,abs(panel.x+.16*sin(shift)+.042*sin(panel.y*5.+seed)));
      vec2 fromLight=(panel-vec2(.28*cos(shift),.26+.24*seed))*vec2(1.,1.36);
      float pool=exp(-9.*dot(fromLight,fromLight));
      float power=(.74+1.36*pool)*(.54+.46*edge)*(1.-.62*veil);
      vec3 warm=mix(vec3(1.63,.44,.107),vec3(2.18,1.12,.50),seed*.84+.16*pool);
      diffuseColor.rgb=(warm*power*shimmer*ignite+sheen)*pane*(.073+.927*lead);
    `)
  }
  // Rain runoff below sills and lead joints. It adheres to the wall, leaving
  // the projecting courses and the lower windows to depth-test over it.
  const runoff=new T.MeshBasicMaterial({name:'Water marks · sill runoff',transparent:true,
    depthWrite:false,blending:T.MultiplyBlending,premultipliedAlpha:true,fog:false})
  runoff.customProgramCacheKey=()=> 'castle-sill-runoff'
  runoff.onBeforeCompile=s=>{
    s.uniforms.crustMap={value:stone.bumpMap}
    s.vertexShader='varying vec2 vDrips;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vDrips=uv;
    `)
    s.fragmentShader='varying vec2 vDrips; uniform sampler2D crustMap;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float salt=floor(vDrips.x);
      vec2 q=vec2(fract(vDrips.x)-.5,1.-vDrips.y);
      float base=texture2D(crustMap,vec2(q.x*.48+q.y*.008+salt*.071,q.y*.073)).r;
      float grain=texture2D(crustMap,q*vec2(.69,.74)+salt*.039).r;
      float drips=exp(-abs(abs(q.x)-.307+grain*.015)*19.);
      float envelope=1.-smoothstep(.24,.48,abs(q.x));
      float streak=(1.-smoothstep(.0,.99,q.y))*smoothstep(.0,.57,1.-base+grain*.22);
      float stain=envelope*(.35*exp(-q.y*8.)+(.17+.49*drips)*streak);
      diffuseColor.rgb=vec3(1.)-vec3(.93,.88,.83)*stain;
    `)
  }
  function stainWall(F,x,y,w,h){
    const p=phaseOf(F,x,y),b=y-h*(.65+.59*p),r=w*.87+.15,z=.032
    quad(runoff,F.p(x-r,b,z),F.p(x+r,b,z),F.p(x+r,y,z),F.p(x-r,y,z),.999,1,Math.floor(p*62),0)
  }
  const chimneys=[]
  const gold=new T.MeshStandardMaterial({color:0xc48c47,metalness:.43,roughness:.44})
  const oak=new T.MeshStandardMaterial({color:0x675e50,roughness:.97})
  ageOak(oak);metalwork(gold,lead,patina)
  const shadow=new T.MeshStandardMaterial({color:0x15171c,roughness:.92})
  let batches=new Map()
  const Y=40, PI=Math.PI, tau=PI*2, sin=Math.sin,cos=Math.cos
  let seed=173982
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0) / 4294967296)
  function frame(x,z,a=0){
    const c=cos(a),s=sin(a)
    return {x,z,a,p:(u,y,v=0)=>[x+c*u+s*v,Y+y,z+c*v-s*u],child:(u,v,turn=0)=>frame(x+c*u+s*v,z+c*v-s*u,a+turn)}
  }
  function tri(m,a,b,c,u=0,v=0,w=0,h=1,k=1,l=1){
    if(!batches.has(m))batches.set(m,{p:[],uv:[]})
    const B=batches.get(m)
    B.p.push(...a,...b,...c)
    B.uv.push(u,v,w,h,k,l)
  }
  function quad(m,a,b,c,d,w,h,x=0,y=0){
    tri(m,a,b,c,x,y,x+w,y,x+w,y+h)
    tri(m,a,c,d,x,y,x+w,y+h,x,y+h)
  }
  function face(m,F,x,y,z,w,h){
    const p=F.p
    quad(m,p(x-w/2,y,z),p(x+w/2,y,z),p(x+w/2,y+h,z),p(x-w/2,y+h,z),w,h,x,y)
  }
  function box(m,F,x,y,z,w,h,d){
    const p=F.p, u=x-w/2,v=x+w/2,i=z-d/2,j=z+d/2
    const A=p(u,y,j),B=p(v,y,j),C=p(v,y,i),D=p(u,y,i)
    const E=p(u,y+h,j),G=p(v,y+h,j),H=p(v,y+h,i),K=p(u,y+h,i)
    quad(m,A,B,G,E,w,h,u,y);quad(m,B,C,H,G,d,h,i,y)
    quad(m,C,D,K,H,w,h,u,y);quad(m,D,A,E,K,d,h,i,y)
    quad(m,E,G,H,K,w,d,u,i);quad(m,D,C,B,A,w,d,u,i)
  }
  function lathe(m,F,n,path,gate=false){
    // A flat facet faces the local avenue rather than a sharp vertex.
    for(let j=1;j<path.length;j++){
      const [r,y]=path[j-1],[R,h]=path[j],w=Math.max(r,R)*tau/n,dh=Math.hypot(r-R,h-y)
      for(let i=0;i<n;i++){
        if(gate&&(i<2||i===n-1))continue
        const a=(i-.5)*tau/n,b=(i+.5)*tau/n
        const A=F.p(r*sin(a),y,r*cos(a)),B=F.p(r*sin(b),y,r*cos(b))
        const C=F.p(R*sin(b),h,R*cos(b)),D=F.p(R*sin(a),h,R*cos(a))
        if(r)tri(m,A,B,C,i*w,y,(i+1)*w,y,(i+1)*w,y+dh)
        if(R)tri(m,A,C,D,i*w,y,(i+1)*w,y+dh,i*w,y+dh)
      }
    }
  }
  function finial(F,y,s=1){
    lathe(gold,F,6,[[.15*s,y-.35],[.12*s,y+.65*s],[.26*s,y+.84*s],[.08*s,y+1.1*s],[0,y+2.5*s]])
  }
  // One unit of the roof map is twenty slates across and twenty-five courses
  // high. Build continuous strips, splitting only where a tile has moved or a
  // repair exposes the dark bedding. Adjacent strips share their exact arrises.
  const gauge=5.236/25,slateWidth=5.236/20
  let slater=733421
  const wear=()=>((slater=Math.imul(1664525,slater)+1013904223>>>0)/4294967296)
  const blend=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
  const add=(a,b,t)=>a.map((x,i)=>x+b[i]*t)
  function shingleCourse(a,b,c,d,u,v,length,layers,damaged){
    const bottom=blend(a.p,b.p,.5),top=blend(c.p,d.p,.5)
    const rise= Math.hypot(...bottom.map((x,i)=>x-top[i]))
    const H=gauge*layers
    // The lower arris stands clear of the previous tile. An eroded edge
    // on one side changes both the pitch and the shadow of an entire strip.
    function slab(x,X){
      if(X-x<.0001)return
      const L=blend(a.lip,b.lip,x),R=blend(a.lip,b.lip,X)
      const span=length*(X-x),s=u+length*x
      quad(roof,L,R,blend(d.p,c.p,X),blend(d.p,c.p,x),span,H,s,v)
      quad(shadow,blend(a.p,b.p,x),blend(a.p,b.p,X),R,L,span,.04,s,v)
    }
    if(!damaged||length<.83){slab(0,1);return}
    // Match the half-slate stagger in the painted map, including at the
    // wrap. Large storm scars take out two to four neighboring slates.
    const row=((Math.floor(v/gauge+.01)%25)+25)%25
    const stagger=row%2?.5:0
    const start=Math.ceil(u/slateWidth+.1+stagger),end=Math.floor((u+length)/slateWidth-.1+stagger)
    const amount=Math.min(end-start,1+Math.floor(wear()**1.4*4))
    if(amount<1){slab(0,1);return}
    const left=start+Math.floor(wear()*(end-start-amount+1))-stagger
    const x=(left*slateWidth-u)/length,X=x+amount*slateWidth/length
    const width=amount*slateWidth
    slab(0,x);slab(X,1)
    // Work in physical metres on the sloping surface, far enough out from
    // the underlay to read even across the lake.
    function p(U,t,lift){
      const f=x+(X-x)*U
      return add(blend(blend(a.p,b.p,f),blend(d.p,c.p,f),t),blend(a.out,b.out,f),lift)
    }
    quad(shadow,p(0,0,0),p(1,0,0),p(1,1,0),p(0,1,0),width,rise)
    const mended=amount>1&&wear()<.22
    if(mended){
      const shift=.038/width
      const A=p(-shift,-.061/rise,.091),B=p(1+shift,-.024/rise,.088)
      const C=p(1+shift,1,.045),D=p(-shift,1,.049)
      quad(wear()<.58?lead:patina,A,B,C,D,width,H)
      quad(dark,p(-shift,-.061/rise,0),p(1+shift,-.024/rise,0),B,A,width,.085)
      quad(lead,p(.02,-.009,.098),p(.98,-.009,.098),p(.98,.19,.095),p(.02,.19,.097),width,.038)
      return
    }
    for(let j=0;j<amount;j++){
      const l=(j+.016)/amount,r=(j+.979)/amount
      const down=wear()<.29?.27+wear()*.36:-(.043+wear()*.124)/rise
      const off=(wear()-.5)*.12/amount
      const h=.064+.057*wear(),drift=(wear()-.5)*.091/rise
      const A=p(l+off,down,h),B=p(r+off,down+drift,h+.015),C=p(r,.96,.033),D=p(l,.97,.037)
      const U=(left+j)*slateWidth
      const chipped=wear()<.57
      if(chipped){
        const m=wear()*.47+.21,bite=.22+wear()*.32
        const E=blend(A,B,m),K=blend(B,C,bite)
        tri(roof,A,E,D,U,v,U+slateWidth*m,v,U,v+H)
        tri(roof,E,K,D,U+slateWidth*m,v,U+slateWidth,v+H*bite,U,v+H)
        tri(roof,K,C,D,U+slateWidth,v+H*bite,U+slateWidth,v+H,U,v+H)
        quad(dark,p(l+off,down,0),p(l+off+(r-l)*m,down+drift*m,0),E,A,slateWidth*m,h)
        quad(shadow,p(l+off+(r-l)*m,down+drift*m,0),p(r,down+(1-down)*bite,0),K,E,slateWidth,h)
      }else{
        quad(roof,A,B,C,D,slateWidth,H,U,v)
        quad(dark,p(l+off,down,0),p(r+off,down+drift,0),B,A,slateWidth,h)
      }
      quad(shadow,p(l+off,down,0),A,D,p(l,.97,0),.081,H)
    }
  }
  function roofCourse(length,panels,at,columnPitch,step,closed){
    const rowCount=Math.max(1,Math.round(length/gauge))
    const salt=wear()*57.71
    const startV=Math.floor(wear()*25)
    let prev
    for(let j=0;j<=rowCount;){
      const next=[]
      const phase=j/rowCount
      const span=columnPitch(phase)
      for(let i=0;i<=panels;i++){
        if(i===panels&&closed){next.push(next[0]);break}
        const bend=(sin(i*1.71+salt+j*.29)*.012+sin(salt*1.81+i*.19)*.021)
        const exposed=j===0||j===rowCount
        const t=phase+(bend+(wear()-.5)*(exposed?.074:.033)+(j===rowCount?.033:0))/length
        const [p,out]=at(i,t)
        const lip=add(p,out,.019+wear()*.022+(exposed?.019:0))
        next.push({p,out,lip})
      }
      if(prev){
        const h=j-prev.j
        const rowWidth=(span+prev.span)/2
        for(let i=0;i<panels;i++){
          const weak=sin(salt+i*1.91+sin(j*.12))*.5+sin(j*.23+i*.42+salt*.6)*.45
          const broken=wear()<Math.min(.62,(.033+Math.max(0,weak)*.33+(j===1?.25:0))*rowWidth*.54)
          shingleCourse(prev.points[i],prev.points[i+1],next[i+1],next[i],rowWidth*i,(prev.j+startV)*gauge,rowWidth,h,broken)
        }
      }
      prev={points:next,span,j}
      if(j===rowCount)break
      j=Math.min(rowCount,j+(j===0?1:step))
    }
  }
  function slateCone(F,n,profile,main=false){
    // Interpolate by distance along the pitched section. This preserves
    // physical tile scale as the circumference shrinks towards the tip.
    const path=[0]
    for(let i=1;i<profile.length;i++){
      const [r,y]=profile[i],[R,Y]=profile[i-1]
      path.push(path[i-1]+Math.hypot(r-R,y-Y))
    }
    const length=path.at(-1),pitch=t=>{
      const q=length*t
      let i=1
      while(i<path.length-1&&q>path[i])i++
      const [r,y]=profile[i-1],[R,Y]=profile[i],d=path[i]-path[i-1]
      const f=(q-path[i-1])/d
      return [r+(R-r)*f,y+(Y-y)*f,(Y-y)/d,(r-R)/d]
    }
    roofCourse(length,n,(i,t)=>{
      const a=(i-.5)*tau/n
      const [r,y,u,w]=pitch(t),s=sin(a),c=cos(a)
      return [F.p(r*s,y,r*c),[u*sin(a+F.a),w,u*cos(a+F.a)]]
    },t=>pitch(t)[0]*2*sin(PI/n),main?1:profile[0][0]>6?3:5,true)
  }
  function slateGable(F,y,W,D,h,s){
    const depth=D*2+.8,rise=h+.62,run=W+.5
    const length=Math.hypot(rise,run),panels=Math.ceil(depth/3.88)
    const a=F.a+s*PI/2
    const out=[sin(a)*rise/length,run/length,cos(a)*rise/length]
    roofCourse(length,panels,(i,t)=>{
      // A slight sag between the purlins interrupts the long ridge.
      const z=s*(.5-i/panels)*depth
      const sag=.068*sin(z*.71)*sin(PI*t)
      return [F.p(s*run*(1-t),y-.12+t*rise+sag,z),out]
    },()=>depth/panels,3,false)
  }

  // Dented standing seams assembled from lengths of sheet metal. Sleeves
  // lap onto the old roll, with an occasional broad verdigris repair plate
  // tucked across the adjoining slates.
  function flashing(A,B,width,top){
    const dir=B.map((q,i)=>q-A[i]),len=Math.hypot(...dir)
    if(len<1.53){rod(lead,A,B,width,top,5);return}
    const axis=dir.map(q=>q/len)
    const d=Math.hypot(axis[0],axis[2])
    const forward=[-axis[2]/d,0,axis[0]/d]
    const out=[-axis[0]*axis[1]/d,d,-axis[2]*axis[1]/d]
    const n=Math.ceil(len/(3.37+wear()*1.51))
    const p=(t,side=0,r=0)=>add(add(blend(A,B,t),forward,side),out,r)
    let last=A
    for(let i=0;i<n;i++){
      const t=(i+1)/n
      const next=i===n-1?B:p(t,(wear()-.5)*.095,wear()*.035)
      const radius=width+(top-width)*t
      rod(wear()<.18?patina:lead,last,next,radius+.006,radius,5)
      if(i<n-1){
        const u=.092/len
        rod(wear()<.31?patina:lead,add(next,axis,-.139),add(next,axis,.084),radius+.037,radius+.03,6)
        if(wear()<.18){
          const w=.138+wear()*.19,v=.29+wear()*.46
          // A folded lap with a broken, uneven lower edge.
          for(const side of [-1,1]){
            const l=t-u*.74,h=t+v/len
            const L=side*w,R=side*w*.8
            const a=p(l,0,.112),b=p(l-u*wear(),L,.078),c=p(h,R,.064),e=p(h,0,.092)
            const m=wear()<.5?patina:lead
            if(side>0)quad(m,a,b,c,e,w,v)
            else quad(m,b,a,e,c,w,v)
            rod(dark,b,c,.027,.029,4)
          }
        }
      }
      last=next
    }
  }
  function ridge(F,H,D){
    const n=Math.round((D*2+1)/1.1)
    const p=(i,t=0,y=0)=>F.p(t,H+y,D+.5-(D*2+1)*i/n)
    rod(shadow,p(0),p(n),.135,.135,5)
    // Crooked saddle caps, including short lengths where the flashing
    // has been replaced after a collapse.
    for(let i=0;i<n;i++){
      const damaged=wear()<.15
      const z=damaged?.23:0
      const bend=(wear()-.5)*(damaged?.18:.041)
      const A=p(i+z,bend,-z*.21),B=p(i+.986,-bend*.36,.034)
      rod(damaged?patina:lead,A,B,.203,.241,7)
      rod(lead,p(i+.926,-bend*.39,.03),p(i+1.034,-bend*.37,.016),.259,.252,7)
      if(damaged){
        for(const s of [-1,1]){
          const X=p(i+.05,s*.363,-.37),Y=p(i+.69,s*.381,-.42)
          const C=p(i+.84,0,.142),E=p(i+.025,0,.153)
          if(s===1)quad(patina,E,X,Y,C,.46,.77)
          else quad(patina,C,Y,X,E,.46,.77)
        }
      }
    }
  }

  // Copper seams, overlapping drip courses and a steep lead finial.  All
  // strips follow the same profile as the slates, including the break of pitch.
  function seams(F,n,profile,dressed=false){
    for(let k=1;k<profile.length;k++){
      const [rad,y]=profile[k-1],[R,Y]=profile[k]
      const width=dressed?.071:.053
      for(let j=0;j<n;j++){
        const a=(j-.5)*tau/n
        const p=(r,z)=>F.p(r*sin(a),z,r*cos(a))
        flashing(p(rad,y),p(R,Y),width,width*(R<.6?.4:1))
      }
    }
  }
  function hat(F,y,r,h,n){
    lathe(dark,F,n,[[0,y-.17],[r,y-.17],[r,y+.1]])
    const profile=[[r,y],[.87*r,y+h*.09],[.59*r,y+h*.32],[.09*r,y+h*.87],[.07*r,y+h*.90]]
    if(r>2.6){
      slateCone(F,n,profile)
      lathe(roof,F,n,[[.07*r,y+h*.90],[0,y+h]])
    }else lathe(roof,F,n,[...profile,[0,y+h]])
    if(r>2.6){
      seams(F,n,profile,r>9)
      lathe(lead,F,n,[[r-.3,y-.36],[r+.09,y-.26],[r+.15,y-.09],[r+.08,y+.09]])
      lathe(patina,F,n,[[.09*r+.06,y+h*.87],[.07*r+.06,y+h*.9],[.06,y+h+.45]])
      if(r>6.7){
        for(const t of [.29,.48]){
          const rad=r*(t<.32?.627:.445)
          for(let j=0;j<6;j++){
            if(r<10&&j%2)continue
            const a=t*tau+tau*j/6, v=y+h*t
            const G=F.child(rad*sin(a),rad*cos(a),a)
            const w=r>10?1.35:1.12
            const D=G.child(0,-1.06)
            box(dark,D,0,v,0,w,1.67,2.4)
            box(lead,D,0,v-.1,.87,w+.18,.23,.79)
            gable(D,v+1.65,w,2.42,1.02)
            lancet(j%4===1?glass:unlit,D,0,v+.22,1.33,w*.65,1.15)
            face(lead,D,0,v+.26,1.39,.062,.97)
            finial(D.child(0,1.42),v+3.06,.33)
          }
        }
      }
    }
    finial(F,y+h-1,Math.min(1.3,r*.26))
    if(r>4.6){
      const H=y+h
      lathe(gold,F,8,[[.11,H+.8],[.22,H+1.25],[.12,H+1.52],[.039,H+3.75]])
      for(const s of [-1,1]){
        rod(gold,F.p(.06,H+1.63,0),F.p(.74*s,H+1.63,0),.077,.046,6)
        lathe(gold,F.child(.73*s,0),6,[[0,H+1.41],[.129,H+1.63],[0,H+1.92]])
      }
    }
  }
  // A little corbelled bay, carried on a stepped stone cone. Tiny facets
  // make each bank of lights catch a different part of the sky.
  function oriel(F,y,r,H){
    const top=y+H,n=8
    lathe(stone,F,n,[[0,y-2.65*r],[.28*r,y-2.2*r],[.49*r,y-1.05*r],[.9*r,y-.31*r],[.9*r,top],[r,top+.24]])
    for(const [R,h] of [[.38*r,y-2.14*r],[.68*r,y-r],[r,y-.23],[r,y+.12],[r,top-.64],[r,top-.24]]){
      lathe(trim,F,n,[[R-.21,h-.23],[R+.06,h-.09],[R+.06,h+.09],[R-.13,h+.12]])
    }
    for(const i of [-2,-1,0,1,2]){
      const a=i*tau/n
      const G=F.child(.83*r*sin(a),.83*r*cos(a),a)
      window(G,0,y+.39,.51*r,H-1.29,false,true)
      const x=.34*r
      box(trim,G,x,y+.24,0,.115,H-.97,.21)
      box(trim,G,x,y+.41,.09,.2,.19,.21)
      box(trim,G,x,top-.94,.09,.2,.19,.21)
    }
    hat(F,top+.19,r*1.17,r*3.69,8)
  }
  function pinnacle(F,y,r,h){
    lathe(trim,F,4,[[r*1.16,y-.11],[r,y+.38],[r,y+h*.36],[r*1.29,y+h*.39],[.81*r,y+h*.47],[0,y+h]])
    for(let i=0;i<4;i++){
      const a=(i+.5)*PI*.5
      const G=F.child(sin(a)*r*.86,cos(a)*r*.86,a)
      lathe(stone,G,4,[[.19,y],[.19,y+.51],[.26,y+h*.35],[0,y+h*.67]])
    }
    for(const t of [.54,.65,.76])lathe(trim,F,4,[[r*(1-t),y+t*h-.15],[r*1.94*(1-t),y+t*h],[r*1.5*(1-t),y+t*h+.18]])
    finial(F,y+h-.071,.4)
  }
  function portal(F){
    const y=7.42
    box(stone,F,0,5.46,-.55,5.97,3.57,1.44)
    for(const s of [-1,1]){
      const P=F.child(2.91*s,.09)
      box(trim,P,0,5.52,-.24,.5,3.88,.94)
      pinnacle(P,9.4,.48,3.67)
      tri(stone,F.p(-3*s,8.93,-.07),F.p(3*s,8.93,-.07),F.p(0,12.14,-.07),0,0,6,0,3,3)
      for(const dz of [-.78,.12]){
        const A=F.p(3.08*s,8.78,dz),B=F.p(0,12.18,dz)
        rod(trim,A,B,.26,.28,6)
      }
      for(let j=0;j<6;j++){
        const d=(j+.35)/6
        const C=F.child((1-d)*3.09*s,.13)
        lathe(trim,C,5,[[.17,8.91+d*3.35],[.21,9.25+d*3.35],[0,9.73+d*3.35]])
      }
      for(const x of [2.19,2.51,2.84]){
        lathe(trim,F.child(s*x,.24),8,[[.19,.1],[.17,.44],[.1,.56],[.1,3.03],[.18,3.11],[.18,3.35]])
      }
      for(const k of [0,.27,.54]){
        const path=i=>F.p(s*(2.06+k)*cos(PI*i/32),3.29+(1.56+k)*sin(PI*i/32),.22)
        for(let i=0;i<16;i++)rod(trim,path(i),path(i+1),.084,.084,6)
      }
    }
    pinnacle(F.child(0,.1),12.06,.39,2.96)
    ring(shadow,F,0,y,.31,1.77,1.77)
    for(let j=0;j<12;j++){
      const a=j*tau/12
      const u=sin(a),v=cos(a)
      ring(glass,F,1.21*u,y+1.21*v,.38,.211,.211,12)
      ring(gold,F,1.21*u,y+1.21*v,.45,.26,.047,12)
      const x=.664*u,h=y+.664*v
      ring(trim,F,x,h,.42,.184,.062,10)
      ring(glass,F,x,h,.41,.122,.122,10)
      rod(gold,F.p(.23*u,y+.23*v,.45),F.p(.51*u,y+.51*v,.45),.043)
    }
    for(const R of [1.83,1.62,.92,.32])ring(trim,F,0,y,.49,R,.107)
    ring(glass,F,0,y,.45,.206,.206,16)
    for(let j=-1;j<=1;j++)lancet(shadow,F,j*.64,9.48,.161,.44,j===0?1.6:1.08)
  }

  // The central drum has two distinct scales of openings. Closely spaced
  // mullioned pairs follow the stairs, and eight files of much deeper dormers
  // run straight up the pitch to the loft. Each opening has a lit reveal.
  function upperDrum(F,r,n){
    const ashlar=trim.clone()
    ashlar.name='Pale limestone · staircase corbels'
    ashlar.color.set(0xece2ca)
    ashlar.emissive.set(0x443a2e)
    const circleAt=(A,rad,a)=>A.child(rad*sin(a),rad*cos(a),a)
    const glow=(A,y,w,h,z)=>{
      const base=y-h*.72,top=y+h*1.72,W=w*1.63+.46
      quad(spill,A.p(-W,base,z),A.p(W,base,z),A.p(W,top,z),A.p(-W,top,z),1,1)
    }
    function casement(A,y,w,h,lit,slate=false){
      const sill=slate?lead:trim
      const b=w*.108
      const z=slate?.4:.095
      // A dormer is carried out over a sloping surface on a lead apron.
      if(slate){
        box(dark,A,0,y-b,-.34,w+.16,h+.15,1.31)
        box(lead,A,0,y-.03,.44,w+.31,.13,.38)
        for(const side of [-1,1]){
          const B=A.p(side*(w*.55+.04),y+h+.14,.61)
          const C=A.p(side*(w*.55+.04),y+h+.14,-1.27)
          const D=A.p(0,y+h+.48,-1.27)
          const E=A.p(0,y+h+.48,.61)
          if(side===1)quad(lead,B,C,D,E,1.88,w*.58)
          else quad(lead,E,D,C,B,1.88,w*.58)
        }
        tri(dark,A.p(-w*.57,y+h,.6),A.p(w*.57,y+h,.6),A.p(0,y+h+.48,.6))
      }
      face(shadow,A,0,y,z,w,h)
      for(const side of [-1,1]){
        box(sill,A,side*w*.53,y,z+.055,b,h+.07,.21)
        face(lantern,A,side*w*.218,y+h*.082,z+.043,w*.368,h*.806)
      }
      box(sill,A,0,y-.095,z+.063,w+b*2.7,.17,.36)
      box(sill,A,0,y+h-.045,z+.023,w+b*2.32,.15,.245)
      face(sill,A,0,y+.04,z+.084,b*.7,h-.084)
      glaze(A,0,y,w,h,lit,slate)
      if(!slate)stainWall(A,0,y-.09,w,h*1.4)
      if(lit)glow(A,y,w,h,z+.23)
    }
    function moulding(y,R,s){
      lathe(ashlar,F,n,[[R,y-.16*s],[R+.31*s,y],[R+.31*s,y+.21*s],[R+.43*s,y+.26*s],
        [R+.43*s,y+.42*s],[R+.1*s,y+.58*s],[R,y+.59*s]])
    }
    // Projecting dentils under the high parapet and the lower stone belt.
    function corbels(y,span,H,bays){
      lathe(dark,F,n,[[r-.06,y-.53],[r+span,y-.24],[r+span,y-.076],[r,y]])
      for(let j=0;j<bays;j++){
        const a=tau*j/bays
        const B=circleAt(F,r-.05,a)
        const w=tau*r/bays*.44
        const profile=[[0,.20],[.22,.2],[.31,.4],[.42,.42],[.65,.64],[.7,.82],[.87,.84],[.91,1],[1,1]]
        for(let i=1;i<profile.length;i++){
          const [v,q]=profile[i-1],[V,Q]=profile[i]
          const A=y-H*(1-v),C=y-H*(1-V)
          const p=B.p
          quad(ashlar,p(-w/2,A,q*span),p(w/2,A,q*span),p(w/2,C,Q*span),p(-w/2,C,Q*span),w,C-A)
          for(const s of [-1,1]){
            const x=s*w*.5
            const a=p(x,A,-.2),b=p(x,A,q*span),c=p(x,C,Q*span),d=p(x,C,-.2)
            if(s===1)quad(trim,b,a,d,c,span,C-A)
            else quad(trim,a,b,c,d,span,C-A)
          }
        }
        box(ashlar,B,0,y-.23,span*.48,w+.23,.28,span+.12)
      }
    }
    lathe(stone,F,n,[[r,5.46],[r,46.54],[14.09,46.75],[14.09,54.08]])
    moulding(12.38,r,.57)
    corbels(24.68,.81,1.35,32)
    moulding(24.53,r,1.92)
    moulding(26.13,r,.71)
    corbels(46.8,1.83,2.63,48)
    moulding(46.74,14.06,1.03)
    moulding(53.47,14.06,1.19)
    const castleFloor=[2.46,6.99,10.13,14.61,18.54,21.51,27.85,31.44,34.97,38.39,42.01]
    for(let i=0;i<n;i++){
      const a=tau*i/n
      if(i%2)continue
      const B=circleAt(F,r*cos(PI/n),a)
      castleFloor.forEach((v,k)=>{
        if(v<15&&(i<2||i===n-2))return
        if(k<6&&a>.305&&a<1.03)return
        if(k<4&&i%4!==0)return
        const light=rand()<(k>8?.33:.21)
        casement(B,v,1.15,k>=6?1.57:1.74,light)
      })
      const D=circleAt(F,14.09*cos(PI/n),a)
      casement(D,50.03,1.13,1.97,rand()<.29)
    }
    const roofRadius=14.59,base=54.1,height=40.16
    const slope=t=>roofRadius*(1-t)+.135*t
    const tAt=y=>(y-base)/height
    const profile=[0,.067,.326,.694,.91,1].map(t=>[slope(t),base+t*height])
    slateCone(F,n,profile,true)
    lathe(lead,F,n,[[14.01,53.83],[14.68,53.96],[14.74,54.16],[14.41,54.4]])
    for(let i=0;i<8;i++){
      const a=(i+.56)*tau/8
      for(const dir of [-1,1]){
        const B=F.child(0,0,a+dir*.236)
        flashing(B.p(0,base,roofRadius),B.p(0,base+height,.135),.078,.039)
      }
      for(let j=0;j<10;j++){
        const y=55.67+j*2.89,t=tAt(y)
        const B=circleAt(F,slope(t)-.192,a)
        const lit=rand()>(j>6?.78:.67)
        casement(B,y,1.14-j*.041,1.46-j*.046,lit,true)
      }
    }
    lathe(lead,F,12,[[1.18,91.54],[.33,94.1],[.27,94.51],[.09,95.11]])
    lathe(gold,F,8,[[.18,94.21],[.34,94.61],[.18,94.99],[.093,97.66],[0,98.59]])
    // Three stacked studies emerge from a single flue high on the cone.
    const B=circleAt(F,8.26,-1.033)
    function studyBay(A,bottom,y,w,h,spire){
      const top=y+h,stem=w*.53
      lathe(stone,A,12,[[stem*.55,bottom],[stem,bottom+1.78],[stem,y-1.91],
        [w*.8,y-.97],[w,y-.34],[w,top]])
      for(const [radius,level] of [[stem,y-1.97],[w,y-.38],[w,top-.85],[w,top-.31]]){
        lathe(trim,A,12,[[radius,level-.19],[radius+.19,level],[radius+.19,level+.16],[radius,level+.28]])
      }
      for(let j=0;j<12;j++){
        const a=j*tau/12,D=circleAt(A,w*cos(PI/12),a)
        window(D,0,y+.4,w*.32,h-1.62,false,true)
        box(ashlar,D,w*.246,y+.09,0,.142,h-.81,.18)
      }
      const R=w*1.14
      lathe(dark,A,12,[[0,top],[R,top],[R,top+.15]])
      lathe(roof,A,12,[[R,top+.12],[R*.83,top+spire*.14],[.13,top+spire]])
      for(let j=0;j<6;j++){
        const C=A.child(0,0,(j+.25)*tau/6)
        rod(lead,C.p(0,top+.04,R),C.p(0,top+spire,.13),.077,.028,5)
      }
      finial(A,top+spire,.69)
    }
    studyBay(B,63.9,74.57,2.26,5.06,7.67)
    studyBay(B.child(-1.48,.26),70.87,76.42,1.43,3.9,5.18)
    studyBay(B.child(1.54,.51),69.93,75.23,1.51,3.72,5.38)
  }

  function tower(x,z,r,h,cap,y=0,n=(r>10?28:r>5?18:r>2.5?12:8),turn=0){
    const F=frame(x,z,turn)
    if(x===-9&&z===15){
      lathe(stone,F,n,[[1.07*r,y-.35],[1.07*r,y+1.55],[r,y+2.3],[r,5.46]],true)
      upperDrum(F,r,n)
      const entrance=F.child(0,11.86)
      for(const s of [-1,1]){
        box(stone,entrance,3.25*s,-.23,0,2.44,5.74,3.2)
        box(trim,entrance,3.45*s,.04,1.61,.76,5.46,.5)
        box(trim,entrance,3.45*s,.04,1.7,1.01,.67,.68)
        lathe(trim,entrance.child(3.45*s,1.61),4,[[.65,5.35],[.47,6.33],[.62,6.44],[0,8.7]])
        box(gold,entrance,3.45*s,2.68,1.84,.28,.12,.61)
        box(glass,entrance,3.45*s,2.8,2.06,.28,.72,.3)
        lathe(gold,entrance.child(3.45*s,2.06),4,[[.37,3.52],[0,3.98]])
      }
      arcade(entrance,4.1,4.85,3.2)
      portal(entrance.child(0,1.58))
      box(stone,entrance,0,4.85,0,4.15,.62,3.2)
      box(trim,entrance,0,5.42,.11,8.97,.27,3.45)
      box(stone,entrance,0,-.29,3.22,5.71,.33,4.61)
      return F
    }else{
      if(y<=0)circle(x,z,r+.15)
      lathe(stone,F,n,[[1.07*r,y-.35],[1.07*r,y+1.55],[r,y+2.3],[r,h-.7],[1.045*r,h]])
    }
    lathe(trim,F,n,[[r,h-.9],[1.08*r,h-.3],[1.08*r,h]])
    if(cap)hat(F,h,1.18*r,cap,n)
    embellishTower(F,r,h,cap,y,n)
    return F
  }
  function gable(F,y,w,d,h){
    const p=F.p,W=w*.5,D=d*.5
    for(const s of [-1,1]){
      tri(stone,p(-W*s,y,D*s),p(W*s,y,D*s),p(0,y+h,D*s),0,y,w,y,W,y+h)
      const A=p((W+.5)*s,y-.12,(D+.4)*s),B=p((W+.5)*s,y-.12,-(D+.4)*s)
      const C=p(0,y+h+.5,-(D+.4)*s),E=p(0,y+h+.5,(D+.4)*s)
      if(w>4)slateGable(F,y,W,D,h,s)
      else quad(roof,A,B,C,E,d,Math.hypot(W,h))
      if(w>4){
        // Raised lead bays and scalloped iron ridging on the longer roofs.
        const ribs=Math.round(d/2.73)
        for(let i=0;i<=ribs;i++){
          const u=(i/ribs-.5)*d
          flashing(F.p((W+.5)*s,y-.12,u),F.p(0,y+h+.5,u),.078,.065)
        }
        for(const dir of [-1,1])rod(lead,F.p((W+.52)*s,y-.1,(D+.4)*dir),F.p(0,y+h+.5,(D+.4)*dir),.147,.154,6)
      }

      box(dark,F,W*s,y-.25,0,1,.4,d+.8)
    }
    box(trim,F,0,y+h+.43,0,.45,.28,d+1)
    if(w>6){
      const H=y+h+.7
      ridge(F,H,D)
      const c=Math.floor(d/1.35)
      for(let i=0;i<c;i++){
        const L=F.child(0,((i+.5)/c-.5)*d,PI/2)
        const peak=(i%4===0?1.14:.55)*(.76+.27*wear())
        lathe(patina,L,4,[[.21,H],[.11,H+.25],[.21,H+.38],[0,H+peak]])
        if(i%4===0&&wear()>.19)finial(L,H+peak,.44)
      }
    }

  }
  function wing(x,z,w,d,h,cap,a=0){
    const F=frame(x,z,a)
    const rotated=Math.abs(sin(a))>.5
    if(d===72){
      const portal=-22.5
      for(const [l,r] of [[-36,portal-3.8],[portal+3.8,36]]){
        const c=(l+r)/2
        rect(x+c,z,r-l,w)
        box(stone,F,0,-.52,c,w,h+.52,r-l)
        box(trim,F,0,0,c,w+.55,1.3,r-l)
      }
      box(stone,F,0,5.36,portal,w,h-5.36,7.6)
      arcade(F.child(0,portal,-PI/2),7.6,5.36,w)
    }else{
      rect(x,z,rotated?d:w,rotated?w:d)
      box(stone,F,0,-.52,0,w,h+.52,d)
      box(trim,F,0,0,0,w+.55,1.3,d+.55)
    }
    box(trim,F,0,h-.67,0,w+.69,.66,d+.69)
    gable(F,h,w,d,cap)
    embellishWing(F,w,d,h,cap)
    return F
  }
  // At the core, the staircase and the three overhanging studies.
  tower(-9,15,12.4,54.1,40.16,0,40)
  for(const [a,r,h,c,y] of [[1.76,2.52,33,10,20],[3.13,3.5,39,11,0]]){
    const x=-9+13.25*sin(a),z=15+13.25*cos(a)
    if(y>0)lathe(stone,frame(x,z),10,[[0,y-r*2],[r*1.07,y],[r*1.07,y+1]])
    tower(x,z,r,h,c,y,10,a)
  }
  wing(-9,-11,13,27,29,10)
  wing(-9,-22,12,72,22,10,PI/2)
  wing(-51,-35,13,43,24,11)
  wing(-10,-51,13,85,26,12,PI/2)
  wing(25,-35,12,36,29,12)
  tower(-52,-53,7,31,21)
  tower(-52,-16,5.8,32,17)
  tower(-26,-51,5.3,39,22)
  tower(-16,-50,3.7,33,15)
  tower(25,-19,6.3,36,18)
  tower(23,-51,7.2,44,21)
  tower(2,-53,4.2,32,15)
  wing(45,-46,12,36,23,9,PI/2)
  wing(49,-18,12,38,19,9,PI/2)
  wing(63,2,10,48,17,8)
  tower(63,26,4.9,23,13)
  tower(64,-19,5.1,27,16)
  tower(63,-46,5.9,34,19)
  const clock=wing(-9,-22,17,16,54,15,PI/2)
  for(const x of [-17,-1])for(const z of [-30,-14])tower(x,z,2.4,z===-14?59:55,11)
  const observatory=tower(47,-30,9,52,0,0,16)
  tower(35,-27,2.9,48,15)
  tower(53,-36,4.6,42,13)
  tower(43,-40,3.7,43,10)
  // Staggered oriels dominate the lower drum of the central staircase.
  for(const [x,z,r,a,y,s,H] of [
    [-9,15,12.55,1.17,15,2.04,6.46],[-9,15,12.32,-1.14,13,2.2,7.12],
    [-9,15,12.51,2.27,30,1.98,6.47],[47,-30,9.5,.62,35,2.06,6.25],
    [47,-30,9.32,1.31,28,1.61,5.41],[47,-30,9.18,2.48,37,1.94,6.07],
    [63,26,5.09,.84,11.4,1.55,4.61],[-52,-16,5.84,4.2,19,1.59,5.32],
    [23,-51,7.36,2.7,33,1.91,5.63],[-52,-53,7.26,3.9,21,1.73,4.83]
  ])oriel(frame(x+r*sin(a),z+r*cos(a),a),y,s,H)
  function ring(m,F,x,y,z,r,w,n=48){
    const p=(a,d)=>F.p(x+cos(a)*d,y+sin(a)*d,z)
    for(let i=0;i<n;i++){
      const a=i*tau/n,b=(i+1)*tau/n
      if(w===r)tri(m,p(a,r),p(b,r),p(a,0))
      else quad(m,p(a,r),p(b,r),p(b,r-w),p(a,r-w),r*tau/n,w)
    }
  }
  function rod(m,A,B,r,R=r,n=8){
    const d=new T.Vector3().subVectors(new T.Vector3(...B),new T.Vector3(...A)).normalize()
    const X=new T.Vector3().crossVectors(d,Math.abs(d.x)<.95?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize()
    const Z=new T.Vector3().crossVectors(d,X).normalize()
    const p=(C,R,a)=>C.map((v,i)=>v+(X.getComponent(i)*cos(a)+Z.getComponent(i)*sin(a))*R)
    const length=Math.hypot(...A.map((v,i)=>v-B[i]))
    for(let i=0;i<n;i++){
      const a=i*tau/n,b=(i+1)*tau/n
      quad(m,p(A,r,a),p(A,r,b),p(B,R,b),p(B,R,a),tau*r/n,length)
    }
  }
  // Three clock faces are set in deeply projecting frames.
  function clockface(F){
    const h=45.1
    // Raised surround recessed behind the clock's gilded chapter ring.
    box(stone,F,0,h-6.66,.47,13.82,13.27,1.12)
    for(const dir of [-1,1]){
      box(trim,F,dir*6.7,h-6.66,.96,.57,13.47,.75)
      box(trim,F,0,h+dir*6.55,.96,14,.47,.75)
      for(const up of [-1,1]){
        const x=dir*5.37,y=h+up*5.17
        ring(dark,F,x,y,1.11,.73,.73,16)
        ring(trim,F,x,y,1.19,.75,.14,16)
        for(const i of [-1,1])for(const j of [-1,1])ring(gold,F,x+i*.23,y+j*.23,1.23,.19,.19,8)
      }
    }
    ring(trim,F,0,h,1.08,6.17,6.17)
    ring(dark,F,0,h,1.12,5.91,5.91)
    ring(shadow,F,0,h,1.17,5.51,5.51)
    for(const r of [5.63,5.35,4.16,3.93,1.13])ring(gold,F,0,h,1.23,r,.105)
    for(let i=0;i<60;i++){
      const a=i*tau/60,s=sin(a),c=cos(a)
      if(i%5===0){
        rod(gold,F.p(s,h+c,1.25),F.p(3.94*s,h+3.94*c,1.25),.095,.043,4)
        rod(gold,F.p(4.38*s,h+4.38*c,1.26),F.p(5.15*s,h+5.15*c,1.26),.12,.17,6)
        ring(glass,F,4.79*s,h+4.79*c,1.44,.097,.097,8)
      }else ring(gold,F,5.12*s,h+5.12*c,1.27,.072,.072,6)
    }
    for(const a of [-.99,1.16]){
      const r=a<0?3.75:4.98,s=sin(a),c=cos(a)
      rod(gold,F.p(-1.34*s,h-1.34*c,1.5),F.p(r*s,h+r*c,1.5),.2,.075)
      ring(gold,F,r*.72*s,h+r*.72*c,1.7,.26,.26,6)
    }
    ring(gold,F,0,h,1.72,.57,.57,24)
    ring(glass,F,0,h,1.73,.28,.28,24)
  }
  clockface(clock.child(0,8))
  clockface(clock.child(0,-8,PI))
  clockface(clock.child(-8.5,0,-PI/2))
  // A small rose under each apex, with a pair of raised label mouldings
  // framing the gable and a trefoil over each of the side lancets.
  function gableRose(F){
    ring(shadow,F,0,66.1,.067,1.15,1.15,32)
    ring(trim,F,0,66.1,.182,1.27,.16,32)
    ring(patina,F,0,66.1,.227,1.08,.07,32)
    ring(glass,F,0,66.1,.124,.231,.231,12)
    for(let j=0;j<8;j++){
      const s=sin(tau*j/8),c=cos(tau*j/8)
      ring(gold,F,.726*s,66.1+.726*c,.197,.224,.062,10)
      ring(glass,F,.726*s,66.1+.726*c,.121,.17,.17,10)
      rod(trim,F.p(.21*s,66.1+.21*c,.22),F.p(.49*s,66.1+.49*c,.22),.052,.052,5)
    }
    for(const s of [-1,1]){
      for(const x of [1.45,4.33]){
        const height=x<2?11.74:6.87
        box(trim,F,x*s,54.04,.116,.263,height,.47)
        box(stone,F,x*s,54.16,.22,.36,.51,.51)
        box(trim,F,x*s,53.89+height,.18,.44,.31,.56)
      }
      rod(trim,F.p(8.06*s,54.35,.35),F.p(0,68.76,.35),.187,.187,6)
      for(let i=0;i<3;i++){
        const a=tau*i/3
        ring(shadow,F,2.89*s+sin(a)*.39,61.27+cos(a)*.39,.1,.39,.39,12)
        ring(trim,F,2.89*s+sin(a)*.39,61.27+cos(a)*.39,.15,.44,.1,12)
      }
    }
  }
  gableRose(clock.child(0,8))
  gableRose(clock.child(0,-8,PI))

  function arcade(F,w,height,depth){
    const r=w*.5, rise=r*.75, y=height-rise
    for(const dir of [-1,1]){
      const side=F.child(0,depth*dir*.5,dir===1?0:PI)
      for(let j=0;j<16;j++){
        const a=PI*j/16,b=PI*(j+1)/16
        const p=(t,s,z)=>side.p((r+s)*cos(t),y+(rise+s)*sin(t),z)
        const A=p(a,0,0),B=p(b,0,0)
        quad(stone,B,A,side.p(r*cos(a),height),side.p(r*cos(b),height),1,r)
        quad(trim,p(a,.42,.07),p(b,.42,.07),p(b,0,.07),p(a,0,.07),1,.42)
        rod(trim,p(a,.06,.092),p(b,.06,.092),.064,.064,5)
        rod(trim,p(a,.38,.091),p(b,.38,.091),.086,.086,5)
        if(j%2===0)quad(dark,p(a,.39,.086),p(a+.012,.39,.086),p(a+.012,.04,.086),p(a,.04,.086),.06,.35)
        if(dir===1)quad(stone,A,B,p(b,0,-depth),p(a,0,-depth),1,depth)
      }
      for(const s of [-1,1]) {
        box(trim,side,s*(r+.23),0,.08,.46,y,.5)
        box(trim,side,s*(r+.18),y-.31,.12,.79,.33,.74)
      }
      box(trim,side,0,height+.42,.21,w+.81,.24,.45)
    }
  }

  // Timber observatory, windbreak and surveying instruments high over the courtyard.
  function platform(F){
    const n=16,h=52
    lathe(trim,F,n,[[9,h-2.2],[10.65,h-.84],[10.65,h-.49],[10.25,h-.48]])
    lathe(oak,F,n,[[10.25,h-.49],[10.25,h],[0,h]])
    for(let i=0;i<32;i++){
      const a=i*tau/32,b=(i+1)*tau/32
      const A=F.child(10*sin(a),10*cos(a),a)
      const x=F.p(10*sin(a),h+1,10*cos(a)),y=F.p(10*sin(b),h+1,10*cos(b))
      rod(oak,x,y,.101,.101,6)
      rod(gold,A.p(0,h,0),x,.06,.06,6)
      for(const j of [1,2,3]){
        const B=x.map((o,i)=>o+(y[i]-o)*j*.25)
        rod(oak,B,[B[0],Y+h,B[2]],.05,.045,4)
      }
      if(i%4!==2)continue
      box(oak,A,0,h,0,.54,7,.54)
      for(const dir of [-1,1]){
        rod(oak,A.p(0,h+4.16,0),A.p(dir*2.27,h+6.85,-.97),.18,.21,6)
        rod(oak,A.p(0,h-1.05,0),A.p(dir*1.27,h-3.6,-1.48),.21,.27,6)
      }
      for(const j of [h+.26,h+4.7,h+6.2])box(gold,A,0,j,0,.67,.11,.66)
      box(oak,A,0,h+6.37,0,.94,.5,.94)
      box(glass,A,0,h+3.2,-.41,.24,.47,.26)
      for(const j of [h+3.16,h+3.67])box(gold,A,0,j,-.4,.33,.05,.38)
    }
    // Timber lining under the outer cornice and the steep, double-break roof.
    lathe(oak,F,16,[[0,58.8],[11.9,58.8],[11.9,59.41]])
    lathe(trim,F,16,[[11.9,58.86],[12.14,59.02],[12.14,59.3],[11.88,59.36]])
    const profile=[[12.2,59.3],[10,61.12],[7.1,64.5],[4.1,68.94],[3.54,69.1]]
    slateCone(F,16,profile,true)
    seams(F,16,profile,true)
    lathe(stone,F,12,[[3.59,68.92],[3.59,72.2]])
    lathe(gold,F,12,[[3.59,69],[3.77,69.14],[3.77,69.34],[3.5,69.42]])
    for(let i=0;i<12;i++){
      const a=i*tau/12
      window(F.child(3.47*sin(a),3.47*cos(a),a),0,69.57,.97,2.35,false,true)
    }
    hat(F,72.2,4.3,14.1,12)
    // A brass compass rose inlaid into the plank floor.
    for(const r of [2.62,3.53,3.75,6.75,8.44])lathe(gold,F,80,[[r,h+.011],[r-.065,h+.011]])
    for(let i=0;i<32;i++){
      const a=i*tau/32, P=F.child(0,0,a).p
      tri(gold,P(-.07,h+.014,3.77),P(0,h+.014,i%4===0?6.62:4.15),P(.07,h+.014,3.77))
      if(i%2===0)tri(gold,P(-.18,h+.014,1),P(0,h+.014,i%4===0?3.28:2.48),P(.18,h+.014,1))
    }
    const astro=F.child(0,0)
    lathe(trim,astro,12,[[.81,h],[.81,h+.2],[.47,h+.34],[.35,h+1.11],[.65,h+1.23],[0,h+1.23]])
    lathe(gold,astro,16,[[0,h+2.08],[.29,h+2.24],[.36,h+2.46],[.29,h+2.68],[0,h+2.84]])
    for(const [r,az,el] of [[1.18,.5,0],[1.13,1.1,.9],[1.06,.13,1.48],[.92,2.18,-1.03],[.81,-1.3,.22]]){
      const frameAt=astro.child(0,0,az)
      const p=t=>frameAt.p(cos(t)*r,h+2.46+sin(t)*cos(el)*r,r*sin(el)*sin(t))
      for(let i=0;i<40;i++)rod(gold,p(i*tau/40),p((i+1)*tau/40),.032,.032,6)
    }
    const referenceScope=weatheredInstruments(T)
    for(const [x,z,a] of [[-5.7,4.13,-.32],[6.75,2,1.47],[-3,-6.33,-2.65]]){
      const scope=F.child(x,z,a)
      const {gold,brass,steel,sable,lens}=referenceScope
      const p=(t,u=0,v=0)=>scope.p(u,h+1.55+.23*t+v,t-.23*v)
      for(let i=0;i<3;i++){
        const leg=scope.child(0,0,i*tau/3)
        const foot=y=>leg.p(0,h+y,.74*(1-y/1.35))
        rod(oak,foot(0),foot(1.35),.052,.088)
        for(const y of [.005,.47,1.03]){
          const r=.066+.025*y
          rod(brass,foot(y),foot(y+.108),r,r+.003,12)
          rod(gold,foot(y+.082),foot(y+.096),r+.008)
          rod(steel,leg.p(-r-.013,h+y+.045,.74*(1-(y+.045)/1.35)),leg.p(r+.013,h+y+.045,.74*(1-(y+.045)/1.35)),.02)
        }
        rod(steel,foot(.54),scope.p(0,h+.707,0),.022)
      }
      lathe(brass,scope,20,[[0,h+.67],[.058,h+.67],[.058,h+1.17],[.26,h+1.21],[.23,h+1.27],[.19,h+1.45]])
      rod(sable,p(-.79),p(.31),.1,.154,24)
      rod(brass,p(.31),p(1.64),.154,.21,24)
      rod(brass,p(-1.12),p(-.79),.066,.096,16)
      rod(sable,p(-1.154),p(-1.049),.086,.086,16)
      rod(lens,p(-1.168),p(-1.154),0,.061,16)
      rod(steel,p(1.4),p(1.632),.216,.229,24)
      for(const t of [-.92,-.8,-.3,.265,.45,1.39,1.56]){
        const r=.161+t*.046
        rod(gold,p(t),p(t+.092),r,r,24)
        rod(brass,p(t+.065),p(t+.081),r+.006,r+.006,24)
      }
      rod(sable,p(1.638),p(1.655),.226,.192,24)
      rod(lens,p(1.65),p(1.674),.191,0,24)
      for(const s of [-1,1]){
        const ax=(x,t=0,r=0)=>p(r*cos(t),s*x,r*sin(t))
        rod(brass,p(0,0,-.323),ax(.191),.049)
        rod(brass,ax(.13),ax(.202),.159,.159,24)
        rod(gold,ax(.201),ax(.222),.147,.147,24)
        rod(steel,ax(.219),ax(.265),.056,.056,6)
        rod(brass,ax(.264),ax(.27),.035,0)
        for(let i=0;i<40;i++){
          const t=tau*i/40
          rod(sable,ax(.223,t,.142),ax(.223,t,i%5?.125:.095),.004,.004,4)
        }
      }
      for(const t of [-.41,.29])rod(brass,p(t,0,.114),p(t,0,.247),.028)
      rod(sable,p(-.68,0,.25),p(.57,0,.25),.049,.064,14)
      rod(gold,p(.49,0,.25),p(.58,0,.25),.074,.074,14)
      rod(lens,p(.58,0,.25),p(.588,0,.25),.06,0,14)
    }
  }
  platform(observatory)

  function cloister(x,z,n,angle){
    const F=frame(x,z,angle),length=n*5
    for(const side of [-1,1]){
      const L=F.child(0,side*1.62)
      for(let j=0;j<=n;j++){
        const x=j*5-length*.5,C=L.child(x,0)
        box(stone,C,0,-.1,0,.92,4.54,.88)
        box(trim,C,0,.01,0,1.08,.59,1.03)
        const w=C.p(0,0)
        rect(w[0],w[2],1,1)
        if(j<n)arcade(C.child(2.5,0),4.11,4.26,.86)
        if(j%2===1){
          const s=side
          box(gold,C,0,2.42,s*.56,.18,.08,.42)
          box(glass,C,0,2.47,s*.69,.23,.46,.24)
          lathe(gold,C.child(0,s*.69),6,[[.25,2.93],[0,3.15]])
          lathe(trim,C.child(0,s*.42),4,[[.59,4.77],[.45,5.43],[.62,5.48],[0,7.73]])
        }
      }
      box(stone,L,0,4.26,0,length+1,.63,.86)
    }
    box(oak,F,0,4.74,0,length+1,.17,4.35)
    gable(F.child(0,0,PI/2),4.91,4.1,length+1,2.56)
  }
  box(stone,frame(47,10),0,-.24,0,23,.31,43)
  cloister(48,26,5,0)
  fountain({scene,THREE:T,circle,materials,updates},47,7,false)

  // The dark recess, dressed-stone reveal and glazed lights sit on separate planes.
  function lancet(m,F,x,y,z,w,h){
    const p=F.p, r=w*.5,shoulder=y+h-Math.min(w*.82,h*.45),H=y+h
    face(m,F,x,y,z,w,shoulder-y)
    const a=p(x-r,shoulder,z),b=p(x+r,shoulder,z),c=p(x+.71*r,(H+shoulder)*.5,z)
    const d=p(x,H,z),e=p(x-.71*r,(H+shoulder)*.5,z)
    tri(m,a,b,c);tri(m,a,c,e);tri(m,e,c,d)
  }
  // Raised labels and splayed reveals. The inner chamfer falls back towards
  // the glass, leaving a narrow self-shadow around each opening.
  function stoneArch(F,x,y,w,h,s){
    const r=w*.5,shoulder=y+h-Math.min(w*.82,h*.45)
    const A=(t,d)=>{
      const top=y+h+t
      return [[-r-t,y],[-r-t,shoulder],[-.71*(r+t),(top+shoulder)*.5],[0,top],[.71*(r+t),(top+shoulder)*.5],[r+t,shoulder],[r+t,y]].map(([u,H])=>F.p(x+u,H,d))
    }
    const outside=A(s*1.46,.027),centre=A(s*.58,.31),inside=A(s*.14,.12)
    for(let j=0;j<6;j++){
      const m=j===0||j===5?stone:trim
      const length=j===0||j===5?shoulder-y:r
      quad(m,outside[j],centre[j],centre[j+1],outside[j+1],s*1.5,length)
      quad(dark,centre[j],inside[j],inside[j+1],centre[j+1],s,length)
    }
  }
  function window(F,x,y,w,h,paired=false,high=false){
    const s=Math.min(.19,w*.126)
    if(w>1.1)stoneArch(F,x,y,w,h,s)
    else lancet(trim,F,x,y-.1,.045,w+s*2.6,h+s*2.3)
    lancet(shadow,F,x,y,.112,w+s,h+s*.67)
    const light=lantern,lit=rand()<(high?.56:.31)
    if(lit){
      const offset=.43, width=1.68*w+.73,base=y-h*.73,upper=y+h*1.75
      quad(spill,F.p(x-width,base,offset),F.p(x+width,base,offset),
        F.p(x+width,upper,offset),F.p(x-width,upper,offset),1,1)
    }
    if(paired){
      for(const k of [-1,1]){
        const xx=x+k*w*.238
        lancet(light,F,xx,y+s,.17,w*.387,h-w*.45)
        face(oak,F,xx,y+h*.35,.24,w*.40,.09)
        if(high)face(oak,F,xx,y+h*.64,.24,w*.32,.073)
      }
      face(trim,F,x,y,.226,.088,h-w*.49)
      if(high&&w>1.2){
        const v=y+h-.41*w
        ring(light,F,x,v,.182,w*.108,w*.108,8)
        ring(trim,F,x,v,.214,w*.146,w*.038,8)
      }else lancet(light,F,x,y+h-.54*w,.18,.22*w,.41*w)
    }else{
      lancet(light,F,x,y+s,.174,w-s,h-s*1.6)
      if(w>.72)face(dark,F,x,y+s,.24,.09,h-.5*w)
      if(w>.89)face(dark,F,x,y+h*.42,.24,w,.094)
    }
    glaze(F,x,y,w,h,lit)
    if(w>1.15){
      box(trim,F,x,y-.14,.135,w+.52,.15,.43)
      stainWall(F,x,y-.11,w,Math.min(h*.78,y-.08))
      if(high){
        for(const k of [-1,1]){
          const u=x+k*(w*.42+.13)
          const profile=[[.135,y-.55],[.159,y-.43],[.118,y-.36],[.181,y-.24],[.191,y-.137]]
          lathe(trim,F.child(u,.104),5,profile)
        }
        box(dark,F,x,y-.182,.21,w+.26,.047,.158)
      }
    }
  }
  function chimney(F,y,w,h){
    box(stone,F,0,y,0,w,h,w*.72)
    box(trim,F,0,y+h-.88,0,w+.2,.15,w*.72+.18)
    box(trim,F,0,y+h-.35,0,w+.38,.35,w*.72+.35)
    for(let i=-1;i<=1;i+=2){
      box(dark,F,w*i*.27,y+h,0,w*.33,.55,w*.33)
      box(trim,F,w*i*.27,y+h+.49,0,w*.36,.2,w*.36)
      const P=F.child(w*i*.27,0)
      const height=i===1?1.91:1.23
      lathe(stone,P,8,[[.32,y+h+.69],[.27,y+h+height-.18],[.34,y+h+height-.16],[.34,y+h+height],[.21,y+h+height]])
      lathe(shadow,P,8,[[.222,y+h+height-.011],[0,y+h+height-.011]])
      if(i===1)chimneys.push(P.p(0,y+h+height,0))
    }
  }
  function dormer(F,y,w,h){
    // A gabled stone cheek set back into the slate.
    const D=w*1.52
    const B=F.child(0,-D/2)
    box(stone,B,0,y,0,w,h,D)
    gable(B,y+h,w,D,.72*w)
    window(F,0,y+.2,w*.55,h*.84)
    finial(F,y+h+.72*w+.45,.47)
  }
  function embellishWing(F,w,d,h,cap){
    const bays=Math.max(3,Math.round(d/4.45))
    const spacing=d/bays
    const floors=Math.round(h/5.9),step=h/floors
    for(const dir of [-1,1]){
      const side=F.child(dir*w/2,0,dir*PI/2)
      const end=F.child(0,dir*d/2,dir===1?0:PI)
      for(let j=1;j<floors;j++){
        const y=j*step
        if(d!==72||j!==1)box(trim,side,0,y,0,d+.1,.22,.34)
        box(trim,end,0,y,0,w+.1,.22,.34)
      }
      for(let i=0;i<bays;i++){
        const x=(i+.5)*spacing-d*.5
        if(Math.abs(x)<4.4&&F.z===-22&&d===72)continue
        for(let j=0;j<floors;j++){
          if(d===72&&Math.abs(x-22.5*dir)<4&&j===0)continue
          const y=j*step+.99
          const tall=j===floors-1
          window(side,x,y,tall?1.95:1.5,step*(tall?.71:.62),true,tall)
        }
        if(i%2===0&&i>0&&i<bays-1){
          const boss=side.child(x,-1.4)
          dormer(boss,h+cap*.14,1.8,2.12)
        }
      }
      for(let i=1;i<bays;i++){
        const x=i*spacing-d*.5
        if(Math.abs(x)<4.4&&F.z===-22&&d===72)continue
        if(d===72&&Math.abs(x-22.5*dir)<4)continue
        box(stone,side,x,-.4,.12,.78,h+.9,.67)
        box(stone,side,x,-.4,.54,1.08,h*.46+.4,.63)
        box(trim,side,x,h*.46,.54,1.19,.22,.81)
        box(trim,side,x,h-.6,.17,1.1,.47,.95)
        // Ogee drip caps and stone fillets catch grazing moonlight along
        // the piers. A lead collector drains each second roof valley.
        const sill=h*.46
        for(const k of [-1,1]){
          const column=side.child(x+k*.28,.438)
          lathe(trim,column,5,[[.168,sill+.22],[.14,sill+.59],[.078,sill+.92],
            [.078,h-2.51],[.137,h-2.42],[.163,h-2.17]])
        }
        if(i%2===1){
          const edge=side.child(x-.495,.431)
          lathe(patina,edge,7,[[.124,sill+.24],[.091,sill+.31],[.092,h-1.23],
            [.144,h-1.14],[.249,h-.94],[.251,h-.82],[.185,h-.74],[.179,h-.46]])
          const pipe=side.child(x-.46,.92)
          lathe(patina,pipe,7,[[.143,.16],[.111,.42],[.098,sill-.11],[.134,sill+.08]])
          rod(patina,edge.p(0,sill+.34,.01),pipe.p(0,sill+.029,0),.123,.126,6)
          for(let level=1.48;level<h-1.3;level+=3.03){
            const metal=level>sill?edge:pipe
            lathe(lead,metal,7,[[.093,level],[.134,level+.032],[.134,level+.114],[.093,level+.152]])
          }
        }
        if(i%2===0){
          const turret=side.child(x,.48)
          pinnacle(turret,h-.21,.68,3.92)
          box(stone,turret,0,h-1.97,.04,.84,1.82,.75)
          box(trim,turret,0,h-1.76,.13,.92,.19,.77)
          lancet(shadow,turret,0,h-1.46,.46,.34,1.03)
          // Sloping tops throw the buttress shadow across the next bay.
          for(let k=0;k<3;k++){
            box(trim,turret,0,h*.46+k*.24,.08-k*.065,1.02-k*.08,.24,.74-k*.13)
          }
        }
      }
      for(let j=0;j<floors;j++)for(const shift of [-1,0,1]){
        if(d===16&&h===54&&j>=floors-3)continue
        window(end,w*.26*shift,j*step+1.2,w*.126,step*.61,true,j===floors-1)
      }
      for(const shift of [-1,0,1])window(end,w*.17*shift,h+.6,1.2,cap*(shift?.35:.66))
      finial(end,h+cap+.38,.74)
    }
    for(let j=-d*.5+6;j<d*.5-4;j+=13.73)chimney(F.child(w*.185,j),h+.14*cap,1.87,cap*.84+rand()*2)
  }
  function embellishTower(F,r,h,cap,y,n){
    const d=r*cos(PI/n),bay=2*r*sin(PI/n)
    const tiers=Math.max(2,Math.round((h-y)/5.81)),step=(h-y)/tiers
    for(let k=1;k<tiers;k++){
      if(k%2===0 && k!==tiers-1)continue
      const level=y+step*k
      lathe(trim,F,n,[[r,level-.36],[r+.24,level-.10],[r+.24,level+.1],[r,level+.12]])
    }
    // Deeply projecting eaves and a continuous machicolated cornice.
    if(r>4){
      lathe(stone,F,n,[[r,h-2.4],[r+.46,h-2],[r+.46,h-.62]])
      lathe(trim,F,n,[[r,h-2.41],[r+.51,h-2.05],[r+.51,h-1.87],[r+.46,h-1.87]])
    }
    for(let i=0;i<n;i++){
      const a=tau*i/n
      const B=F.child(d*sin(a),d*cos(a),a)
      if(r>4)for(const s of [-1,1])box(trim,B,s*bay*.25,h-1.88,.44,.27,1,.48)
      for(let k=0;k<tiers;k++){
        if(r>10&&k===0&&(i<2||i===n-1))continue
        const high=k===tiers-1
        if(!high&&(k+i)%2!==0)continue
        const base=y+step*k+(high?.36:1.4)
        const height=step*(high?(r>4?.53:.66):.58)
        const w=Math.min(Math.max(bay*.47,.57),1.34)
        window(B,0,base,w,height,high&&w>1.15,high)
      }
      if(r>=6&&i%3===0&&!(r>10&&(i===0||i===n-1))){
        box(stone,B,bay*.5,-.35,.15,.8,h-2,.91)
        box(trim,B,bay*.5,h-2.75,.15,1,.56,1.16)
        const pier=B.child(bay*.5,.47)
        for(let j=0;j<tiers-1;j++){
          const v=y+step*(j+1)
          box(trim,pier,0,v-.12,.05,.96,.27,.65)
          box(trim,pier,0,v+.16,-.04,.9,.11,.58)
          if(j%2===0)lancet(dark,pier,0,v+.54,.16,.34,step*.54)
        }
        if(h>29){
          lathe(trim,pier,6,[[.19,h-3.36],[.64,h-2.31],[.59,h-.62]])
          pinnacle(pier,h-.55,.48,3.84)
        }
      }
      if(cap>13&&i%Math.max(3,Math.floor(n/5))===0&&F.x!==47){
        const stud=F.child(r*1.04*sin(a),r*1.04*cos(a),a)
        const w=r>8?1.75:1.08
        const h0=r>8?4.55:2.8
        lathe(stone,stud,8,[[w*.73,h],[w*.73,h+h0]])
        window(stud.child(0,.68*w),0,h+.6,w*.61,h0*.63,false,true)
        hat(stud,h+h0,w*.94,h0*1.31,8)
      }
    }
    if(cap>14){
      for(const t of [.325,.63,.87]){
        const rr=r*1.18*(.59-(t-.32)/.55*.50)
        lathe(lead,F,n,[[rr,h+cap*t-.27],[rr+.13,h+cap*t-.25],[rr+.13,h+cap*t],[rr-.12,h+cap*t+.25]])
      }
    }
  }

  // Smoke across the slate roofs. Every strip of quads is anchored to an
  // actual flue and is advected downwind as it grows and loses density.
  function smoke(){
    const pos=[],uv=[],timing=[],indices=[]
    const count=32
    for(const [key,scale] of [[2,1.24],[8,1],[13,.91],[17,.62],[19,.95],[24,.64],[25,.85],[26,1.26]]){
      const source=chimneys[key]
      if(!source)continue
      for(let j=0;j<count;j++){
        const k=pos.length/3
        for(let i=0;i<4;i++){
          pos.push(...source)
          timing.push((j+.5)/count,key,scale)
          uv.push(i===1||i===2?1:-1,i>1?1:-1)
        }
        indices.push(k,k+1,k+2,k,k+2,k+3)
      }
    }
    const plume=new T.BufferGeometry()
    plume.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    plume.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    plume.setAttribute('timing',new T.Float32BufferAttribute(timing,3))
    plume.setIndex(indices)
    const material=new T.ShaderMaterial({
      uniforms:{clock:{value:0},lowLight:{value:0}},
      depthWrite:false,transparent:true,
      vertexShader:`
        uniform float clock;
        attribute vec3 timing;
        varying vec2 disc;
        varying float energy,spin,scale;
        void main(){
          float i=timing.y;
          float t=fract(timing.x+i*.23+clock*(.082+.011*sin(i*19.)));
          scale=timing.z;
          float rise=t*scale;
          float eddy=.41*sin(t*8.+i+clock*.9)+.28*cos(t*13.+clock*.51);
          float stretch=rise*rise*32.;
          vec3 offset=vec3(stretch*.92+eddy*rise*2.1,
                           rise*(19.-t*6.)+eddy*rise*1.15,
                           stretch*.27+sin(16.*t+i*1.7-clock*.95)*rise*1.29);
          vec4 mv=modelViewMatrix*vec4(position+offset,1.);
          float growth=(.41+rise*6.3)*(.9+.18*sin(timing.x*216.+i));
          mv.xy+=uv*growth;
          gl_Position=projectionMatrix*mv;
          disc=uv;
          energy=(1.-smoothstep(.01,1.,t))*.187*smoothstep(.0,.06,t)*smoothstep(2.8,15.,-mv.z);
          spin=timing.x*117.+i+clock*.24;
        }`,
      fragmentShader:`
        uniform float lowLight;
        varying vec2 disc;
        varying float energy,spin,scale;
        float hash(vec2 p){
          vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
          q+=dot(q,q.yzx+33.33);
          return fract((q.x+q.y)*q.z);
        }
        float noise2d(vec2 p){
          vec2 t=fract(p),i=floor(p);
          t=t*t*(3.-2.*t);
          return mix(mix(hash(i),hash(i+vec2(1.,0.)),t.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),t.x),t.y);
        }
        void main(){
          vec2 q=disc*mat2(cos(spin),sin(spin),-sin(spin),cos(spin));
          float g=noise2d(q*3.+spin*.15)*.68+noise2d(q*6.9)*.24+noise2d(q*16.7)*.08;
          float veil=1.-smoothstep(.0,.73+.39*g,length(disc));
          vec3 smoke=mix(vec3(.64,.561,.51),vec3(.104,.134,.19),lowLight);
          gl_FragColor=vec4(smoke*(.63+g*.71+disc.y*.19),veil*energy*(.08+1.54*g));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })
    const mesh=new T.Mesh(plume,material)
    mesh.name='Highland wind · chimney smoke'
    mesh.frustumCulled=false
    scene.add(mesh)
    updates.push(t=>{
      material.uniforms.clock.value=t
      material.uniforms.lowLight.value=scene.fog?.color?.r<.1?1:0
    })
  }
  smoke()

  // Thin water on exposed slate picks up the colour of the sky at
  // grazing angles. Reuse the same moisture and lichen fields as the
  // underlying masonry so that the wet streaks follow the actual stains.
  const rainSlate=roof.clone()
  rainSlate.name='Rain-darkened Welsh slate'
  rainSlate.customProgramCacheKey=()=> 'wet-castle-slate'
  rainSlate.onBeforeCompile=(s,renderer)=>{
    roof.onBeforeCompile(s,renderer)
    s.fragmentShader=s.fragmentShader
      .replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        #ifdef WEATHER_SLATE
          float slateSheen=smoothstep(.17,.82,moisture*.67+runoff*.49+stain*.28)*(1.-coat*.86);
          roughnessFactor=mix(roughnessFactor,.245,slateSheen*.83);
          diffuseColor.rgb*=1.-slateSheen*.237;
        #endif
      `)
      .replace('#include <opaque_fragment>',`
        #if defined(WEATHER_SLATE) && defined(USE_FOG)
          vec3 reflectedSky=reflect(-normalize(vViewPosition),normal)*mat3(viewMatrix);
          float fresnel=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
          float skyWeight=smoothstep(-.1,.62,reflectedSky.y);
          outgoingLight+=fogColor*skyWeight*(.018+.36*fresnel)*(.27+.73*slateSheen);
        #endif
        #include <opaque_fragment>
      `)
  }
  function flush(parent){
    for(const [material,B] of batches){
      const geometry=new T.BufferGeometry()
      geometry.setAttribute('position',new T.Float32BufferAttribute(B.p,3))
      geometry.setAttribute('uv',new T.Float32BufferAttribute(B.uv,2))
      if(material===lantern){
        if(casements.length*3!==B.p.length*4)throw Error('Mismatched glazing attributes')
        geometry.setAttribute('panel',new T.Float32BufferAttribute(casements,4))
      }
      geometry.computeVertexNormals()
      const mesh=new T.Mesh(geometry,material===roof?rainSlate:material)
      mesh.name='Castle · '+(material.name||'Masonry')
      mesh.castShadow=mesh.receiveShadow=material!==glass&&material!==spill&&material!==lantern&&material!==runoff
      parent.add(mesh)
    }
    batches=new Map()
  }
  flush(scene)
  const group=new T.Group()
  group.name='Grand Staircase · Portrait Gallery'
  scene.add(group)
  staircase({T,scene,updates,floors,barriers,materials,frame,box,rod,lathe,quad,tri,arcade,lancet,ring,clockface,group,flush,motion})
  flush(group)
}
