import {fountain} from './fountain.js'
// The outer ward, retaining wall and gardens beyond the library.
import {masonryKit,wardPanes} from './bridge.js'
export function build(ctx) {
  const {THREE:T,scene,materials,rect,circle,updates}=ctx
  const {stone,trim,roof}=materials
  const pane=wardPanes(T)
  const fuel=(x,z)=>[0,.23,.55,1,1.56][Math.floor((.5+.499*Math.sin(x*3.23+z*.63))*5)]
  const {box,drum,arch,tau,finish,growth,face}=masonryKit(ctx)
  const bronze=new T.MeshStandardMaterial({color:0xb4823e,metalness:.44,roughness:.37})
  const iron=new T.MeshStandardMaterial({color:0x332c2b,metalness:.43,roughness:.52})
  function pinnacle(x,z,h,s){
    drum(roof,x,z,h,h+s*.18,s*1.19,s*1.22,8,true)
    drum(roof,x,z,h+s*.18,h+s*.59,s*1.22,s*.88)
    drum(roof,x,z,h+s*.59,h+s*3.29,s*.88,.049)
    drum(bronze,x,z,h+s*3.26,h+s*3.49,s*.074,.016)
  }
  function bastion(x,z,r,h) {
    circle(x,z,r*1.09)
    const e=40+h
    drum(stone,x,z,23,39.48,r*1.38,r*1.04)
    drum(trim,x,z,39.48,40.26,r*1.11,r,8,true)
    drum(stone,x,z,40.26,e,r)
    drum(trim,x,z,e-4.12,e-3.78,r*1.04,r*1.04,8,true)
    drum(roof,x,z,e-1.26,e,r,r*1.13)
    drum(trim,x,z,e-.61,e,r*1.12,r*1.18,8,true)
    pinnacle(x,z,e,r)
    if(r>2.67)growth(x,e-3.97,z,false,Math.max(3,h*.47),1,r*1.031)
    for(let i=0;i<4;i++){
      const c=Math.round(Math.cos(i*tau/4)),s=Math.round(Math.sin(i*tau/4))
      const X=x+r*c,Z=z+r*s
      const band=(m,y,h,w,d)=>box(m,X,Z,e+y,e+y+h,c?d:w,c?w:d)
      band(trim,-3.74,2.54,r*.46,.15)
      band(iron,-3.62,2.18,r*.344,.2)
      band(pane(fuel(X,Z)),-3.41,1.76,r*.229,.22)
      band(trim,-3.46,1.82,.079,.25)
      band(trim,-2.49,.11,r*.28,.27)
      const u=x+c*r*.73+s*r*.31,v=z+s*r*.73-c*r*.31
      drum(stone,u,v,40,e-1,.37)
      drum(trim,u,v,e-2,e-1,.41,.61,8,true)
    }
  }
  function sconce(x,z,h,s=1){
    drum(iron,x,z,h,h+.38*s,.28*s,.14*s,6,true)
    drum(iron,x,z,h+.38*s,h+.63*s,.14*s,.32*s,6,true)
    drum(pane(fuel(z,x)),x,z,h+.63*s,h+1.48*s,.244*s,.29*s,6)
    drum(iron,x,z,h+1.48*s,h+2*s,.38*s,.042*s,6,true)
  }
  // Each section is kept straight through the gateway for easy pedestrian
  // access to the east pitch, western woodland and northern courtyards.
  function wall(axis,k,a,b,south=false) {
    const p=(t,d=0)=>axis?[k+d,t]:[t,k+d]
    const span=(m,u,l,r,w,d)=>box(m,...p(u),l,r,axis?d:w,axis?w:d)
    const n=Math.ceil((b-a)/2.56),step=(b-a)/n
    const q=(a+b)*.5
    span(stone,q,south?25:33,40.95,b-a,1.66)
    span(trim,q,39.61,40.22,b-a,2.04)
    span(trim,q,40.88,41.13,b-a,1.89)
    rect(...p(q),axis?1.82:b-a,axis?b-a:1.82)
    for(let i=0;i<n;i++){
      const u=a+(i+.5)*step
      if(i%4===2){
        span(stone,u,32,41.75,1.71,2.38)
        span(trim,u,41.68,41.94,1.94,2.51)
        if(i%8===2)sconce(...p(u+.11*Math.sin(k+u)),41.94,.79+.064*Math.sin(.53*u))
        if(south)drum(stone,...p(u,1),22,40.27,2.13,1.18)
      } else {
        const damage=Math.sin(k*8+u*.941)
        const cap=damage>.96?41.38:41.74+.046*damage
        span(stone,u,41.1,cap,step*.53,1.63)
        if(damage<.96)span(trim,u+.044*damage,cap-.06,cap+.12,step*.61,1.83)
      }
    }
  }
  function gate(axis,k,center) {
    const p=t=>axis?[k,t]:[t,k]
    arch(...p(center),axis,43.91,3.93,4.63,1.72,49.39,.94)
    box(trim,...p(center),49.29,49.64,axis?2.28:8.41,axis?8.41:2.28)
    for(const s of [-1,1])bastion(...p(center+s*5.79),2.01,10.82)
    for(let i=-2;i<=2;i++){
      box(stone,...p(center+1.51*i),49.6,50.26,axis?1.63:.81,axis?.81:1.63)
      box(trim,...p(center+1.51*i),50.23,50.47,axis?1.87:.97,axis?.97:1.87)
    }
  }
  for(const [x,z] of [[-75.8,6],[75.8,22]]){
    wall(true,x,-64.81,z-5.79)
    wall(true,x,z+5.79,71.37)
    gate(true,x,z)
  }
  gate(false,-64.81,-65.04)
  wall(false,-64.81,-75.8,-70.83)
  wall(false,-64.81,-59.25,75.8)
  wall(false,71.37,-75.8,0,true)
  wall(false,71.37,53,75.8,true)
  for(const [x,z,r,h] of [[-75.8,71.37,3.85,14.6],[75.8,71.37,3.28,12.85],
    [-75.8,-64.81,2.64,10.31],[75.8,-64.81,3.43,15.4],[-75.8,-30,2.78,8.36],
    [-75.8,43,2.56,9.25],[75.8,-14,2.7,8.35],[-34,71.37,2.72,9.17],
    [1,-64.81,2.42,9.82],[55.26,71.37,2.12,7.65]])bastion(x,z,r,h)

  // Processional path from the gate to the library and covered galleries.
  const sandstone=stone.clone()
  sandstone.color.multiplyScalar(.92)
  function way(x,z,w,d,vertical=false) {
    const y=vertical?40.036:40.019
    box(sandstone,x,z,39.94,y,w,d)
    for(const s of [-1,1]) {
      const X=x+(vertical?s*(w/2-.28):0),Z=z+(vertical?0:s*(d/2-.28))
      box(trim,X,Z,y-.023,y+.012,vertical?.37:w,vertical?d:.37)
    }
  }
  way(-38,54,76,7.8)
  way(-50,52.22,7.82,36.36,true)
  way(-70.8,1.1,6.49,115.72,true)
  way(-68.81,-58.62,10,6.09)
  way(-65.04,-61.07,6.25,7.8,true)
  way(-74,6,4.25,6.3)
  way(-27,18.22,6.46,65.04,true)
  way(-13.49,36.88,27.04,6.67)
  way(-31.5,-21.67,6.45,14.77,true)
  way(-29.23,-13.4,11.5,4.7)
  way(57.97,54,27.91,7.37)
  way(48.87,62.51,5.32,17.91,true)
  way(70.96,38.34,5.38,38.61,true)
  way(73.04,22,6.25,6.03)
  way(46.16,24.29,6.91,53.77,true)
  way(57.64,37.85,23.41,6)
  way(5.75,18.58,5.38,47.25,true)

  // The covered walk has a weathered slate coping and a narrow row of
  // illuminated arrow slits below the parapet.
  function gallery(x,z,count) {
    const step=6.11,d=step*count
    for(let j=0;j<=count;j++) {
      const u=x+step*j
      for(const k of [-1,1]){
        const v=z+k*2.16
        circle(u,v,.79)
        drum(trim,u,v,39.98,40.53,.82,.66,8,true)
        drum(stone,u,v,40.53,43.29,.48)
        drum(trim,u,v,43.29,43.62,.48,.7)
        box(trim,u,v,43.62,43.86,1.39,1.39)
        box(stone,u,v,43.85,47.57,.96,.96)
        box(trim,u,v,47.52,49.36,1.13,1.13)
        pinnacle(u,v,49.36,.62)
        if(j<count){
          const a=u+step/2
          arch(a,v,false,43.84,(step-.96)/2,2.97,.93,47.57,.55,7)
          for(let i=-2;i<=2;i++) {
            box(stone,a+i*.94,v,47.82,48.81,.68,.92)
            box(trim,a+i*.94,v,48.77,48.89,.76,1.03)
          }
        }
      }
      arch(u,z,true,43.84,1.68,2.24,.86,47.56,.45,6)
      if(Math.cos(u*4.52)<.39)growth(u,47.93,z+2.65,false,3.41+1.28*Math.sin(u),1)
    }
    box(stone,x+d/2,z,47.45,47.76,d+.95,5.33)
    box(trim,x+d/2,z,47.72,48.02,d+1.34,5.69)
    box(roof,x+d/2,z,48.02,48.06,d-1.12,3.27)
  }
  gallery(-68.63,67.76,5)
  gallery(-29.41,67.76,4)

  let seed=3236
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  // A seamless, stippled yew ground for the clipped edges of each bed.
  const gardenMap=document.createElement('canvas')
  gardenMap.width=gardenMap.height=256
  const stipple=gardenMap.getContext('2d')
  stipple.fillStyle='#616650'
  stipple.fillRect(0,0,256,256)
  for(let i=0;i<2700;i++){
    const u=random()*256,v=random()*256,l=23+random()*76
    stipple.fillStyle='hsl('+(66+random()*35)+' 13% '+l+'%)'
    stipple.beginPath()
    stipple.ellipse(u,v,2+random()*4,1+random()*2,random()*tau,0,tau)
    stipple.fill()
  }
  const map=new T.CanvasTexture(gardenMap)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.set(.42,.42)
  const leaf=[0x344a2d,0x526935,0x757934,0x415d2a,0x3e512f].map(color=>new T.MeshLambertMaterial({color,map,side:T.DoubleSide}))
  const blooms=[0xbf7661,0xdbc17d,0xc799b9,0xb74e57].map(color=>new T.MeshLambertMaterial({color}))
  function topiary(x,z,h) {
    drum(iron,x,z,40,41.43,.149,.081,5)
    for(let i=0;i<4;i++){
      const y=41.03+i*h*.177,r=h*(.167-i*.021)
      drum(leaf[i],x,z,y,y+h*.079,r*.72,r,7,true)
      drum(leaf[i],x,z,y+h*.079,y+h*(i===3?.472:.365),r,.03,7)
      // The trimmed silhouette breaks up into individually inclined sprays.
      for(let j=0;j<22;j++){
        const a=tau*j*.3819+i,ca=Math.cos(a),sa=Math.sin(a)
        const o=(j%2)*.067+random()*.045
        const tip=r*(1.41+random()*.31-o*2.33)
        function at(d,u,b){return [x+ca*d-sa*u,y+(o+b)*h,z+sa*d+ca*u]}
        const m=leaf[Math.floor(random()*5)]
        const uv=[[0,0],[.4,.48],[1,1],[.6,0]]
        const base=at(.28*r,0,.19),end=at(tip,0,-.041)
        const fold=at(tip*.82,.015,.059)
        face(m,base,at(tip*.738,-.42*r,.009),end,fold,uv)
        face(m,base,fold,end,at(tip*.756,.39*r,.012),uv)
      }
    }
  }
  function garden(x,z,w,d) {
    rect(x,z,w,d)
    box(stone,x,z,39.93,40.37,w,d)
    box(trim,x,z,40.37,40.49,w+.13,d+.14)
    box(leaf[1],x,z,40.491,40.62,w-.39,d-.39)
    for(const s of [-1,1]) {
      box(leaf[0],x+s*(w*.5-.65),z,40.62,41.08,.64,d-1)
      box(leaf[0],x,z+s*(d*.5-.65),40.62,41.09,w-.71,.64)
      const reach=Math.min(1.1,(d-3)*.52)
      topiary(x+s*(w/2-1.58),z+reach*Math.sin(x+.71*z+s),3.74+random()*2.88)
    }
    for(let i=0;i<41;i++){
      const X=x+(w-2.37)*(random()-.5),Z=z+(d-2.37)*(random()-.5)
      const s=random()*.27+.12
      drum(leaf[i%5],X,Z,40.59,40.74+s,s,.039,4)
      for(let j=0;j<3;j++) {
        const r=.04+random()*.093
        drum(blooms[i%4],X+(random()-.5)*s,Z+(random()-.5)*s,40.58+s,40.8+s,r,.025,4)
      }
    }
  }
  for(const p of [[-60.9,43.71,9.1,9.34],[-39.1,43.71,9.1,9.34],
     [-60.9,61.55,9.1,4.64],[-39.1,61.55,9.1,4.64],
     [-21.91,61.55,10.2,4.64],[-9,61.55,10.2,4.64],
     [59.46,45.62,12.71,7.51],[59.46,62.91,11.65,6.36],
     [52.97,13.82,5.45,18.14],[-35.21,-36.23,8.49,7.55]])garden(...p)

  fountain(ctx,-14.42,44.83,true)
  finish('Outer ward and west garden')
}
