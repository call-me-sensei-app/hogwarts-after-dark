// One metre-scale material library. UVs follow the length of architectural
// members. Raked light catches raised threads, dents and quarter-sawn grain.
import * as T from 'three'
let seed=714136
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
// Seamless, octave-spaced fields for stains much larger than individual pores.
function field(nx,ny){
 const a=Float32Array.from({length:nx*ny},rand)
 const sample=(x,y)=>a[(y%ny)*nx+x%nx]
 return (u,v)=>{
   const x=u*nx,y=v*ny,i=x|0,j=y|0
   let p=x-i,q=y-j
   p=p*p*(3-2*p);q=q*q*(3-2*q)
   return (1-q)*((1-p)*sample(i,j)+p*sample(i+1,j))+
     q*((1-p)*sample(i,j+1)+p*sample(i+1,j+1))
 }
}
// A tapered cut has a shadow, a freshly exposed lip and a frayed end.
// Wrap past the tile boundary so a split can run the length of a beam.
function nick(g,w,h,x,y,angle,len,width,depth,rough=1){
 const dx=Math.cos(angle),dy=Math.sin(angle),n=Math.ceil(3+len/8)
 let curl=0
 const pts=Array.from({length:n+1},(_,j)=>{
   curl=.85*curl+rough*(rand()-.5)*1.58
   return [x+len*dx*j/n-dy*curl,y+len*dy*j/n+dx*curl]
 })
 for(const ox of [-w,0,w])for(const oy of [-h,0,h]){
   if(x+ox+len<0||x+ox-len>w||y+oy+len<0||y+oy-len>h)continue
   for(const side of [1,0]){
     g.beginPath()
     for(const sign of [1,-1])for(let i=0;i<=n;i++){
       const j=sign>0?i:n-i
       const d=width*(side*.62+sign*(side?.27:.52)*Math.sin(Math.PI*j/n))
       g.lineTo(ox+pts[j][0]-d*dy,oy+pts[j][1]+d*dx)
     }
     g.closePath()
     g.fillStyle=side?'#fff3d9':'#181918'
     g.globalAlpha=depth*(side?.76:1)
     g.fill()
   }
 }
 g.globalAlpha=1
}
// A separate green-channel map keeps dry oxidised metal matte while its
// rubbed edges polish. The colour map also contains the fine tool marks.
function finish(map,oxidised){
 const c=map.image
 const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data
 const a=new Uint8Array(pixels.length)
 for(let i=0;i<a.length;i+=4){
   const l=pixels[i+1]
   a[i+1]=oxidised?Math.min(249,270-.77*l+rand()*16):
      Math.min(253,259-.33*l+rand()*22)
   a[i+3]=255
 }
 const t=new T.DataTexture(a,c.width,c.height)
 t.repeat.copy(map.repeat);t.flipY=true
 t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter
 t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true
 t.anisotropy=4;t.needsUpdate=true
 return t
}
function tile(w,h,s,t,draw){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 const g=canvas.getContext('2d')
 draw(g,w,h)
 const a=new T.CanvasTexture(canvas)
 a.wrapS=a.wrapT=T.RepeatWrapping;a.colorSpace=T.SRGBColorSpace
 a.repeat.set(s,t);a.anisotropy=8
 return a
}
const grain=tile(1024,512,.34,.96,(g,w,h)=>{
 const pix=g.createImageData(w,h),tau=Math.PI*2
 const sap=field(6,12),stain=field(4,5),fibre=field(29,165)
 const knots=[[.215,.384,.12,.053],[.771,.18,.054,.038],[.547,.828,.097,.063]]
 let m=0
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const u=i/w*tau,v=j/h*tau
  const U=i/w,V=j/h,b=sap(U,V),weather=stain(U,V),pore=fibre(U,V)
  const px=Math.sin(u*3.+.48*Math.sin(2*v))
  let knot=0,bend=0
  for(const [x,y,rx,ry] of knots){
    const dx=(U-x)/rx,dz=(V-y)/ry
    const k=Math.exp(-dx*dx-dz*dz)
    bend+=k*dz*.28;knot+=k*k
  }
  const f=v+.043*Math.sin(u+v*3)+.006*Math.sin(u*5+v*7)+bend+.05*b+.005*pore
  const wave=.5+.5*Math.cos(f*29+1.8*Math.sin(f*4))
  const rings=Math.sin(f*110+2*Math.sin(f*9))*.6+Math.sin(f*212+px)*.4
  const d=200-35*wave**4+18*rings+16*Math.sin(f*6+px*.61)-76*knot+
    51*(rand()-.5)+40*(weather-.5)+36*(pore-.5)+21*(b-.5)
  pix.data[m++]=d+3;pix.data[m++]=d;pix.data[m++]=d-6;pix.data[m++]=255
 }
 g.putImageData(pix,0,0)
 for(let i=0;i<7600;i++){
  g.fillStyle=i%3?'#251e1a37':'#fffaec53'
  const x=rand()*w,y=rand()*h,l=2+rand()**3*80
  g.fillRect(x,y,l,rand()*1.6);g.fillRect(x-w,y,l,.7)
 }
 for(let i=0;i<73;i++){
   const x=rand()*w,y=rand()*h,len=17+rand()**2*174,a=(rand()-.5)*.137
   nick(g,w,h,x,y,a,len,.56+rand()*1.38,.34+rand()*.42)
   if(i%2)nick(g,w,h,x+.35*len,y+.35*a*len,a+.16*(rand()-.5),len*.42,.81,.49)
 }
 for(let i=0;i<28;i++){
   const x=rand()*w,y=rand()*h,a=(rand()-.5)*2.6
   for(let j=0;j<6;j++)nick(g,w,h,x+rand()*14,y+rand()*14,a+rand()*.14,6+rand()*29,.4+rand()*1.1,.37,.36)
 }
})
const bronze=tile(512,512,.96,.96,(g,w,h)=>{
 const oxidise=field(6,7),flake=field(26,24),pit=field(112,112)
 const pix=g.createImageData(w,h),data=pix.data
 for(let i=0;i<4*w*h;i+=4){
   const u=(i/4%w)/w,v=Math.floor(i/4/w)/h
   const f=flake(u,v),p=pit(u,v),b=oxidise(u,v)
   const weather=Math.min(1,Math.max(0,5.1*(.59*b+.24*f+.17*p-.578)))
   const l=211+46*(p-.5)+29*(f-.5)+46*(rand()-.5)
   data[i]=l-135*weather
   data[i+1]=l-62*weather
   data[i+2]=l-8-47*weather
   data[i+3]=255
 }
 g.putImageData(pix,0,0)
 for(let i=0;i<2300;i++){
   g.fillStyle=rand()<.72?'#262b2961':'#fff4db82'
   const r=rand()**5*1.7+.35
   g.beginPath();g.arc(rand()*w,rand()*h,r,0,Math.PI*2);g.fill()
 }
 for(let i=0;i<138;i++){
   const x=rand()*w,y=rand()*h,a=rand()*Math.PI
   for(let j=0;j<3;j++)nick(g,w,h,x+rand()*6,y+rand()*6,a+rand()*.1,9+rand()**3*62,.38+rand()*.85,rand()*.64,.18)
 }
})
const grainFinish=finish(grain,false),bronzeFinish=finish(bronze,true)
export function ageOak(...mats){
 for(const m of mats)Object.assign(m,{map:grain,bumpMap:grain,bumpScale:.016,roughnessMap:grainFinish,roughness:.84})
}
export function metalwork(...mats){
 for(const m of mats)Object.assign(m,{map:bronze,bumpMap:bronze,bumpScale:.0045,roughnessMap:bronzeFinish,roughness:.85})
}
export function runner(m){
 const rug=tile(512,512,1.25,1.25,(g,w,h)=>{
  g.fillStyle='#23333b';g.fillRect(0,0,w,h)
  for(let x=0;x<=512;x+=128)for(let y=0;y<=512;y+=128){
   g.save();g.translate(x,y)
   for(let i=0;i<8;i++){
    g.rotate(Math.PI/4)
    g.strokeStyle=i%2?'#6c6d5b':'#94836a'
    g.lineWidth=2.1;g.beginPath()
    g.moveTo(0,8);g.bezierCurveTo(4,31,29,30,0,i%2?78:55)
    g.bezierCurveTo(-29,30,-4,31,0,8);g.stroke()
    g.fillStyle='#88816b';g.fillRect(-2,24,4,7)
   }
   g.restore()
  }
  for(let i=0;i<512;i+=2){
   g.fillStyle='#0c131427';g.fillRect(0,i,w,1);g.fillRect(i,0,1,h)
  }
  for(let i=0;i<83000;i++){
   g.fillStyle=i%2?'#020b1357':'#f5efe025';g.fillRect(rand()*w,rand()*h,1+rand()*4,1)
  }
 })
 Object.assign(m,{map:rug,bumpMap:rug,bumpScale:.003,roughness:.96})
 m.color.set(0xd6d4ce)
 m.customProgramCacheKey=()=> 'brushed-runner'
 m.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 vWool;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nvWool=position;')
   shader.fragmentShader='varying vec3 vWool;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     // Wool bleached and crushed on the regularly travelled side of each stair.
     float woolRow=fract(sin(floor(vWool.y*6.)*1.75)*341.512);
     float woolLane=abs(mod(vMapUv.x*.8+1.56,3.2)-1.6+.11*sin(vWool.z*1.45));
     float woolWear=(1.-smoothstep(.12,.55,woolLane))*(.49+.43*woolRow);
     float woolNap=texture2D(map,vMapUv*1.79+vWool.y*.47).g;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.068,.074,.066),woolWear*min(.6,.13+woolNap*3.));
     diffuseColor.rgb*=.91+.11*woolRow;
   `)
 }
}
