// Four enamel lancets, painted into one atlas. Every contour and vitreous
// colour cell is drawn locally before the glass is fitted into its stone bay.
function enamel(T){
  const c=document.createElement('canvas')
  c.width=2048;c.height=2560
  const g=c.getContext('2d')
  if(typeof Path2D==='undefined')return new T.CanvasTexture(c)
  const ink='#170f15',gold='#e8ac47',citrine='#ffd26a',ivory='#fff1c5',pearl='#fffbe3'
  const {sin,cos,PI}=Math,tau=2*PI
  let seed=21
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const fill=(p,b,w=5,s=ink)=>{
    if(b){g.fillStyle=b;g.fill(p)}
    if(w){g.lineWidth=w;g.strokeStyle=s;g.stroke(p)}
  }
  const path=(s,...opts)=>fill(new Path2D(s),...opts)
  const oval=(x,y,r,h,b,w=4)=>{const p=new Path2D();p.ellipse(x,y,r,h,0,0,tau);fill(p,b,w)}
  const star=(x,y,r,n,b,w=3)=>{
    const p=new Path2D()
    for(let i=0;i<2*n;i++){
      const l=i%2?r*.48:r,a=i*PI/n
      p.lineTo(x+l*sin(a),y-l*cos(a))
    }
    p.closePath();fill(p,b,w)
  }
  g.lineJoin=g.lineCap='round'
  for(let j=0;j<4;j++){
    const [accent,light,deep]=[
     ['#dda326','#ffe567','#503328'],['#b1301c','#ff9135','#690b14'],
     ['#3357ab','#a0bae6','#352358'],['#307753','#b1cb73','#143c36']
    ][j]
    g.save()
    g.translate(j*512,0);g.scale(1.28,1.28)
    g.beginPath();g.rect(0,0,400,2000);g.clip()
    g.fillStyle='#e8b46a';g.fillRect(0,0,400,2000)
    const cream=['#ffc96b','#ffdb80','#ffdd98','#f4ba66','#ffe8b0','#ffd08c']
    for(let k=0;k<40;k++){
      const y=k*52
      for(let h=-1;h<7;h++){
        const x=72*h+(k%2)*36
        path('M'+x+' '+(y-52)+'l36 52 -36 52 -36 -52Z',cream[~~(6*rand())],3.7)
        if((k+h)%5===0)star(x,y,8,4,ivory,1.5)
      }
    }
    for(const o of [7,19,381,393])path('M'+o+' 0v2000',null,7)
    for(let i=0;i<40;i++){
      const y=i*51+2
      for(const x of [12,388])oval(x,y,8,16,i%2?accent:ivory,2)
    }
    // Wheel of tracery and the four radiating fields of colour
    for(let i=0;i<30;i++){
      const a=i*tau/30,b=a+tau/30
      path('M200 451 L'+(200+341*sin(a))+' '+(451-341*cos(a))+
        ' L'+(200+341*sin(b))+' '+(451-341*cos(b))+'Z',i%2?ivory:gold,4)
    }
    oval(200,454,236,246,accent,8)
    oval(200,454,218,228,ivory)
    oval(200,454,205,217,deep,5)
    for(let i=0;i<28;i++){
      const a=i*tau/28,b=a+tau/28
      path('M200 451 L'+(200+204*sin(a))+' '+(451-214*cos(a))+
        ' L'+(200+204*sin(b))+' '+(451-214*cos(b))+'Z',i%2?accent:light,3)
      oval(200+225*sin(a),454-236*cos(a),6,7,citrine,3)
    }
    oval(200,452,160,163,ivory,7)
    oval(200,452,149,152,light,4)
    for(let i=0;i<14;i++){
      const a=i*tau/14
      star(200+180*sin(a),452-188*cos(a),13,5,citrine)
    }
    // Badger, lion, eagle and serpent. Black lead follows the contours.
    if(!j){
      path('M70 591 Q186 501 117 419 Q102 366 153 358 C177 312 268 326 294 370 Q314 387 358 464 Q345 503 278 496 Q226 532 274 616Z',ivory,8)
      path('M116 419 Q72 369 114 348 Q146 337 171 384Z',deep)
      path('M127 410 Q106 380 121 368 Q135 362 157 389Z',gold)
      path('M300 423 Q230 412 149 380 Q185 394 211 431 Q240 451 303 436 L346 458 Q320 430 300 423Z',deep)
      path('M188 343 Q236 347 320 415 Q250 363 232 331Z',deep)
      path('M358 464 L335 450 L328 468 L345 476Z',ink)
      path('M327 475 Q291 470 269 480 M278 495 Q208 496 190 465 M92 573 Q127 531 152 496 L145 542 Q161 520 191 507 L174 561 L223 519 L206 567 L241 534',null,5)
      oval(264,427,12,9,ivory);oval(268,426,5,6,ink);oval(270,423,2,2,pearl,0)
    }else if(j===1){
      path('M115 495 Q9 419 124 329 Q171 267 278 324 Q367 358 331 480 L361 458 Q341 574 267 567 L282 617 Q243 603 205 573 Q132 641 68 557 Q125 571 115 495Z',accent,9)
      for(let i=0;i<15;i++){
        g.save();g.translate(204,453);g.rotate(tau*i/15)
        path('M-51 -89 Q-68 -140 13 -161 Q-6 -134 20 -95 L52 -137 Q54 -93 27 -65Z',i%2?gold:light,5)
        path('M-34 -93 Q-46 -126 0 -144',null,4)
        g.restore()
      }
      path('M116 420 Q83 380 106 365 Q120 354 148 378 Q175 348 223 372 Q251 340 272 364 Q283 385 254 408 L271 454 L317 472 Q331 509 290 510 Q283 540 240 541 L205 566 Q170 553 155 514 Q120 496 116 420Z',citrine,8)
      path('M170 409 Q184 428 225 422 L206 435 Q166 445 170 409Z',ivory)
      path('M246 411 Q271 410 260 430 L240 425Z',ivory)
      oval(203,429,8,7,ink,2);oval(254,421,5,5,ink,1)
      path('M231 415 L247 465 L274 472 L260 485 Q219 461 206 487 Q161 488 142 458',null,6)
      path('M262 468 L303 465 L317 476 L282 488Z',deep,5)
      path('M204 490 Q213 519 276 499 L292 510 Q270 537 221 516Z',deep,4)
      path('M242 509 L237 530 L226 511 M279 505 L276 519 L270 508',ivory,3)
    }else if(j===2){
      for(const s of [-1,1]){
        g.save();g.translate(200,0);g.scale(s,1)
        for(let i=0;i<8;i++){
          g.save();g.translate(0,483);g.rotate(i*.16)
          path('M18 18 Q118 -6 151 -187 C90 -118 68 -121 24 -65Z',i%2?ivory:gold,6)
          path('M38 -32 Q97 -68 132 -145',null,3);g.restore()
        }
        g.restore()
      }
      path('M152 368 Q191 310 239 351 L247 395 Q291 454 243 515 L203 602 L144 500 Q99 469 167 400Z',gold,7)
      for(let i=0;i<3;i++)path('M151 '+(415+i*35)+'q27 17 53 54 q24 -36 46 -52 l-12 40 -36 40 -36 -42Z',i%2?ivory:light,4)
      path('M237 362 Q188 314 147 345 L112 361 L151 373 L158 406 L194 384 L211 407Z',ivory,5)
      path('M150 352 Q90 363 105 410 Q114 385 153 380Z',gold)
      path('M149 350 Q187 364 205 341 Q169 379 149 350',ink)
      oval(166,357,5,5,pearl,2)
    }else{
      const body='M76 547 C114 595 341 567 280 517 C230 467 51 510 109 427 C137 384 292 470 288 389 C282 323 193 322 158 358'
      path(body,null,65,ink);path(body,null,51,accent)
      path(body,null,21,light)
      for(let i=0;i<36;i++){
        const k=i/36
        oval(127+k*127,413+8*sin(k*3),2,6,citrine,1.2)
        oval(153+k*100,488+9*sin(k*2),2,5,ivory,1.3)
      }
      path('M229 326 Q205 300 137 315 L82 354 Q77 375 95 385 L157 373 L200 357 Z',light,7)
      path('M187 318 L123 343 Q167 349 187 318Z',gold,4)
      oval(152,336,4,7,ink,2);oval(105,353,4,3,deep,2)
      path('M96 380 Q71 401 64 391 L50 377 M64 391 L47 396',null,4)
    }
    // Folded ribbons, quartered escutcheon, floral borders and lower lights
    for(const side of [-1,1]){
      g.save();g.translate(200,0);g.scale(side,1)
      path('M0 579 Q81 587 210 525 L166 578 L210 586 Q140 638 0 641Z',ivory,8)
      for(let i=0;i<11;i++)path('M'+(18*i)+' '+(579-i*i*.36)+'l5 49 6 -1 -5 -49Z',accent,2.6)
      path('M16 623 Q100 651 210 784 L146 760 L127 826 Q87 685 0 680Z',accent,8)
      path('M20 649 L148 753 L112 737 L121 774Z',ivory,4)
      g.restore()
    }
    path('M129 588 Q166 599 200 567 Q229 604 271 588 C274 653 244 696 200 718 Q119 676 129 588Z',gold,8)
    path('M146 604 Q175 614 200 589 Q232 615 254 604 Q246 675 200 699 Q151 675 146 604Z',deep,4)
    star(200,642,39,7,ivory,3)
    for(const [cx,y,r] of [[102,906,82],[298,906,82],[200,783,62],[200,1542,78],[41,1581,56],[359,1581,56]]){
      oval(cx,y,r,r,deep,6)
      for(let k=0;k<10;k++){
        g.save();g.translate(cx,y);g.rotate(tau*k/10)
        path('M0 0 Q'+(-.38*r)+' '+(-r*.55)+' 0 '+(-r)+' Q'+(.37*r)+' '+(-r*.55)+' 0 0',k%2?gold:light,3)
        g.restore()
      }
      oval(cx,y,r*.26,r*.26,ivory,5)
      star(cx,y,r*.21,5,accent,2)
    }
    for(const [y,h] of [[973,535],[1615,435]])for(const x of [104,296]){
      g.save();g.translate(x,y)
      path('M-92 '+h+'V120 Q-82 31 0 0 Q82 31 92 120 V'+h,null,19)
      path('M-92 '+h+'V120 Q-82 31 0 0 Q82 31 92 120 V'+h,null,5,gold)
      path('M-92 134 Q-90 73 -48 84 Q-65 57 0 26 Q65 57 48 84 Q90 73 92 134',null,8)
      star(0,72,20,6,citrine)
      g.restore()
    }
    for(const y of [1100,1410,1659,1905]){
      path('M0 '+y+'H400',null,6)
      for(const x of [12,200,388])oval(x,y,7,7,gold)
    }
    g.restore()
  }
  const pix=g.getImageData(0,0,c.width,c.height)
  for(let i=0;i<pix.data.length;i+=4){
    const d=(rand()-.6)*36
    for(let ch=0;ch<3;ch++)pix.data[i+ch]+=d
  }
  g.putImageData(pix,0,0)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  return map
}

export function build({scene,THREE:T,materials,updates}){
  const {stone,trim,dark}=materials,{PI,sin,cos}=Math
  const root=new T.Group(),yaw=.64
  root.position.set(-9+12.05*sin(yaw),40,15+12.05*cos(yaw))
  root.rotation.y=yaw;root.name='The Four Founders • Oriel'
  scene.add(root)
  const copper=new T.MeshStandardMaterial({color:0x55706f,metalness:.37,roughness:.43,bumpMap:stone.bumpMap,bumpScale:.016})
  const bronze=new T.MeshStandardMaterial({color:0xc3a05b,metalness:.55,roughness:.34})
  const glass=new T.MeshBasicMaterial({color:new T.Color(1.69,1.32,1.04),map:enamel(T)})
  const clock={value:0}
  glass.onBeforeCompile=s=>{
    s.uniforms.temper=clock
    s.fragmentShader='uniform float temper;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 p=vMapUv*vec2(4.,5.);
      float h=fract(p.x);
      float edge=smoothstep(.0,.24,min(h,1.-h));
      float sun=sin(p.x*2.+p.y+temper*.49)*.072+cos(p.y*1.8-temper*.6)*.063;
      float ripple=sin(76.*p.x+sin(71.*p.y))*sin(84.*p.y+sin(65.*p.x));
      diffuseColor.rgb*=(.74+sun+edge*.23+ripple*.061)*(.77+.23*sin(vMapUv.y*3.14));
      diffuseColor.rgb*=1.+.34*exp(-6.*abs(p.y-1.5-sin(temper*.44+p.x*1.8)));
    `)
  }
  const buckets=new Map()
  function tri(m,a,b,c,u=[0,0],v=[1,0],w=[1,1]){
    if(!buckets.has(m))buckets.set(m,{pos:[],uv:[]})
    const batch=buckets.get(m)
    batch.pos.push(...a,...b,...c);batch.uv.push(...u,...v,...w)
  }
  function face(m,a,b,c,d,u=[0,0],v=[1,0],w=[1,1],t=[0,1]){
    tri(m,a,b,c,u,v,w);tri(m,a,c,d,u,w,t)
  }
  function lathe(m,profile,n=28,A=-1.82,B=1.82,x=0,z=0){
    const p=(a,r,y)=>[x+sin(a)*r,y,z+cos(a)*r]
    for(let j=0;j<n;j++){
      const a=A+j*(B-A)/n,b=A+(j+1)*(B-A)/n
      for(let i=1;i<profile.length;i++){
        const [y,r]=profile[i-1],[Y,R]=profile[i]
        const s=Math.max(r,R)
        face(m,p(a,r,y),p(b,r,y),p(b,R,Y),p(a,R,Y),[s*a,y],[s*b,y],[s*b,Y],[s*a,Y])
      }
    }
  }
  // Stone corbels, sill mouldings, the blind stair drum, cornice and ribs
  lathe(stone,[[5.03,.2],[5.8,1.84],[6.17,2.52],[6.68,3.48],[7.86,4.12],[18.73,4.12],[19.38,4.42],[19.58,4.42]])
  lathe(trim,[[5.72,1.79],[5.92,2.25],[6.06,2.25],[6.18,2.48]])
  lathe(dark,[[6.68,3.46],[6.82,3.73],[7.63,4.06]])
  lathe(trim,[[7.45,3.98],[7.58,4.45],[7.8,4.45],[7.86,4.28],[8.05,4.28],[8.15,4.54],[8.31,4.54],[8.39,4.22],[8.39,4.02]])
  lathe(trim,[[18.66,4.08],[18.74,4.32],[18.92,4.32],[19.09,4.57],[19.29,4.57],[19.29,4.03]])
  lathe(dark,[[19.3,4.48],[19.48,4.53],[19.54,4.37],[19.6,4.25]])
  const dome=[[19.52,4.41],[19.83,4.37],[20.24,4.18],[20.76,3.69],[21.18,3.01],[21.54,2.08],[21.72,1.21],[21.79,.02]]
  lathe(copper,dome,48)
  function collar(m,a,r,profile,n=10){
    lathe(m,profile,n,0,2*PI,sin(a)*r,cos(a)*r)
  }
  for(let j=-6;j<=6;j++){
    const a=j*.26
    lathe(trim,[[6.05,2.28],[6.35,3.01],[6.69,3.95],[7.05,4.03],[7.53,4.39]],2,a-.044,a+.044)
    lathe(stone,[[19.25,4.49],[19.92,4.49],[19.92,4.24]],3,a-.066,a+.066)
    lathe(trim,[[19.84,4.47],[19.87,4.57],[20.,4.57],[20.,4.19]],3,a-.075,a+.075)
    lathe(dark,dome.map(([y,r])=>[y+.029,r+.041]),2,a-.013,a+.013)
  }
  lathe(bronze,[[21.53,.31],[21.94,.31],[22.34,.12],[22.46,.21],[22.65,.11],[23.2,.003]],14,0,2*PI)
  // Four curved lancets. Stone arch mouldings follow the same parameterized
  // boundaries as the leaded artwork so no sky leaks around the top cusps.
  for(let k=0;k<=4;k++){
    const a=(k-2)*.52
    collar(trim,a,4.23,[[7.83,.22],[8.41,.35],[8.64,.35],[8.75,.22],[17.93,.22],[18.13,.29],[18.44,.27],[18.72,.33],[18.97,.31]])
    collar(dark,a,4.44,[[8.63,.127],[8.76,.09],[17.86,.09],[18.02,.13]])
    for(const y of [8.75,9.01,13.51,17.52,17.85,18.34])collar(trim,a,4.27,[[y-.08,.21],[y,.28],[y+.09,.275],[y+.14,.215]])
    if(k===4)continue
    const mid=a+.26
    const p=(u,y,r=4.178)=>[r*sin(mid+.203*u),y,r*cos(mid+.203*u)]
    const top=u=>18.27-1.47*(1.-Math.sqrt(Math.max(0,1.-Math.abs(u))))
    const uv=(u,y)=>[(k+.017+.966*(u+1)*.5)/4,(y-8.3)/10.05]
    for(let i=0;i<32;i++){
      const u=i/16-1,v=(i+1)/16-1,y=top(u),Y=top(v),sill=8.34
      face(glass,p(u,sill),p(v,sill),p(v,Y),p(u,y),uv(u,sill),uv(v,sill),uv(v,Y),uv(u,y))
      const edge=(m,x0,x1,r0,r1)=>face(m,p(u*(1+x0),y+x0,r0),p(v*(1+x0),Y+x0,r0),p(v*(1+x1),Y+x1,r1),p(u*(1+x1),y+x1,r1))
      edge(dark,-.018,.05,4.184,4.31)
      edge(trim,.05,.13,4.31,4.39)
      edge(trim,.13,.2,4.39,4.16)
      edge(stone,.2,.23,4.16,4.07)
      for(const h of [10.01,13.49,15.04]){
        face(dark,p(u,h,4.19),p(v,h,4.19),p(v,h+.024,4.19),p(u,h+.024,4.19))
      }
    }
    for(let s of [-1,1]){
      const a=mid+s*.208
      collar(dark,a,4.18,[[8.17,.058],[16.82,.058]],8)
    }
    collar(bronze,mid,4.22,[[18.17,.032],[18.52,.132],[18.71,.03]],6)
  }
  for(const [mat,data] of buckets){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(data.pos,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2))
    geo.computeVertexNormals();geo.computeBoundingSphere()
    const mesh=new T.Mesh(geo,mat)
    mesh.receiveShadow=mesh.castShadow=mat!==glass
    root.add(mesh)
  }
  updates.push(t=>clock.value=t)
}
