// Cast wall lanterns. One model per corridor, batched in four instanced passes.
// The origin of the local model is the luminous centre of the wick.
export function makeLanterns(ctx) {
  const {THREE:T,scene,updates}=ctx
  const {PI,cos,sin}=Math,TAU=2*PI,H=PI/2
  const placements=[]
  function sconce(F,x,lit=true){
    const a=new T.Vector3(...F(x,2.51,.62))
    const X=new T.Vector3(...F(x+1,2.51,.62)).sub(a).normalize()
    const Z=new T.Vector3(...F(x,2.51,1.62)).sub(a).normalize()
    const matrix=new T.Matrix4().makeBasis(X,new T.Vector3(0,1,0),Z)
    matrix.setPosition(a)
    placements.push({matrix,lit:!!lit})
  }
  const phosphor=0xd4a257,copper=0x986036,bronze=0x5c4634,oxide=0x41463d,black=0x272722
  const wax=0xdeac6e,wick=0x1f160f
  const xyz=[],norm=[],tints=[],indices=[],melt=[]
  const tmp=new T.Object3D(),p=new T.Vector3(),n=new T.Vector3(),rgb=new T.Color()
  function fit(g,material,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0){
    const start=xyz.length/3
    tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz,'YXZ')
    tmp.scale.set(w,h,d);tmp.updateMatrix()
    rgb.setHex(material)
    for(let i=0;i<g.attributes.position.count;i++){
      p.fromBufferAttribute(g.attributes.position,i).applyMatrix4(tmp.matrix)
      n.fromBufferAttribute(g.attributes.normal,i).divide(tmp.scale).normalize().applyQuaternion(tmp.quaternion)
      xyz.push(p.x,p.y,p.z);norm.push(n.x,n.y,n.z);tints.push(rgb.r,rgb.g,rgb.b)
      melt.push(material===wax?1:0)
    }
    if(g.index)for(let j of g.index.array)indices.push(start+j)
    else for(let j=0;j<g.attributes.position.count;j++)indices.push(start+j)
  }
  const bead=new T.SphereGeometry(1,8,5)
  const cast=(color,profile,steps=14)=>{
    const geom=new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),steps)
    fit(geom,color,0,0,0)
  }
  function loop(color,x,y,z,w,h,d,a=0){
    const ring=new T.TorusGeometry(1,d/w,4,12)
    fit(ring,color,x,y,z,w,h,w,0,a)
  }
  function curl(color,points,r,steps=9){
    const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
    fit(new T.TubeGeometry(path,steps,r,5,false),color,0,0,0)
  }
  // Pressed wall escutcheon and the double volute of a forged bracket.
  for(const [c,w,h,z] of [[black,.162,.365,-.591],[bronze,.149,.345,-.57],[oxide,.107,.287,-.544]]){
    fit(new T.CylinderGeometry(1,1,1,12),c,0,.598,z,w,.039,h,H)
  }
  loop(copper,0,.598,-.545,.142,.334,.007)
  for(const sign of [-1,1]){
    fit(bead,phosphor,0,.598+sign*.277,-.52,.022,.022,.018)
    fit(bead,bronze,0,.598+sign*.364,-.59,.046,.077,.057)
    fit(bead,copper,sign*.118,.598,-.54,.016,.016,.016)
  }
  curl(black,[[0,.862,-.563],[0,.886,-.31],[0,.887,-.04],[0,.887,.068],[0,.93,.108],[0,.962,.081],[0,.95,.053]],.026,18)
  curl(bronze,[[0,.39,-.555],[0,.466,-.483],[0,.625,-.357],[0,.771,-.205],[0,.873,.039]],.022,14)
  curl(copper,[[0,.722,-.42],[0,.759,-.413],[0,.785,-.445],[0,.77,-.495],[0,.694,-.496],[0,.647,-.388],[0,.741,-.25],[0,.853,-.146]],.013,17)
  curl(copper,[[0,.622,-.366],[0,.575,-.289],[0,.594,-.228],[0,.671,-.239],[0,.663,-.293],[0,.632,-.289]],.012,14)
  fit(bead,phosphor,0,.887,0,.046,.043,.044)
  for(let j=0;j<4;j++)loop(j%2?bronze:copper,0,.824-j*.071,0,.035,.055,.009,.37+(j%2)*H)
  // Lower oil cup, finial and deep-set brass lip. Keep the edges thin so
  // the wax body stands out against the bluish reflections in the panes.
  cast(black,[[.001,-.486],[.029,-.466],[.056,-.409],[.051,-.377],[.118,-.354],[.175,-.318],[.199,-.277],[.195,-.261],[.001,-.261]])
  cast(copper,[[.045,-.409],[.059,-.395],[.058,-.383],[.039,-.376]])
  cast(oxide,[[.141,-.344],[.19,-.318],[.202,-.284],[.17,-.276]],8)
  cast(phosphor,[[.191,-.298],[.209,-.287],[.207,-.274],[.187,-.264]],16)
  cast(bronze,[[.17,-.27],[.204,-.259],[.198,-.241],[.153,-.233],[.05,-.232],[.01,-.242]],8)
  cast(copper,[[.016,-.247],[.096,-.234],[.11,-.196],[.098,-.18],[.064,-.176],[.059,-.213]])
  // Wax, an irregular rim of melted tallow, and the charred wick.
  cast(wax,[[.001,-.207],[.063,-.204],[.064,-.065],[.069,-.052],[.059,-.039],[.036,-.056],[0,-.059]],17)
  for(let j=0;j<7;j++){
    const a=j*TAU/7,L=[.023,.055,.012,.032,.041,.026,.016][j]
    fit(bead,wax,.063*sin(a),-.05-L*.62,.063*cos(a),.011,L,.009)
  }
  cast(wick,[[.003,-.058],[.005,-.057],[.004,-.019],[.001,-.018]],6)
  // Ribbed scalloped cap with an open rain vent and a turned acorn top.
  cast(black,[[.001,.276],[.245,.276],[.231,.301],[.177,.337],[.101,.407],[.082,.46],[.001,.46]],8)
  cast(copper,[[.224,.262],[.239,.267],[.243,.286],[.228,.292]],8)
  cast(phosphor,[[.213,.291],[.229,.295],[.227,.302],[.21,.306]],8)
  cast(oxide,[[.083,.425],[.104,.439],[.081,.46],[.069,.502],[.04,.519],[.012,.569],[.001,.58]])
  cast(copper,[[.07,.453],[.092,.455],[.091,.47],[.072,.477]],12)
  fit(bead,bronze,0,.55,0,.044,.048,.044)
  for(let i=0;i<8;i++){
    const a=i*TAU/8, u=sin(a),v=cos(a),R=(r,y)=>[u*r,y,v*r]
    curl(bronze,[R(.177,-.252),R(.198,.027),R(.221,.274)],.012,2)
    curl(copper,[R(.234,.29),R(.172,.354),R(.107,.407),R(.072,.493)],.008,5)
    fit(bead,phosphor,...R(.19,-.236),.017,.025,.017)
    fit(bead,phosphor,...R(.225,.254),.019,.028,.019)
    const left=(a+.5*TAU/8),next=a+TAU/8
    const polar=(t,r,y)=>[r*sin(t),y,r*cos(t)]
    curl(bronze,[R(.216,.21),polar(left,.199,.143),polar(next,.216,.21)],.006,5)
    curl(copper,[R(.183,-.209),polar(left,.172,-.161),polar(next,.183,-.209)],.005,5)
    fit(bead,copper,...polar(left,.2,.143),.012,.02,.012)
  }

  // Fine bloom, scratches and soot flecks use a seamless texture sampled in
  // the local casting frame. The same patina is visible with the light out.
  let seed=3891
  const gritData=new Uint8Array(256*256)
  for(let i=0;i<gritData.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    gritData[i]=seed>>>24
  }
  const grit=new T.DataTexture(gritData,256,256,T.RedFormat)
  grit.wrapS=grit.wrapT=T.RepeatWrapping
  grit.generateMipmaps=true;grit.magFilter=T.LinearFilter;grit.minFilter=T.LinearMipmapLinearFilter;grit.needsUpdate=true
  const clock={value:0}, uniforms={ageMap:{value:grit},lanternClock:clock}
  const fretwork=new T.BufferGeometry()
  fretwork.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  fretwork.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  fretwork.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  fretwork.setAttribute('isWax',new T.Float32BufferAttribute(melt,1))
  fretwork.setIndex(indices)
  const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.39,roughness:.47,side:T.DoubleSide})
  const varying='varying vec3 localLamp;varying float wickState,wickShift;\n'
  metal.customProgramCacheKey=()=>'victorian-lantern-v1'
  metal.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms)
    shader.vertexShader=varying+'varying float waxBody;varying vec3 wickRay;attribute float isWax,switched,offsetLamp;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      localLamp=position;
      waxBody=isWax;
      wickState=switched;wickShift=offsetLamp;
      wickRay=mat3(viewMatrix)*mat3(modelMatrix)*mat3(instanceMatrix)*(vec3(0.,.054,0.)-position);
    `)
    shader.fragmentShader=varying+'varying float waxBody;varying vec3 wickRay;uniform sampler2D ageMap;uniform float lanternClock;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 localUV=localLamp.xy+localLamp.z*vec2(.77,.57);
      float tarnish=.52*texture2D(ageMap,localUV*.151).r+.48*texture2D(ageMap,localUV*2.15).r;
      float flecks=texture2D(ageMap,localUV*vec2(1.44,6.7)).r;
      float ember=(1.+.066*sin(lanternClock*9.4+wickShift)+.04*sin(lanternClock*6.1-wickShift))*wickState;
      float pitchDark=.56+.18*flecks+.29*tarnish;
      float patina=smoothstep(.59,.85,tarnish);
      vec3 agedTint=diffuseColor.rgb*mix(vec3(1.),vec3(.36,.66,.55),patina);
      vec3 wickDir=normalize(wickRay),gaze=normalize(vViewPosition);
      float lampShine=pow(max(0.,dot(normalize(gaze+wickDir),normal)),28.);
      float lampRim=pow(max(0.,1.-abs(dot(normal,gaze))),3.);
      float sourceFalloff=1./(.07+dot(wickRay,wickRay)*8.7);
      outgoingLight*=pitchDark;
      outgoingLight+=agedTint*(.067+lampRim*vec3(.49,.53,.69));
      vec3 emberLight=vec3(1.,.422,.081)*ember;
      outgoingLight+=emberLight*sourceFalloff*(agedTint*(.053+.81*max(0.,dot(wickDir,normal)))+.33*lampShine);
      outgoingLight+=emberLight*waxBody*vec3(.54,.42,.29)*smoothstep(-.174,-.031,localLamp.y);
      #include <opaque_fragment>
    `)
  }
  const shell=new T.CylinderGeometry(.209,.167,.523,8,1,true).toNonIndexed()
  shell.translate(0,.012,0)
  shell.computeVertexNormals()
  const glass=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:varying+`
      attribute float switched,offsetLamp;
      varying vec3 paneN,paneV;
      varying vec2 paneUV;
      void main(){
        localLamp=position;wickState=switched;wickShift=offsetLamp;
        vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
        paneN=normalMatrix*mat3(instanceMatrix)*normal;paneV=-p.xyz;
        paneUV=uv;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:varying+`
      varying vec3 paneN,paneV;
      varying vec2 paneUV;
      uniform float lanternClock;uniform sampler2D ageMap;
      void main(){
        vec3 N=normalize(paneN),V=normalize(paneV);
        vec2 p=vec2(fract(paneUV.x*8.),paneUV.y);
        vec2 nearest=min(p,1.-p);
        float vignette=smoothstep(.012,.15,nearest.x)*smoothstep(.007,.143,nearest.y);
        float stain=.46*texture2D(ageMap,paneUV*vec2(.22,.154)).r+.36*texture2D(ageMap,paneUV*vec2(.65,.436)).r+.18*texture2D(ageMap,paneUV*vec2(1.921,1.346)).r;
        float encrust=smoothstep(.58,.821,stain);
        float line=1.-smoothstep(.003,.011,abs(nearest.x-.114));
        float level=1.-smoothstep(.003,.008,abs(nearest.y-.081));
        float etched=(line+level)*.19;
        float central=exp(-abs(p.y-.56)*3.71)*vignette;
        float heating=wickState*(.92+.08*cos(lanternClock*8.166+wickShift));
        float frost=.5+.5*stain;
        float fresnel=pow(1.-clamp(dot(N,V),0.,1.),2.);
        vec3 reflected=transpose(mat3(viewMatrix))*reflect(-V,N);
        float reflection=pow(max(0.,1.-abs(reflected.y-.36)),5.4)*(.49+.51*cos(reflected.z*20.+stain*.8));
        vec3 colour=vec3(.025,.037,.05)+vec3(.16,.19,.205)*(etched+reflection+.35*fresnel);
        colour+=vec3(1.,.345,.052)*heating*(.147+.62*central*central)*frost;
        colour*=1.-.51*encrust;
        float coverage=clamp(.152+.21*(1.-vignette)+.38*fresnel+.15*reflection+.37*encrust+etched+.094*heating,.13,.79);
        gl_FragColor=vec4(colour,coverage);
      }`
  })
  const tongue=new T.LatheGeometry([[.001,-.023],[.029,.002],[.032,.041],[.021,.082],[.003,.143],[0,.159]].map(x=>new T.Vector2(...x)),11)
  const fire=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:`
      attribute float offsetLamp;
      varying float heightFire;varying vec3 fireN,fireV;
      uniform float lanternClock;
      void main(){
        vec3 v=position;
        heightFire=(position.y+.023)/.182;
        float t=lanternClock*7.1+offsetLamp;
        v.x+=.023*heightFire*heightFire*sin(t);
        v.z+=.017*heightFire*heightFire*cos(1.7*t);
        v.y+=.021*heightFire*(sin(.87*t)+.5*cos(1.81*t));
        vec4 p=modelViewMatrix*instanceMatrix*vec4(v,1.);
        fireN=normalMatrix*mat3(instanceMatrix)*normal;fireV=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying float heightFire;varying vec3 fireN,fireV;
      void main(){
        float core=pow(abs(dot(normalize(fireN),normalize(fireV))),2.)*(1.-smoothstep(.5,1.,heightFire));
        vec3 colour=mix(vec3(2.91,.59,.047),vec3(6.77,2.96,.558),core);
        gl_FragColor=vec4(mix(vec3(.19,.141,.084),colour,smoothstep(.01,.139,heightFire)),1.);
      }`
  })
  const bloom=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute float offsetLamp;
      varying vec2 vHalo;varying float glimmer;
      uniform float lanternClock;
      void main(){
        glimmer=.921+.071*sin(lanternClock*8.166+offsetLamp)+.048*cos(lanternClock*11.+offsetLamp);
        vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,.041,0.,1.);
        p.xy+=position.xy*1.88;p.z+=.052;
        vHalo=position.xy*2.;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 vHalo;varying float glimmer;
      void main(){
        float r=length(vHalo);
        float corona=exp(-10.*r)*.426+exp(-4.*r)*.158;
        gl_FragColor=vec4(vec3(1.,.324,.061)*glimmer,corona*(1.-smoothstep(.66,1.,r)));
      }`
  })
  sconce.flush=()=>{
    const active=placements.filter(l=>l.lit)
    function render(g,m,items,order=0){
      if(!items.length)return
      g.setAttribute('switched',new T.InstancedBufferAttribute(new Float32Array(items.map(v=>+v.lit)),1))
      g.setAttribute('offsetLamp',new T.InstancedBufferAttribute(new Float32Array(items.map(v=>.73*v.matrix.elements[12]+2.11*v.matrix.elements[14])),1))
      const mesh=new T.InstancedMesh(g,m,items.length)
      items.forEach((item,i)=>mesh.setMatrixAt(i,item.matrix))
      mesh.renderOrder=order
      mesh.name='Cloister · hanging lanterns'
      scene.add(mesh)
    }
    render(fretwork,metal,placements)
    render(shell,glass,placements,1)
    render(tongue,fire,active)
    render(new T.PlaneGeometry(),bloom,active,2)
    updates.push(t=>{clock.value=t})
  }
  return sconce
}
