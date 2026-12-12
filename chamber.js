import {Reflector} from 'three/addons/objects/Reflector.js'

// The deep cistern. Geometry, light and the reflected image all live in the
// same local frame so the chamber can be moved with its enclosing group.
export function build({scene,THREE:T,rect,circle,materials,updates}){
  const {PI,sin,cos,hypot,min,max}=Math,tau=2*PI
  const v=(x,y,z)=>new T.Vector3(x,y,z)
  const time={value:0}
  let seed=198402
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const root=new T.Group()
  root.name='Chamber of Secrets · the drowned archive';scene.add(root)
  // The green light is bounced from the wells and caught by wet surfaces.
  // Repeated lamps on the pillars use the nearest bay in object space.
  const stone=new T.ShaderMaterial({
    uniforms:{blocks:{value:materials.stone.map},relief:{value:materials.stone.bumpMap},t:time},
    side:T.DoubleSide,
    vertexShader:`
      attribute vec4 pigment;
      varying vec4 finish;
      varying vec3 site,faceNormal,eye;
      void main(){
        site=position;faceNormal=normal;finish=pigment;
        eye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D blocks,relief;
      uniform float t;
      varying vec4 finish;varying vec3 site,faceNormal,eye;
      vec3 N,V;
      vec3 lamp(vec3 L,vec3 light,float gloss){
        vec3 delta=L-site;
        float d=dot(delta,delta);
        vec3 f=normalize(delta);
        float lambert=max(.0,dot(f,N));
        float shine=pow(max(dot(N,normalize(f+V)),0.),gloss);
        return light*(lambert+.072+shine*(.63+gloss*.01))/(d+1.36);
      }
      void main(){
        V=normalize(eye-site);N=normalize(faceNormal);
        if(dot(N,V)<0.)N=-N;
        vec3 ab=abs(N);
        vec2 tile=ab.y>max(ab.x,ab.z)?site.xz:(ab.x>ab.z?site.zy:site.xy);
        vec2 uv=tile*.137;
        vec2 p=vec2(site.x+site.z*.81,site.y*.35+site.z*.33);
        float dirt=texture2D(blocks,p*.071).r;
        vec3 mineral=texture2D(blocks,uv).rgb;
        float masonry=step(.5,finish.a);
        float wear=mix(.48+.76*dirt,.29+1.24*mineral.g,masonry);
        float green=texture2D(relief,p*vec2(.39,.08)).r;
        float h=texture2D(relief,uv*mix(2.47,1.,masonry)).r;
        vec3 a=dFdx(site),b=dFdy(site);
        vec3 tangent=cross(b,N),bitangent=cross(N,a);
        float denom=dot(a,tangent);
        vec3 dent=tangent*dFdx(h)+bitangent*dFdy(h);
        N=normalize(N-.023*sign(denom)*dent/max(.00025,abs(denom)));
        float wet=.7+.3*cos(site.y*1.54+green*5.);
        float gloss=19.+wet*36.;
        float tunnel=smoothstep(22.,25.,site.z);
        vec3 glow=vec3(.058,.112,.111)*(.78+N.y*.29);
        float z=clamp(round((site.z-2.)/9.)*9.+2.,-16.,20.);
        vec3 mint=vec3(1.55,6.9,5.41)*(.93+.07*sin(z*8.+t*1.68));
        vec3 fire=vec3(5.7,2.7,1.04)*(.9+.1*sin(t*7.+z));
        for(int i=0;i<2;i++){
          float s=i==0?-1.:1.;
          glow+=lamp(vec3(s*5.48,2.3,z+1.08),mint,gloss);
          glow+=lamp(vec3(s*6.48,10.44,z-2.85),vec3(.74,2.41,2.86),gloss);
          glow+=lamp(vec3(s*2.18,2.57,28.5),fire,gloss);
          glow+=lamp(vec3(s*4.56,5.5,-24.),vec3(2.75,8.72,6.3),gloss);
          glow+=lamp(vec3(s*3.35,14.,-26.25),vec3(5.,5.1,3.26),gloss);
        }
        glow+=lamp(vec3(0.,9.6,-23.35),vec3(5.41,8.36,5.64),gloss);
        glow+=lamp(eye+vec3(.4,.4,.12),vec3(.77,1.36,1.06),gloss);
        float ripple=sin(site.x*1.9+site.z*1.34+t*1.3+sin(p.y*4.-t))
                     +sin(site.y*2.7+site.x*1.32+site.z*.5+t);
        glow+=vec3(.0,.114,.082)*pow(.5+.25*ripple,5.)*(1.-smoothstep(1.,7.,site.y));
        float moss=smoothstep(.53,.82,green)*(1.-smoothstep(0.,9.,site.y));
        vec3 c=finish.rgb*wear*glow*mix(vec3(1.),vec3(.47,.77,.48),moss);
        c*=mix(.39,1.,smoothstep(-.28,.62,site.y));
        if(finish.a<0.)c=finish.rgb*(.91+.09*sin(t*4.+site.z));
        float fog=1.-exp(-.0105*length(eye-site));
        gl_FragColor=vec4(mix(c,vec3(.009,.044,.041),fog),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const brick=[.273,.346,.319,1],rock=[.329,.37,.339,0],jade=[.154,.26,.202,0]
  const basalt=[.098,.132,.122,1],onyx=[.027,.044,.044,0],gilt=[.683,.418,.144,0]
  const face=[.488,.493,.382,0], chalk=[.654,.624,.493,0]
  const emerald=[.146,2.06,1.16,-1],lamp=[4.8,2.12,.4,-1]
  const positions=[],normals=[],tones=[],indices=[]
  const tmp=new T.Object3D(),P=v(),N=v(),normal=new T.Matrix3()
  function put(col,g,x=0,y=0,z=0,w=1,h=1,d=1,a=0,b=0,c=0){
    tmp.position.set(x,y,z);tmp.scale.set(w,h,d)
    if(a?.isQuaternion)tmp.quaternion.copy(a)
    else tmp.rotation.set(a,b,c)
    tmp.updateMatrix()
    normal.getNormalMatrix(tmp.matrix)
    const {position:p,normal:n}=g.attributes,base=positions.length/3
    for(let i=0;i<p.count;i++){
      P.fromBufferAttribute(p,i).applyMatrix4(tmp.matrix)
      N.fromBufferAttribute(n,i).applyNormalMatrix(normal)
      positions.push(P.x,P.y,P.z);normals.push(N.x,N.y,N.z)
      tones.push(...col)
    }
    if(g.index)for(const k of g.index.array)indices.push(k+base)
    else for(let k=0;k<p.count;k++)indices.push(k+base)
  }
  const cube=new T.BoxGeometry(),oct=new T.CylinderGeometry(1,1,1,12)
  const ico=new T.IcosahedronGeometry(1,1),orb=new T.SphereGeometry(1,12,10)
  const gem=new T.IcosahedronGeometry(1,0),ring=new T.TorusGeometry(1,.039,6,60)
  const box=(col,...p)=>put(col,cube,...p)
  const ball=(col,...p)=>put(col,orb,...p)
  const cyl=(col,x,y,z,r,h)=>put(col,oct,x,y,z,r,h,r)
  function horn(col,A,B,r,R,n=7){
    const D=B.clone().sub(A),C=A.clone().lerp(B,.5)
    const g=new T.CylinderGeometry(R,r,D.length(),n)
    put(col,g,C.x,C.y,C.z,1,1,1,new T.Quaternion().setFromUnitVectors(v(0,1,0),D.normalize()))
  }
  function curve(col,pts,r,n=22,q=7){
    const path=new T.CatmullRomCurve3(pts)
    put(col,new T.TubeGeometry(path,n,r,q,false))
    return path
  }
  // Broken courses of the causeway. Narrow round pilasters mark the edges,
  // leaving both of the perimeter paths accessible from either end.
  box(basalt,0,-1.33,0,24,.5,70)
  for(const side of [-1,1]){
    box(brick,12.27*side,8.97,0,.78,20.3,70.16)
    box(brick,10.59*side,-.58,0,3.12,1.1,70)
    box(brick,5.72*side,-.54,29.13,6.92,1.08,11.9)
    box(brick,5.72*side,-.54,-29,6.92,1.08,12.6)
    rect(side*5.77,.15,6.67,45.6)
  }
  box(brick,0,9,-35.18,24.2,20,.54)
  box(brick,0,9,35.19,24.2,20,.52)
  box(basalt,0,-.66,0,4.97,1.08,70)
  for(let j=0;j<51;j++){
    const z=-34.3+j*1.37
    const shift=rnd()*.33-.165
    for(const side of [-1,1]){
      const w=2.+side*shift
      box(j%5===1?jade:brick,side*(2.-.5*w),-.116,z,w-.026,.225+rnd()*.028,1.349,rnd()*.014)
      box(j%4===0?rock:basalt,side*2.22,-.06,z,.391,.207,1.347)
      if(j%3===0)box(gilt,side*2.235,.048,z,.051,.019,1.33)
    }
  }
  // Elliptical voussoirs. The transverse tunnel narrows at the entrance.
  function vault(z,depth,r,H,base,n,m,thick,gap=.018){
    const q=i=>v(r*cos(PI*i/n),base+H*sin(PI*i/n),z)
    for(let j=0;j<n;j++){
      const a=q(j),b=q(j+1),d=b.clone().sub(a),c=a.clone().lerp(b,.5)
      box(m,c.x,c.y,z,d.length()+gap,thick,depth,0,0,Math.atan2(d.y,d.x))
    }
  }
  vault(0,70.11,12.11,6.34,12.79,40,brick,.65,.14)
  for(let j=0;j<7;j++){
    const z=-25.01+j*8.28
    vault(z,1.09,11.72,6.29,12.5,29,rock,.83,-.016)
    for(const side of [-1,1])box(basalt,11.64*side,6,z,.84,13,1.3)
  }
  for(const side of [-1,1]){
    box(brick,7.64*side,8.89,29.67,8.63,20.,10.7)
    rect(7.65*side,29.67,8.63,10.7)
  }
  vault(29.67,10.78,3.42,3.54,2.41,27,brick,.72,.127)
  for(let i=0;i<5;i++){
    const z=24.43+i*2.53
    vault(z,.55,3.16,3.59,2.18,23,jade,.43,-.016)
    for(const side of [-1,1])box(rock,side*3.1,1.09,z,.54,2.35,.68)
  }
  for(const side of [-1,1]){
    const x=2.75*side
    box(gilt,x,2.12,28.5,.66,.08,.26)
    cyl(gilt,2.49*side,2.32,28.5,.18,.21)
    ball(lamp,2.49*side,2.64,28.5,.132,.34,.132)
  }
  // Braided bronze inlays lead out of the tunnel. In the nave, the same
  // motif opens into the interlocking marks in the pavement.
  for(const side of [-1,1]){
    for(const f of [0,PI]){
      const p=[]
      for(let i=0;i<=30;i++)p.push(v(3.163*side,1.43+.24*sin(i*.83+f),24.47+i*.335))
      curve(gilt,p,.047,65,6)
    }
  }
  for(const z of [-21.44,-4.69,11.53,23.87]){
    cyl(basalt,0,.078,z,.684,.136)
    for(const r of [.54,.394])put(gilt,ring,0,.147,z,r,r,r,-PI/2)
    for(let j=0;j<6;j++){
      const t=j*tau/6
      const p=(a,r)=>v(r*sin(a),.149,z+r*cos(a))
      curve(gilt,[p(t,.19),p(t+.4,.264),p(t+.17,.38)],.031,6,5)
    }
    put(emerald,gem,0,.148,z,.087,.018,.10)
  }
  // A cast bronze iris set into the blind wall by the exit.
  cyl(rock,0,.12,34.16,1.94,.31)
  for(const r of [2.37,2.02,1.89,.69])put(gilt,ring,0,2.44,34.68,r,r,r)
  for(let i=0;i<8;i++){
    const t=tau*i/8
    const p=(r,a)=>v(r*cos(a),2.44+r*sin(a),34.58)
    curve(jade,[p(.6,t),p(1.31,t-.38),p(1.91,t)],.129,10,6)
    ball(emerald,...p(2.2,t).toArray(),.073,.072,.06)
  }
  // Each column carries a carved water snake that coils up from the pool,
  // unfurls into a fluted hood and turns inward over the causeway.
  const sources=[]
  for(const s of [-1,1])for(let i=0;i<5;i++){
    const x=7.12*s,z=20-9*i
    const local=(u,y,w)=>v(x-s*u,y,z+w)
    cyl(rock,x,6.49,z,.98,14.44)
    for(const [y,r,h] of [[.14,2.01,.68],[.57,1.76,.22],[.86,1.49,.46],[1.14,1.4,.12],[1.42,1.12,.31],
      [10.55,1.29,.45],[11.12,1.54,.66],[11.59,1.77,.27],[12,1.96,.63],[12.64,2.11,.49]]){
      cyl(y===11.59||y===1.14?gilt:jade,x,y,z,r,h)
    }
    for(let j=0;j<12;j++){
      const a=tau*(j+.5)/12
      const X=x+.94*cos(a),Z=z+.94*sin(a)
      put(basalt,oct,X,6.01,Z,.095,9.08,.12)
      horn(jade,local(1.29*cos(a),10.77,1.29*sin(a)),local(1.71*cos(a),12.07,1.71*sin(a)),.24,.14,5)
    }
    const points=[]
    for(let j=0;j<=24;j++){
      const a=(j/24-1)*tau*1.37
      points.push(local(1.37*cos(a),.92+j*.19,1.37*sin(a)))
    }
    points.push(local(1.76,6.79,0),local(1.89,7.99,.26),local(2.69,8.15,.82))
    curve(jade,points,.404,77,10)
    const ridge=points.map(q=>v(q.x+.045*s,q.y+.365,q.z))
    curve(rock,ridge,.109,80,5)
    // Pleats in the hood and paired stone fangs beside the open mouth.
    ball(jade,x-1.91*s,7.42,z+.13,.66,1.91,1.38,0,0,s*.24)
    for(const dir of [-1,1]){
      for(let k=0;k<6;k++){
        const u=k/5
        curve(rock,[local(2.13,5.95+u*.37,.12*dir),local(2.37,7.22+u*.21,dir*(.37+u*.91)),
          local(2.46,8.01+.67*(1-u),dir*(.24+u*.84))],.079,10,5)
      }
    }
    const head=local(3.02,8,.7)
    const phi=-s*1.09
    const chin=(dx,y,d)=>v(head.x+dx*cos(phi)+sin(phi)*d,head.y+y,head.z+cos(phi)*d-sin(phi)*dx)
    put(jade,ico,...head.toArray(),1.17,.74,1.64,-.27,phi,0)
    ball(onyx,...chin(0,-.468,.91).toArray(),.873,.178,.94,.12,phi,0)
    put(rock,ico,...chin(0,-.664,.72).toArray(),.92,.191,1.06,.042,phi,0)
    for(const k of [-1,1]){
      put(jade,ico,...chin(k*.66,.33,.61).toArray(),.484,.31,.79,-.11,phi,-k*.28)
      ball(onyx,...chin(k*.796,.184,.97).toArray(),.252,.186,.296,0,phi,0)
      ball(emerald,...chin(k*.86,.19,1.103).toArray(),.109,.069,.13,0,phi,0)
      horn(chalk,chin(.59*k,-.22,1.17),chin(.58*k,-1.06,1.32),.118,.006)
      ball(onyx,...chin(k*.32,-.03,1.49).toArray(),.115,.075,.147,0,phi,0)
    }
    const bowl=local(1.56,1.98,1.04)
    horn(gilt,local(1.12,1.54,.59),bowl,.167,.21)
    horn(rock,bowl,local(1.56,2.17,1.04),.213,.54)
    cyl(gilt,bowl.x,2.2,bowl.z,.56,.104)
    ball(emerald,bowl.x,2.27,bowl.z,.42,.133,.42)
    for(let n=0;n<4;n++){
      const b=rnd()*tau
      horn(emerald,v(bowl.x+.19*sin(b),2.3,bowl.z+.19*cos(b)),v(bowl.x+.28*sin(b),2.59+rnd()*.42,bowl.z+.28*cos(b)),.095,.012,5)
    }
    sources.push(v(bowl.x,2.35,bowl.z))
    // Stone brackets meet the pointed ribs below the barrel vault.
    for(let j=0;j<8;j++){
      const u=j/8,t=(j+1)/8
      const a=local(u*7.17,12.5+4.24*sin(u*PI/2),0),b=local(t*7.17,12.5+4.24*sin(t*PI/2),0)
      horn(jade,a,b,.64,.64,8)
      horn(gilt,a.clone().add(v(0,.03,.6)),b.clone().add(v(0,.03,.6)),.066,.066,6)
    }
  }
  // Weathered ancestral mask in relief, carved out of a single stele.
  // The stone beard parts over the vault's dark keystone.
  rect(0,-31.25,17,7.5)
  box(basalt,0,7.31,-32.84,15.13,15.81,3.21)
  for(const r of [7.69,7.18,6.62,6.4])put(r===7.18?emerald:gilt,ring,0,9.18,-30.58,r,r,r)
  for(let j=0;j<54;j++){
    const t=tau*j/54
    box(brick,7.84*cos(t),9.18+7.84*sin(t),-30.67,.87,.74,1.22,0,0,t)
    if(j%3===0)box(gilt,7.84*cos(t),9.18+7.84*sin(t),-30,.68,.137,.12,0,0,t)
  }
  const faceOutline=[[5.88,1.5,.83],[6.73,2.41,1.44],[7.88,3.23,1.74],[9.75,3.74,1.76],
    [10.79,3.86,1.53],[11.49,3.92,1.89],[13.07,3.65,1.77],[14.51,2.76,1.4],[15.2,.52,.78]]
  const rows=[]
  for(const [y,w,d] of faceOutline){
    for(let j=0;j<=20;j++){
      const a=PI*(j/20-.5)
      rows.push(v(w*sin(a),y,-30.64+d*cos(a)))
    }
  }
  const mask=new T.BufferGeometry().setFromPoints(rows),faces=[]
  for(let i=0;i<faceOutline.length-1;i++)for(let j=0;j<20;j++){
    const id=i*21+j
    faces.push(id,id+1,id+21,id+21,id+1,id+22)
  }
  mask.setIndex(faces);mask.computeVertexNormals();put(face,mask)
  // Wedge-shaped nose, nostrils and deeply chiselled eye sockets.
  put(rock,ico,0,9.97,-28.68,.62,1.8,.66,-.46)
  put(face,ico,0,8.84,-27.98,.741,.56,.689)
  for(const s of [-1,1]){
    put(rock,ico,s*.61,8.62,-28.43,.48,.36,.435)
    ball(onyx,s*.534,8.44,-28.12,.226,.12,.17)
    put(face,ico,s*2.48,9.28,-29.44,1.26,.877,.67,0,0,s*.58)
    ball(onyx,s*1.77,10.35,-29.08,1.262,.55,.357,0,0,s*.087)
    ball(jade,s*1.77,10.34,-28.98,.886,.327,.359)
    ball(emerald,s*1.72,10.34,-28.611,.102,.192,.055)
    sources.push(v(1.72*s,10.34,-28.54))
    put(face,ico,s*1.74,11.08,-28.85,1.73,.42,.62,0,0,s*.241)
    curve(face,[v(.71*s,10.27,-28.76),v(1.63*s,10.02,-28.81),v(2.22*s,10.08,-28.78),v(2.87*s,10.41,-28.91)],.137,13)
    for(let k=0;k<4;k++)curve(k%2?rock:face,[v(.12*s,8.15-k*.14,-28),v(1.5*s,7.94-k*.15,-28.39),v((2.17-k*.2)*s,6.92-k*.24,-28.56)],.196,10)
    for(let i=0;i<12;i++){
      const b=i/12
      const end=1.2+absSin(i*4.5)*1.8
      curve(i%3===0?jade:rock,[v((2.56+b*.76)*s,8.42+1.35*b,-29.02),
        v((1.96+b*2.13)*s,6.78,-28.91-b*.4),v((2.31+b*2.24)*s,5.33,-29.16),
        v((3.68+b*1.71)*s,3.55,-29.92),v((3.06+b*2.45)*s,end,-29.31)],.237,18)
    }
    for(let j=0;j<8;j++){
      const x=s*(.27+j*.59),h=15.6-j*.39
      horn(jade,v(x,12.88-j*.14,-29.45),v(x*1.31,h+1.11,-30.06),.43,.024)
      horn(gilt,v(x,12.94-j*.14,-29.01),v(x*1.25,h+.43,-29.82),.064,.022)
    }
  }
  function absSin(x){return Math.abs(sin(x))}
  put(gilt,gem,0,12.52,-28.49,.67,1.16,.42)
  put(emerald,gem,0,12.57,-28.18,.39,.71,.26)
  ball(onyx,0,6.76,-28.869,1.67,.449,.18)
  ball(face,0,6.35,-28.78,1.21,.22,.28)
  vault(-29.04,1.41,2.35,3.21,1.87,20,rock,.63,-.016)
  box(onyx,0,2.47,-29.79,4.71,5.26,.31)
  for(const s of [-1,1]){
    box(rock,s*2.34,.89,-29.04,.72,2.02,1.38)
    for(let i=0;i<4;i++)cyl(gilt,s*(.31+i*.49),2.41-i*.18,-29.47,.05,4.85-i*.37)
  }
  for(let i=0;i<464;i++){
    const s=rnd()<.5?-1:1,x=s*(2.31+rnd()*9.46),z=rnd()*46-23
    if(i%2){
      const q=.083+.537*rnd()**3
      put(i%7?rock:jade,ico,x,-.19,z,q,.817*q,q*.78,0,rnd()*tau)
    }else{
      const y=12.74+6.24*Math.sqrt(1-(x/12)**2)
      horn(i%3?jade:rock,v(x,y+.24,z),v(x+.13,y-.57-rnd()**3*3.55,z+.19),.16+rnd()*.41,.007,6)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  geo.setAttribute('pigment',new T.Float32BufferAttribute(tones,4))
  geo.setIndex(indices)
  const structure=new T.Mesh(geo,stone)
  structure.name='Serpent colonnade and sunken vault'
  root.add(structure)

  const water=new Reflector(new T.PlaneGeometry(18.33,46.06),{
    textureWidth:768,textureHeight:512,multisample:0,clipBias:.001,
    shader:{
      uniforms:{tDiffuse:{value:null},textureMatrix:{value:null},color:{value:null},time:{value:0}},
      vertexShader:`
        varying vec4 projected;varying vec2 u;
        uniform mat4 textureMatrix;
        void main(){
          u=position.xy;
          projected=textureMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform sampler2D tDiffuse;uniform float time;
        varying vec4 projected;varying vec2 u;
        void main(){
          vec2 p=u;
          float t=time;
          float wave=sin(p.x*5.4+p.y*9.7+t)*.18+cos(p.y*5.61+t*.87)*.37;
          vec2 v=vec2(wave+.27*sin(p.x*4.39+p.y*7.81+t),sin(p.y*18.+wave*6.-t)*.54+wave);
          float peak=sin(p.y*31.+sin(p.x*13.7+time)+wave*3.+time*2.);
          vec2 st=projected.xy/projected.w+v*vec2(.004,.016)+peak*.0015;
          vec3 a=texture2D(tDiffuse,st).rgb;
          vec3 c=a*vec3(.37,.71,.63)+vec3(.006,.027,.023)*(.73+peak*.11+wave*.17);
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }
  })
  water.name='Black cistern water · planar reflections'
  water.rotation.x=-PI*.5;water.position.y=-.156
  water.material.uniforms.time=time
  root.add(water)

  // Individual drops, on ballistic paths, start rings where they strike.
  const count=74
  const drops=[],values=new T.Float32BufferAttribute(new Float32Array(count*6),3)
  const sheet=new T.BufferGeometry().setAttribute('position',values)
  const dropLines=new T.LineSegments(sheet,new T.LineBasicMaterial({color:0x8ac6ae,transparent:true,opacity:.46,depthWrite:false}))
  dropLines.frustumCulled=false;root.add(dropLines)
  const ripple=new T.InstancedMesh(new T.RingGeometry(.944,1,28),new T.MeshBasicMaterial({
    color:0x76cab0,transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide
  }),count)
  ripple.frustumCulled=false;root.add(ripple)
  for(let i=0;i<count;i++)drops.push({x:(rnd()<.5?-1:1)*(2.64+rnd()*6.13),z:rnd()*44-22,delay:rnd()*5.52,freq:2.57+rnd()*2.1})
  const map=document.createElement('canvas');map.width=128;map.height=128
  const g=map.getContext('2d'),rad=g.createRadialGradient(64,64,0,64,64,64)
  rad.addColorStop(0,'#e5ffeccc');rad.addColorStop(.24,'#a0ffcf69')
  rad.addColorStop(.57,'#60dfb024');rad.addColorStop(1,'#51cdaf00')
  g.fillStyle=rad;g.fillRect(0,0,128,128)
  const halo=new T.SpriteMaterial({map:new T.CanvasTexture(map),blending:T.AdditiveBlending,opacity:.57,color:0x45fba7,depthWrite:false})
  const lamps=[]
  for(const p of sources){
    const m=new T.Sprite(halo)
    m.position.copy(p);root.add(m);lamps.push(m)
  }
  const fog=new T.SpriteMaterial({map:halo.map,transparent:true,color:0x3b8977,depthWrite:false,opacity:.085,blending:T.AdditiveBlending})
  const banks=[]
  for(let j=0;j<45;j++){
    const mist=new T.Sprite(fog)
    mist.position.set((j%2?1:-1)*(3+rnd()*4),.14+rnd()*.29,rnd()*46-23)
    mist.scale.set(5+rnd()*6,1+rnd()*1.3,1)
    banks.push(mist);root.add(mist)
  }
  const fading=new T.Color()
  updates.push(t=>{
    if(!scene.visible)return
    time.value=t
    for(let i=0;i<count;i++){
      const {x,z,delay,freq}=drops[i]
      const age=(t+delay)%freq
      const y=16.24-4.905*age*age
      values.setXYZ(2*i,x,y,z);values.setXYZ(2*i+1,x,y+.075+.125*age,z)
      const life=min(1,max(0,(age-1.827)*1.24))
      const R=.01+life*.61
      tmp.position.set(x,-.143,z)
      tmp.rotation.set(-PI/2,0,0);tmp.scale.set(R,R,1)
      tmp.updateMatrix();ripple.setMatrixAt(i,tmp.matrix)
      ripple.setColorAt(i,fading.setScalar(life<.01?0:1.-life))
    }
    ripple.instanceMatrix.needsUpdate=true;ripple.instanceColor.needsUpdate=true;values.needsUpdate=true
    lamps.forEach((m,i)=>m.scale.setScalar((i<10?3.9:.82)*(.93+.08*sin(t*3.83+i*7.1))))
    banks.forEach((m,i)=>m.position.x=(i%2?1:-1)*(4.56+2.13*sin(i*13.4+t*.18)))
  })
}
