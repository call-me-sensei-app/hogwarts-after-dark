// Cabinet pictures for the stair tower. All figures and pigments are drawn
// locally, in successive glazes over a dark ground. No photographs or fonts.
// The tower and the west corridor hang pictures from the same collection.
const cabinets=new WeakMap()
export function portraits(T) {
 if(cabinets.has(T))return cabinets.get(T)
 const W=384,H=480,PI=Math.PI
 const cloths=['#394642','#6b3830','#273334','#513d2e','#374058','#30342d','#593732']
 const grounds=['#664328','#5b482d','#855e35','#70432b','#67543a']
 const cabinet=Array.from({length:16},(_,i)=>{
  const canvas=document.createElement('canvas')
  canvas.width=W;canvas.height=H
  const c=canvas.getContext('2d',{willReadFrequently:true})
  let seed=185017+i*78441
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const fill=(paint,a=1)=>{c.fillStyle=paint;c.globalAlpha=a;c.fill();c.globalAlpha=1}
  function shape(paint,p,a=1,line=0){
   c.beginPath();c.moveTo(p[0],p[1])
   for(let k=2;k<p.length;){
    if(p[k]==='L'){c.lineTo(p[k+1],p[k+2]);k+=3}
    else {c.bezierCurveTo(...p.slice(k,k+6));k+=6}
   }
   if(line){
    c.strokeStyle=paint;c.lineWidth=line;c.globalAlpha=a;c.stroke();c.globalAlpha=1
   }else fill(paint,a)
  }
  function oval(paint,x,y,w,h,a=1,tilt=0,line=0){
   c.beginPath();c.ellipse(x,y,w,h,tilt,0,2*PI)
   if(line){c.strokeStyle=paint;c.globalAlpha=a;c.lineWidth=line;c.stroke();c.globalAlpha=1}
   else fill(paint,a)
  }
  function wash(x,y,size,...colors){
   const g=c.createRadialGradient(x,y,0,x,y,size)
   colors.forEach((v,k)=>g.addColorStop(k/(colors.length-1),v))
   return g
  }
  const hair=['#97764f','#a39978','#332924','#42281c','#76523b','#302a23','#705138','#655849'][i%8]
  const cloth=cloths[i%7], ground=grounds[i%5], gilt='#d6ad65', dark='#160f0e', black='#0c0a09'
  const bearded=[0,1,4,6,8,12,15].includes(i),cap=[0,3,5,6,7,10,11,12,14].includes(i)
  const skin=['#eab983','#e8b582','#c18148','#f4cf9e','#bb754c'][i%5]
  c.fillStyle=wash(111,190,382,ground,'#332b20','#110e0a');c.fillRect(0,0,W,H)
  for(let j=0;j<430;j++)oval(j%2?gilt:black,r()*W,r()*H,1+r()*19,12+31*r(),.055*r(),r()-.7)
  // Heavy brocade drapery at one edge.
  if(i%3!==0)for(let j=0;j<6;j++){
   const x=199+26*j
   shape(j%2?black:cloth,[x,-7,x+34,99,x+115,145,x+126,371,'L',415,133,'L',403,-7],.47)
   shape(gilt,[x,-7,x+34,99,x+115,145,x+126,371],.19,3)
  }
  c.save()
  const flip=(i%4===0||i%4===3)?-1:1
  const scale=[.49,.6,.414,.51,.455,.45,.52,.47,.41,.59,.47,.42,.51,.49,.445,.56][i]
  c.translate(W*.5+(r()-.5)*58,104+77*scale+r()*14)
  c.scale(flip*scale*.91,scale)
  c.rotate(.09*(r()-.5))
  c.translate(-196,-196)
  // Lit edge of a studio column, worn stone base and two deep flutes.
  if(i%3!==2){
   const col=c.createLinearGradient(-174,0,-51,0)
   ;['#231509','#816040','#48372b','#221612','#3e2f1b'].forEach((a,j)=>col.addColorStop(j/4,a))
   c.globalAlpha=.64;c.fillStyle=col;c.fillRect(-174,-380,123,890)
   for(let k=0;k<8;k++){
    c.globalAlpha=.29;c.fillStyle=k%2?dark:gilt;c.fillRect(-174+k*15,-470,6,920)
    c.fillRect(-193-k*2,432+k*14,165+k*4,10)
   }
   c.globalAlpha=1
  }
  // The fall of the mantle extends into a dark velvet skirt. Light catches
  // the raised parts of long folds and the tassels of a rope belt.
  shape(wash(113,610,277,cloth,'#241b14',black),[68,330,49,615,-20,734,-116,1173,'L',568,1187,435,756,369,562,319,328])
  for(let j=0;j<39;j++){
   const x=56+288*r()
   shape(j%3?dark:gilt,[x,392,x-15,627,2*x-256,833,3*x-382,1149],j%3?.49:.096,3+18*r())
  }
  // Blackened wool, the outer mantle and gold chain of office.
  shape(wash(151,276,207,cloth,'#261f17',black),[88,267,115,251,149,251,164,217,'L',246,203,
   255,263,324,222,352,309,382,403,375,536,406,568,'L',-26,568,52,463,16,307,88,267])
  shape(wash(193,279,161,cloth,black),[234,212,262,258,323,228,335,305,304,304,241,366,213,474,'L',119,540,161,405,192,291,234,212])
  for(let j=0;j<13;j++){
   const x=56+r()*264
   shape(j%2?cloth:black,[x,286,x+5,351,x-37,436,x-47,540],.13,5+r()*19)
  }
  for(let j=0;j<3;j++)shape(gilt,[261+j*4,237,242+j*3,310,171+j*4,346,129+j*4,517],.36,1.6)
  for(let j=0;j<29;j++){
   const k=j/28,x=118+158*k,y=261-11*k+4*k*(1-k)*99
   oval(j%2?gilt:'#a57936',x,y,3.5,4.3,.79,-1+2*k,1.63)
   oval('#f5d591',x-1,y-4,1,1,.78)
  }
  for(let k=0;k<4;k++)oval([dark,gilt,black,cloth][k],190,367,14-3*k,19-3.3*k)
  oval(gilt,188,359,3,4,.88)
  // A robe with brocade edging, velvet sleeves, fur-lined cuffs and a
  // hand resting on different scholarly instruments from one study to the next.
  for(let j=0;j<6;j++)shape(j%2?dark:gilt,[24,555+j*4,141,569+j*4,274,582+j*4,373,533+j*4],.53,4)
  for(let j=0;j<43;j++){
   const t=j/42
   oval(gilt,39+312*t,564+39*t-50*t*t,3.3,5,.37,-.41)
  }
  const sleeve=wash(332,365,213,cloth,'#291c16',black)
  shape(sleeve,[225,488,278,403,249,274,329,272,409,278,411,413,447,511,
   471,605,272,616,158,592,'L',169,500])
  shape(wash(270,527,194,cloth,black),[180,512,278,530,337,424,411,466,437,466,450,503,425,541,378,603,222,605,166,588])
  for(let j=0;j<18;j++){
   const d=r()*110
   shape(j%3?black:gilt,[270,478+d,322,477+d,376,415+d,418,463+d],j%3?.39:.087,r()*9)
  }
  const hand=wash(105,497,93,skin,'#a96a3e','#432412','#1e130f')
  const mode=i%4
  if(mode===0){
    // Illuminated folio, page block and worn corners.
    shape('#4d2419',[-85,471,'L',83,505,'L',235,431,'L',228,529,'L',78,603,'L',-85,544])
    shape('#b08a5a',[-85,470,'L',79,501,'L',227,434,'L',225,455,'L',80,514,'L',-85,492])
    for(let k=0;k<12;k++)shape('#342418',[-77,470+k*1.6,'L',81,504+k*.8,'L',222,434+k*1.8],.56,1)
    shape(gilt,[-77,502,'L',76,534,'L',211,474,'L',208,511,'L',76,584,'L',-77,536,'L',-77,502],.48,2)
  }else if(mode===1){
    shape('#46230e',[-52,782,'L',68,188],.98,22)
    shape(gilt,[-46,782,'L',74,188],.8,4)
    for(let j=0;j<4;j++)oval(j%2?dark:gilt,68+j,189+j*6,18-j,4)
    oval(wash(58,150,58,'#ffdd90','#886536','#160d04'),70,165,23,23)
    oval(gilt,70,165,58,58,.7,5,3)
    oval(gilt,70,165,51,28,.67,-.5,4)
  }else if(mode===2){
    shape('#5d331b',[-272,677,'L',194,677,'L',185,730,'L',-259,730])
    for(let k=0;k<4;k++){
     const d=k*38
     shape(k%2?'#6b4a2a':'#4b2d1e',[-167+d*.15,677-d,'L',166-d*.14,677-d,'L',151-d*.14,640-d,'L',-165,640-d])
     shape('#a77c49',[-161,669-d,'L',83,669-d,'L',78,646-d,'L',-162,646-d])
     shape(gilt,[91,674-d,'L',90,645-d],.76,4)
    }
  }else{
    oval(wash(-67,551,121,'#d5ab6e','#745233','#17130e'),-48,603,104,104)
    for(let j=1;j<=7;j++)oval(gilt,-48,603,104,15*j,.39,-.39,1.7)
    oval(gilt,-48,603,123,123,.6,-.39,6)
    oval('#aa8045',-48,603,126,28,.68,-.39,6)
  }
  c.save()
  c.translate(31,mode===1?-54:0)
  if(mode===1)c.rotate(.19)
  shape(hand,[167,515,111,489,74,463,40,482,'L',-3,484,'L',-27,510,'L',35,500,
   85,520,104,556,158,559])
  for(let f=0;f<4;f++){
    const y=488+f*8,x=56-f*5
    shape(wash(x+23,y,59,f===0?'#ca925e':'#88552d','#341907'),[x+58,y+12,x+3,y-20,x,y+3,x-39,y,
     'L',x-56,y+30,'L',x-47,y+29,'L',x-32,y+10,x,y+11,x+27,y+28,x+53,y+30])
    shape('#f3be70',[x-37,y+2,'L',x,y+3,'L',x+28,y+12],.47,2)
  }
  c.restore()
  for(let k=0;k<14;k++){
    const q=k*6
    oval(k%2?'#b58745':'#654422',179-q*.18,503+q,17,6,.73,.28)
    oval('#ddc699',155-q*.18,503+q,13,7,.32,-.4)
  }
  // Pleated linen collar with painted shadows between the folds.
  if(i%4!==2){
   for(let j=0;j<66;j++){
    const a=j*.092
    const x=193+82*Math.cos(a), y=241+23*Math.sin(a)-.15*(x-193)
    oval('#716759',x,y,7,17,.99,a-.43)
    oval('#d4c4a6',x-1,y-2,3.3,16,.92,a-.45)
    oval('#f6e5c4',x-2,y-6,1.7,8,.63,a-.45)
   }
  }else shape('#ad916c',[125,245,152,267,232,250,267,218,'L',256,264,'L',159,316],.8)
  shape(wash(151,236,85,'#b47b50','#361d11','#1b120d'),[168,184,'L',156,232,181,274,235,241,242,216,'L',235,161])
  // Profile, underpainting, scumbled cheek and the broken edge of a lip.
  c.translate(192,174)
  c.rotate((r()-.5)*.55)
  c.scale(.77+.19*r(),.87+.11*r())
  c.translate(-192,-174)
  oval(dark,210,141,80,83)
  if(![0,2,5,7,8,10,12,14].includes(i)){
  const nose=110+r()*6
  const profile=[158,89,131,99,127,124,127,142,129,149,124,152,128,158,
    124,169,nose+4,178,nose,183,nose-2,189,118,188,121,191,'L',119,200,'L',124,203,'L',121,208,
    128,213,128,211,127,220,126,238,148,234,166,229,190,222,214,209,226,182,
    248,165,257,134,237,103,220,84,189,76,158,89]
  shape(wash(135,134,92,skin,'#b87644','#66351b','#1b1009'),profile)
  c.save();c.clip()
  oval(wash(139,123,41,skin,'#ecc28500'),144,119,44,35)
  oval(wash(159,176,36,'#e0a270','#b9643e00'),155,176,41,29)
  oval(wash(153,152,27,'#4b2d1d','#331b0e00'),148,152,32,19,.83)
  shape('#f7d797',[126,154,128,167,123,175,nose+4,184,'L',102,180],.64)
  shape('#7a4326',[121,187,'L',137,182,'L',128,192,'L',117,195],.91)
  oval('#4b2817',129,187,4,1.7,.96,-.17)
  shape('#593026',[117,199,'L',128,198,'L',141,201,'L',116,203])
  shape('#d5876c',[120,204,'L',139,202,'L',127,208,'L',120,207])
  oval(skin,131,206,4,1,.71)
  oval(wash(133,221,17,skin,'#fad09000'),133,221,17,16,.65)
  c.save();c.translate(148,154);c.scale(.76,.7);c.translate(-148,-154)
  shape('#513324',[138,145,143,136,161,135,177,145,161,143,151,140,138,145])
  shape('#211413',[136,156,144,150,150,146,160,155,151,154,147,160,136,156])
  shape('#ebd7b2',[139,156,147,150,150,151,155,154,'L',145,157],.8)
  oval('#1d1510',143,154,3.2,3.2)
  oval('#fffbe9',142.6,152.75,.88,.86)
  shape('#c6925a',[140,164,144,160,156,161,164,157],.69,2)
  c.restore()
  oval(wash(150,152,31,'#281509','#34150600'),150,145,31,24,.51)
  oval(wash(154,202,31,'#602a16','#4b1e0c00'),154,202,31,32,.44)
  shape('#efc47c',[119,151,129,165,113,171,112,181],.41,2.3)
  shape('#793313',[142,186,146,197,151,200,148,208],.45,2.1)
  shape('#873b18',[131,131,134,129,143,126,161,132],.46,1.9)
  shape('#f4bd74',[131,137,139,133,143,132,163,135],.34,1.9)
  for(let k=0;k<330;k++){
    const x=114+r()*97,y=95+r()*132
    oval(k%3?skin:dark,x,y,1.4,3+r()*8,r()*.085,.42)
  }
  c.restore()
  }else{
   // Half-turned sitters. Model the far cheek and shorter, foreshortened
   // brow on the shadow side, then bring the brow and zygoma into the light.
   const half=[152,86,128,95,118,117,118,144,114,177,123,196,135,215,
    145,239,169,236,185,224,212,202,228,183,228,151,228,102,191,72,152,86]
   shape(wash(141,130,96,skin,'#b17643','#5e321c','#1a0e09'),half)
   c.save();c.clip()
   oval(wash(144,122,37,'#f7cf82','#ddaf5600'),141,120,46,42,.69)
   oval(wash(166,177,51,'#cc7c42','#69270900'),166,175,49,42,.61)
   oval(wash(135,173,25,'#e48036','#b34c0000'),135,173,27,30,.82)
   shape(wash(193,185,56,'#180b05','#4e170400'),[213,138,188,152,195,180,170,191,
     193,206,170,230,145,236,'L',235,196,'L',238,143])
   for(const [x,y,w] of [[131,152,9.4],[177,151,13.7]]){
    c.save();c.translate(x,y);c.scale(w*.091,1)
    oval(wash(0,-1,21,'#281207','#33180700'),0,-3,26,21,.95)
    shape('#3b1b09',[-14,-7,-7,-13,2,-12,14,-7],.87,3.8)
    shape('#140b08',[-10,2,-6,-3,3,-5,11,2,3,4,-3,4,-10,2])
    shape('#d9ad78',[-9,2,-4,-1,1,-2,9,2,5,3,-4,4,-9,2],.65)
    oval('#160d07',-2,.53,3.6,3.15)
    oval('#ffdb96',-.7,-.46,.89,.94,.86)
    shape('#f5b665',[-9,7,0,9,3,8,9,6],.44,1.75)
    c.restore()
   }
   shape('#441d0c',[155,148,157,166,166,171,164,181,'L',151,186,'L',143,182],.65)
   shape(wash(144,162,30,'#f0b66a','#b2622f'),[148,144,148,155,145,170,139,178,137,183,151,188,154,181,'L',154,154])
   oval('#fbd286',144,178,4.2,3,.73)
   oval('#341408',157,182,3.5,1.8,.72)
   oval(wash(157,218,27,'#a56433','#71350800'),157,217,26,24,.91)
   shape('#35140c',[141,199,151,195,160,198,177,200,158,203,151,202,141,199])
   shape('#bd623b',[143,201,'L',172,202,158,211,150,208,143,201],.68)
   oval('#f9c080',153,204,5.4,1.3,.61)
   for(let k=0;k<4;k++){
    shape('#f3bc6d',[138,121+k*5,151,116+k*5,165,118+k*5,173,120+k*5],.27,1.05)
   }
   c.restore()
  }
  oval(wash(215,170,22,'#ba7c48','#774024','#351d14'),217,177,12,18,.97,.25)
  oval('#41220f',214,178,6,10,.69,.18)
  oval(skin,212,167,3,6,.71,.23)
  function tress(x,y,len,bend,angle){
   c.save();c.translate(x,y);c.rotate(angle)
   for(let j=0;j<13;j++){
    const d=j*1.4+Math.sin(j*4)*1.81
    shape(j%5===1?gilt:j%4===0?dark:hair,[d,0,d+bend,len*.3,d-bend*.64,len*.81,d+bend*.39,len],j%5===1?.107:.76,1.1+r()*3.7)
   }
   c.restore()
  }
  if(!cap)oval(wash(192,88,93,hair,dark),206,103,71,42,.99,.18)
  for(let j=0;j<37;j++){
   const k=j/37
   tress(270-k*122,117-29*Math.sin(k*3.4),k<.39?91+71*r():44+22*r(),13+r()*24,k<.7?k*.35-.37:-1)
  }
  if(bearded){
   for(let j=0;j<26;j++){
    const k=j/26
    tress(192-65*k,167+61*Math.sqrt(k),41+12*r()+24*(i%3),5+8*r(),.55-k*.44)
   }
   for(let j=0;j<6;j++)tress(118+j*3,192,22+r()*17,5,-.74)
  }else{
   if(i%2)oval(wash(296,138,51,hair,dark),283,143,42,51)
   else for(let j=0;j<12;j++)tress(236+r()*41,159,61+64*r(),15,.07-r()*.5)
   oval(gilt,217,201,3,10)
   oval('#e5d2a7',217,213,4,6)
  }
  if(cap){
   const h=31+41*r()
   shape(wash(136,62,149,cloth,black),[102,105,85,83,118,h,159,h,242,2,299,74,310,121,
    233,123,201,104,130,117,'L',97,131])
   shape(gilt,[100,118,145,86,223,97,278,105],.64,2.5)
   oval('#b68d4f',194,93,7,9)
   oval('#efce83',192,90,3,3)
   if(i%2)for(let j=0;j<10;j++)tress(196,96,66+39*r(),7,-2.2+r()*.39)
  }
  c.restore()
  // Warm transparent earth glaze. The edge light is deliberately narrow,
  // leaving the eye socket and the unlit half of the face in soft shadow.
  const lightX=flip<0?238:151, lightY=111+60*scale
  c.fillStyle=wash(lightX,lightY,302,'#8c430500','#200c021e','#160b0642','#10070385');c.fillRect(0,0,W,H)
  c.fillStyle=wash(lightX,lightY,113,'#f6932e17','#f2a14a00');c.fillRect(0,0,W,H)
  // Arch or oval slips inside selected frames.
  if(i%3===1){
   c.fillStyle='#17130d';c.beginPath();c.rect(0,0,W,H)
   c.ellipse(192,240,177,224,0,0,2*PI);c.fill('evenodd')
   for(const d of [0,3,7,11])oval(gilt,192,240,177+d,224+d,.62,0,d===3?3:1)
  }
  c.fillStyle=wash(186,211,291,'#160f0900','#120e081f','#060402b5');c.fillRect(0,0,W,H)
  // Broad scumbles and short overlapping bristle marks. Pick up paint from
  // the underlying design and drag it along the contours of each colour mass.
  const under=c.getImageData(0,0,W,H).data
  for(let k=0;k<9200;k++){
   const x=7+Math.floor(r()*(W-15)),y=7+Math.floor(r()*(H-15)),q=4*(x+y*W)
   const dx=under[q+12]-under[q-12],dy=under[q+12*W]-under[q-12*W]
   const t=Math.atan2(dy,dx)+r()*.6-.3, extent=r()*6.3+1.2
   const color='rgb('+under[q]+','+under[q+1]+','+under[q+2]+')'
   oval(color,x,y,.42+r()*2.7,extent,.18+r()*.44,t)
  }
  // The brush changes direction a little on each short run. Preserve the
  // glints of the eye and necklace beneath linen tooth and age cracks.
  const pic=c.getImageData(0,0,W,H),data=pic.data,paint=data.slice()
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const p=(y*W+x)*4
   const step=Math.round((r()-.5)*3)
   const j=x>3&&x<W-4&&y>3&&y<H-4?p+step*4+(Math.round((r()-.5)*3)*W)*4:p
   const tooth=(r()-.5)*22+2.3*(x%2+y%2-1)
   for(let k=0;k<3;k++)data[p+k]=(paint[p+k]*.5+paint[j+k]*.5)*(k===0?1.28:k===1?.96:.74)+tooth
  }
  c.putImageData(pic,0,0)
  for(let k=0;k<160;k++){
   const x=r()*W,y=r()*H
   shape(k%3?black:gilt,[x,y,x+4,y+9,x-3,y+14,x+r()*14-7,y+24],.14,.63)
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const mat=new T.MeshBasicMaterial({name:'Oil on linen '+(i+1),map,color:0xffdfbd})
  // Broad, broken highlights in the varnish move with the viewing angle. The
  // two local directions stand in for the wall sconces flanking each bay.
  mat.onBeforeCompile=shader=>{
   const head='varying vec3 canvasEye,canvasNormal;\n'
   shader.vertexShader=head+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     canvasEye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
     canvasNormal=mat3(modelMatrix)*normal;
   `)
   shader.fragmentShader=head+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 Cn=normalize(canvasNormal), Cv=normalize(canvasEye);
     vec3 Cr=reflect(-Cv,Cn);
     vec3 Ct=cross(vec3(0.,1.,0.),Cn);
     float viewCos=clamp(dot(Cn,Cv),0.,1.);
     float shine=max(dot(Cr,normalize(Cn+.67*Ct-vec3(0.,.45,0.))),
                     dot(Cr,normalize(Cn-.67*Ct-vec3(0.,.45,0.))));
     float glaze=pow(max(shine,0.),29.)*(.026+.021*viewCos);
     float tooth=.74+.26*sin(vMapUv.y*153.+sin(vMapUv.x*52.));
     outgoingLight+=vec3(1.,.53,.22)*glaze*tooth+vec3(.003,.005,.009)*pow(1.-viewCos,2.);
     #include <opaque_fragment>
   `)
  }
  return mat
 })
 cabinets.set(T,cabinet)
 return cabinet
}
