// The mirror camera stays on the mean water plane. Float a denser patch of
// geometry beneath the viewer so that low passes see real, crossing crests.
// The wave phases and sheltered water are anchored in world metres.
export function lakeSwell(lake,uni,T) {
  const grid=new T.PlaneGeometry(2,2,192,192)
  const xy=grid.attributes.position
  const stretch=x=>58*x+126*x**5+850*x**17
  for(let i=0;i<xy.count;i++)xy.setXY(i,stretch(xy.getX(i)),stretch(xy.getY(i)))
  grid.computeBoundingSphere()
  lake.geometry.dispose()
  lake.geometry=grid
  lake.frustumCulled=false
  const mat=lake.material
  Object.assign(mat.uniforms,uni)

  // Four gravity waves with angular velocity sqrt(g k). Fade the shorter
  // displacement waves before the coarse grid undersamples them. Keep their
  // slopes through the transition, then filter them using the pixel footprint.
  const waves=`
    vec4 angles(vec2 p){
      return p.x*vec4(.167,.513,-.248,.782)+p.y*vec4(.402,.553,.991,1.111)
        -clock*vec4(2.066,2.722,3.166,3.651)+vec4(.36,3.,1.7,.1);
    }
    const vec4 waveHeights=vec4(.079,.041,.023,.014);
    float fetchAt(vec2 p){
      // Reduced amplitude for the boats tied up at their moorings.
      return .54+.46*smoothstep(7.,39.,length(p-vec2(63.,128.)));
    }
  `
  mat.vertexShader=`
    uniform float clock;
    uniform mat4 textureMatrix;
    varying vec4 proj;
    varying vec3 vPos;
    ${waves}
    void main(){
      vec2 uvMetres=position.xy+vec2(cameraPosition.x,-cameraPosition.z);
      vec2 p=uvMetres*vec2(1.,-1.);
      vec4 theta=angles(p);
      float r=length(position.xy);
      vec4 amp=waveHeights*fetchAt(p)*(1.-smoothstep(vec4(46.,31.,24.,17.),vec4(75.,55.,43.,38.),vec4(r)));
      float level=dot(amp,sin(theta)-.072*cos(2.*theta));
      vec4 local=vec4(uvMetres,level,1.);
      vPos=(modelMatrix*local).xyz;
      proj=textureMatrix*local;
      gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
    }
  `
  mat.fragmentShader=`
    varying vec4 proj;
    varying vec3 vPos;
    uniform float clock,night;
    uniform vec3 source;
    uniform sampler2D field,tDiffuse;
    ${waves}
    vec2 chop(vec2 p){return texture2D(field,(p+.5)/512.).rg-.5;}
    void main(){
      vec3 toEye=cameraPosition-vPos;
      float depth=max(length(toEye),.01);
      vec3 V=toEye/depth;
      vec2 p=vPos.xz;
      vec4 theta=angles(p);
      vec4 period=max(abs(dFdx(theta)),abs(dFdy(theta)));
      vec4 slope=waveHeights*fetchAt(p)*(cos(theta)+.144*sin(2.*theta))
                  *(1.-smoothstep(vec4(.85),vec4(3.),period));
      vec2 gradient=vec2(dot(slope,vec4(.167,.513,-.248,.782)),
                         dot(slope,vec4(.402,.553,.991,1.111)));

      // Streaks of wind roughen the glossy water in broad patches. Rotate
      // each train of ripples so the interference changes as the gust passes.
      const mat2 wind=mat2(.891,.454,-.454,.891);
      const mat2 crosswind=mat2(.829,-.559,.559,.829);
      vec2 q=wind*p;
      vec2 drift=clock*vec2(.28,1.22);
      float gust=smoothstep(-.3,.28,chop((q-drift)*vec2(.116,.047)).x
                    +.45*chop(q*.33-drift*.46).y);
      vec2 curl=chop(q*vec2(.59,1.36)-drift);
      vec2 finer=chop(crosswind*q*vec2(1.55,4.63)-drift*1.91+curl*.5);
      vec2 spray=chop(wind*q*vec2(4.76,13.82)-drift*3.2+finer*.6);
      vec2 micro=chop(q*vec2(13.3,30.75)-drift*5.17+spray);
      vec2 ripple=curl*.66+finer*.73+spray*.61+micro*.38;
      gradient+=ripple*vec2(.066,.095)*(.51+.82*gust);
      vec3 N=normalize(vec3(-gradient.x,1.,-gradient.y));
      float facing=clamp(dot(V,N),0.,1.);
      float fres=.14+.81*pow(1.-facing,3.6);
      // Only the part of the slope facing the camera stretches the window
      // lights vertically. Soften unresolved speculars across the minor axis.
      vec2 along=V.xz/max(length(V.xz),.001);
      vec2 tilt=vec2(dot(gradient,vec2(along.y,-along.x)),dot(gradient,along));
      tilt=mix(gradient,tilt,smoothstep(.02,.34,length(V.xz)));
      vec2 bend=tilt*vec2(.074+.04*V.y,.233)*mix(1.,.54,smoothstep(40.,340.,depth));
      vec2 rest=proj.xy/max(.001,proj.w);
      vec2 uv=rest+bend*smoothstep(vec2(0.),vec2(.043),min(rest,1.-rest));
      vec2 tap=vec2(.00037,.00093)*(.47+.88*gust);
      vec3 mirror=texture2D(tDiffuse,uv).rgb*.60+
         .20*(texture2D(tDiffuse,uv+tap).rgb+texture2D(tDiffuse,uv-tap).rgb);
      vec3 R=reflect(-V,N);
      float light=clamp(dot(R,source),0.,1.);
      float trail=pow(light,1320.)*3.2+pow(light,120.)*.16;
      trail+=night*(.29*pow(light,185.)+4.3*pow(light,2300.)+8.4*pow(light,11400.));
      vec3 col=mix(vec3(.003,.019,.025)*(1.-night*.84),mirror*vec3(.89,.93,1.),min(1.,fres+.115));
      col+=mix(vec3(1.,.55,.22),vec3(.44,.54,.66),night)*trail;
      col+=vec3(.018,.045,.057)*clamp(.21+3.1*gradient.y+.15*gust,0.,1.)*(1.-night*.73);
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `
  mat.needsUpdate=true
}
