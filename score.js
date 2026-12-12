// Between the Fells · an original score in D, clockwork and vaults edition.
// The browser synthesizes every sound here. There are no samples to fetch.
export const scoreDuration=321
export function compose(exploring=false){
 const rate=32000,count=(exploring?88:scoreDuration)*rate,TAU=2*Math.PI,{sin,cos,exp,pow,min,max,PI}=Math
 const left=new Float32Array(count),right=new Float32Array(count)
 let seed=36318
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const jitter=()=>rand()*2-1
 const hz=m=>440*2**((m-69)/12)
 const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
 const tables={}
 // Band-limited bowed, breath, choir and horn tones. Distinct body resonances
 // and moving bow positions keep the desk pairs from phasing in lockstep.
 function wave(note,voice,seat){
  const bin=Math.floor(note/3)*3+1,key=[bin,voice,seat].join(':')
  if(tables[key])return tables[key]
  const a=new Float32Array(2048),f=hz(bin),limit=min(82,Math.floor(11800/f))
  let power=0
  for(let h=1;h<=limit;h++){
   const f0=f*h
   const peak=(freq,width)=>1/(1+((f0-freq)/width)**2)
   const slope=1/(1+f0*f0/1340000)
   let weight
   if(voice==='wind')weight=(h===1?1:h===2?.18:h===3?.117:.1/h)*slope
   else if(voice==='reed')weight=(h%2?1:.29)*(.37+peak(496,273)+.28*peak(1460,415))*slope/h**.71
   else if(voice==='choir')weight=(.38+2*peak(455,83)+.96*peak(1020,122)+.87*peak(2460,280))/h**1.06
   else if(voice==='horn')weight=(.33+peak(396,302)+.22*peak(870,360))*exp(-f0/2500)/(h**.77)
   else weight=(.48+peak(298,70)+.74*peak(518,110)+.42*peak(930,155)+.51*peak(2490,540))*(.74+.26*sin(h*(.43+seat*.027)))/(h**.81*(1+(f0/3600)**2))
   weight*=1+jitter()*.11
   const p=rand()*TAU
   for(let i=0;i<2048;i++)a[i]+=weight*sin(p+i*TAU*h/2048)
   power+=weight*weight
  }
  for(let i=0;i<a.length;i++)a[i]/=Math.sqrt(power)
  tables[key]=a
  return a
 }
 function bow(start,tone,length,level,voice='bow',attack=.7,release=.84,pan=0){
  const seats=voice==='wind'||voice==='reed'?2:voice==='horn'?3:4
  const f=hz(tone)
  for(let s=0;s<seats;s++){
   const w=wave(tone,voice,s&1)
   const variation=voice==='wind'||voice==='reed'?.00085:voice==='horn'?.0014:.0039
   const freq=2048*f/rate*(1+variation*((s*2+1)/seats-1)*1.69)
   const p=pan+(s%2?1:-1)*(.26+.14*rand())
   const amp=level*(.9+.17*rand())/Math.sqrt(seats)
   const L=amp*Math.sqrt((1-p)*.5),R=amp*Math.sqrt((1+p)*.5)
   const from=Math.floor(rate*(start+rand()*.046)),end=min(count,Math.floor(from+rate*(length+release)))
   const vRate=TAU*(4.33+1.35*rand()),a=TAU*rand(),b=TAU*rand(),c=TAU*rand()
   let ph=rand()*2048,gain=0,step=freq
   for(let k=from;k<end;k+=96){
    const t=(k+96-from)/rate
    const breath=sin(t*1.91+a)+sin(t*4.723+c)+.54*sin(t*11.427+b)
    const env=smooth(t/attack)*smooth((length+release-t)/release)*(.83+.056*breath+.093*sin(PI*min(t/length,1)))
    const lfo=sin(t*vRate+b+.8*sin(t*4.354+a))
    const pitch=freq*(1+variation*(.34*breath+lfo*(.62+.45*sin(t*2.72+c))*smooth(t/.49))-.004*exp(-t*11))
    const dg=(env-gain)/96,dp=(pitch-step)/96
    const stop=min(k+96,end)
    for(let j=k;j<stop;j++){
     const i=ph|0,r=ph-i
     const x=gain*(w[i]+(w[(i+1)&2047]-w[i])*r)
     left[j]+=x*L;right[j]+=x*R
     gain+=dg;step+=dp;ph+=step
     if(ph>=2048)ph-=2048
    }
   }
  }
 }
 // Hammered bars, harp strings and suspended chimes as coupled damped modes.
 const bank={}
 function pluck(start,tone,volume,bell=false,pan=jitter()*.41){
  const id=tone+(bell?1000:0)
  let w=bank[id]
  if(!w){
   const f=hz(tone),shape=bell?[[1,1,1],[1.0016,.46,.94],[2.002,.18,.46],[2.995,.066,.48],[4.011,.13,.42],[5.368,.075,.23],[8.67,.046,.13],[.5,.12,.54]]:[[1,1,1],[2.00012,.37,.68],[3.001,.24,.45],[4.002,.085,.32],[5.003,.13,.26],[7.009,.1,.18],[8.02,.05,.12],[1.002,.4,.88]]
   const decay=bell?1.16:(.74+min(.51,140/f))
   w=bank[id]=new Float32Array(rate*4.2)
   for(const [harmonic,amplitude,duration] of shape){
    if(harmonic*f>=12000)continue
    const freq=f*harmonic*TAU/rate,weight=exp(-1/(duration*rate*decay))
    const two=2*cos(freq)*weight,sq=weight*weight
    let x=0,y=sin(freq)*amplitude
    for(let i=0;i<w.length;i++){
     w[i]+=y
     const c=two*y-x*sq;x=y;y=c
    }
   }
   let soft=0
   for(let i=0;i<w.length;i++){
    const t=i/rate
    soft+=.29*(jitter()-soft)
    w[i]=(w[i]+soft*.067*exp(-63*t))*smooth(t/(bell?.009:.005))*smooth((w.length-i)/12600)
   }
  }
  const k=Math.floor((start+jitter()*.014)*rate),L=volume*Math.sqrt(.5-.5*pan),R=volume*Math.sqrt(.5+.5*pan)
  for(let j=max(-k,0);j<min(count-k,w.length);j++){left[j+k]+=L*w[j];right[j+k]+=R*w[j]}
 }
 function drum(at,m,g){
  const i0=Math.floor(at*rate),f0=TAU*hz(m)
  let h=0
  for(let j=0;j<min(count-i0,rate*2.6);j++){
   const t=j/rate,p=f0*(t+.014*(1-exp(-t*23)))
   h+=.066*(jitter()-h)
   const x=g*(sin(p)*exp(-t*3.8)+(.46*sin(p*1.512)+.38*sin(p*1.91)+.12*sin(p*2.62))*exp(-t*6.2)+h*2.2*exp(-t*24))*smooth(t/.012)
   left[i0+j]+=x*.92;right[i0+j]+=x
  }
 }
 function swell(at,g,d=2.3){
  for(const [channel,lag] of [[left,0],[right,.014]]){
   let a=0,b=0
   const begin=Math.floor((at-d+lag)*rate)
   for(let j=max(0,-begin);j<min((d+3.8)*rate,count-begin);j++){
    const t=j/rate-d,x=jitter()
    a+=.37*(x-a);b+=.043*(a-b)
    channel[begin+j]+=g*(a-b)*(t<0?smooth(1+t/d)**3:exp(-t*1.8))
   }
  }
 }
 // Voicings are written from the bass desk upwards.
 const chords={
  d:[38,45,53,57,64,69], b:[34,41,50,57,62,65], f:[33,41,48,53,60,65],
  ff:[29,41,48,57,60,69], c:[36,43,52,55,62,67], g:[31,43,50,58,62,69],
  a:[33,45,52,57,60,64], as:[33,45,52,55,62,64], A:[33,45,52,55,61,64],
  e:[39,46,51,55,62,67], h:[34,46,53,58,62,69], D:[38,45,54,57,64,69],
  s:[38,45,50,55,62,69], fs:[36,41,48,53,57,65], m:[34,41,50,53,60,65],
  low:[26,38,45,50,57,64], mist:[27,39,46,51,58,62], ca:[40,43,48,55,60,67]
 }
 function melody(origin,unit,series,v=.22,voice='bow',pan=-.19){
  let at=origin
  for(const [note,beats,velocity=1] of series){
   const dur=beats*unit
   if(note)bow(at,note,dur*.95,v*velocity,voice,min(dur*.41,.39),min(.6,dur*.64),pan)
   at+=dur
  }
 }
 // Flexible phrase lengths place each orchestral change on a camera cut.
 function passage(t,measure,seq,levels,motion=0,choir=.08){
  for(let b=0;b<seq.length;b++,t+=measure){
   const chord=chords[seq[b]],l=levels[b],pulse=measure/8
   const gain=[.47,.29,.325,.3,.31,.23]
   chord.forEach((m,i)=>{
    bow(t+.014*i,m,measure*.995,gain[i]*l,'bow',min(.73,measure*.28),.72,[0,-.21,.38,-.36,.2,-.29][i])
    if(i>2&&choir)bow(t+.18,m+12,measure*.91,choir*l,'choir',.89,1.2,.09)
   })
   if(motion){
    const order=b%2?[1,2,4,3,5,4,2,3]:[0,2,3,4,2,5,3,4]
    order.forEach((i,j)=>{
     pluck(t+j*pulse,chord[i]+(i===0?24:12),l*motion*(j===0?.86:j%2?.41:.58))
    })
   }
  }
 }
 function stars(at,beat,arr,v){
  for(let i=0;i<arr.length;i++)if(arr[i])pluck(at+i*beat,arr[i],v*(1-.26*rand()),true)
 }
 if(exploring){
  // Lantern Watch. In free travel there is no edit list. Leave space for
  // footsteps, the actual locomotive, air and water in the listener's room.
  passage(.05,5,['low','d','m','as'],[.25,.32,.27,.25],0,.063)
  melody(1.2,1.25,[[62,3],[65,1],[64,4],[0,1],[57,2],[60,3]],.11,'reed',-.24)
  stars(4,1.23,[81,0,0,74,0,0,0,0,77,76,0,69],.093)
  passage(20,4,['b','ca','g','s','d'],[.33,.35,.4,.34,.21],.15,.055)
  melody(20.8,1,[[50,4],[52,3],[55,1],[57,4],[55,2],[53,3]],.159,'bow',.2)
  melody(29,1,[[69,2],[70,2],[69,3],[65,1],[64,3]],.083,'wind',-.41)
  passage(40,5.5,['mist','h','f','as'],[.27,.31,.34,.37],0,.135)
  stars(41.5,1.4,[74,0,0,70,0,0,0,0,72,0,81,0,0,0,79],.104)
  melody(48,1.4,[[50,2],[53,3],[57,2],[55,2],[52,1]],.121,'horn',.29)
  passage(62,5,['m','c','a','d'],[.35,.28,.246,.21],.101,.052)
  melody(63,1.25,[[62,2],[65,2],[64,3],[60,1],[57,3],[62,4]],.112,'bow',-.25)
  pluck(80.4,69,.11,true);bow(80,38,3,.144,'bow',1.02,2.8)
 }else{
 // 0–22. Wind off the lake and an opening string arch over an uncovered ninth.
 passage(.02,3.49,['d','b','f','c'],[.49,.64,.72,.51],.37,.094)
 drum(.14,38,.41);swell(.2,.064)
 melody(1,.875,[[69,2],[72,1],[74,3],[77,1],[76,2],[72,1],[67,3]],.24)
 melody(.12,3.46,[[50,1],[53,1],[57,1],[52,1]],.21,'horn',.23)
 stars(.65,.875,[81,0,0,84,86,0,0,81,0,0,0,79,0,76],.19)
 passage(14,8/3,['d','a','m'],[.39,.32,.41],.5,0)
 melody(14.06,2/3,[[65,2],[64,1],[62,1],[60,3],[0,1],[62,1],[65,1],[69,2]],.155,'wind',.26)
 stars(14.6,.68,[81,77,0,0,76,0,72,0,74],.18)
 // 22–28. The note of the whistle bends as the valve opens, then falls
 // away as the engine draws level. The hillside throws back two faint calls.
 function whistle(start,duration,amp){
  let p=0,q=0,hiss=0,vapour=0,pressure=0,edge=0
  const i0=Math.floor(start*rate)
  for(let i=0;i<(duration+.5)*rate;i++){
   const t=i/rate,k=i0+i
   const air=jitter()
   pressure+=.0014*(air-pressure)
   hiss+=.32*(air-hiss)
   vapour+=.025*(hiss-vapour)
   edge+=.58*(air-edge)
   const opening=smooth(t/.18),closing=smooth((t-duration+.07)/.31)
   const drift=.003*sin(31*t)+.0023*sin(18*t)+.066*pressure
   const freq=589*(1.036-.073*(1-opening)-.041*closing-.041*t/duration+drift)
   p+=TAU*freq/rate;q+=TAU*freq*.5021/rate
   const whistle=sin(p)+.21*sin(2*p)+.12*sin(3*p)+.39*sin(q)+.29*sin(2*q)+.136*sin(5*q)
   const breath=(hiss-vapour)*.94+(edge-hiss)*.39
   const x=amp*((.89+pressure*2.7)*opening*(1-closing)*whistle+
    breath*smooth(t/.05)*smooth((duration+.48-t)/.48))
   left[k]+=x*.86;right[k]+=x*.64
   left[k+6007]+=x*.126;right[k+6159]+=x*.213
   right[k+11837]+=x*.083;left[k+12183]+=x*.079
  }
 }
 function locomotive(){
  // Four exhaust strokes per wheel turn. The driver's radius, piston
  // phase and travel match the side-on tracking shot in train.js.
  const k0=21*rate
  let a=0,b=0,c=0,d=0,l=0,r=0
  for(let i=0;i<11*rate;i++){
   const k=k0+i,t=i/rate
   const approach=smooth(t/2.1)*smooth((7.85-t)/1.56)
   const offset=4.5-1.5*(t-1)
   const crank=4*(-offset/.905-1.04)/TAU
   const beat=crank-Math.floor(crank),wheel=crank-2*Math.floor(crank/2)
   const exhaust=(.5+.5*cos(TAU*beat))**3
   const vent=smooth((t-6.37)/.19)*smooth((10.45-t)/2.84)
   const pan=-.34+.85*smooth((t-1)/5.25)
   const n=jitter()
   a+=.006*(n-a);b+=.03*(n-b);c+=.21*(n-c);d+=.58*(n-d)
   l+=.27*(jitter()-l);r+=.27*(jitter()-r)
   const pulse=approach*exhaust*.82
   const hiss=(d-c)*.24+(c-b)*.46
   const bed=approach*(a*.81+(b-a)*.34)+pulse*(a*1.37+(b-a)*1.92+hiss*.69)
   const steam=vent*(.22+.19*exp(-max(t-6.4,0)))*(1+.09*sin(t*16))
   let joint=0
   for(const at of [.15,.53]){
    const age=wheel-at
    if(age<0||age>.32)continue
    joint+=exp(-age*18)*(.13*sin(age*179)+.08*sin(age*479)+.28*c)
   }
   const noise=bed*.73+hiss*steam+joint*approach*.72
   left[k]+=noise*(1+pan)+.16*l*steam
   right[k]+=noise*(1-pan)+.16*r*steam
  }
  whistle(22.56,1.39,.193);whistle(24.43,.63,.14)
 }
 locomotive()
 passage(22,3,['d','b'],[.366,.43],.15,.041)
 bow(22.07,50,5.51,.108,'horn',.52,1.1,.29)
 // 28–32. A small rising celesta figure threads the station pillars.
 passage(28,2,['g','c'],[.35,.44],.41,.025)
 stars(28.12,.25,[74,0,79,0,82,0,81,79,76,0,79,84,0,86],.164)
 // 32–37. High strings and distant handbells over the snowbound roofs.
 swell(32,.066,1.38)
 passage(32,2.5,['ff','h'],[.59,.55],.33,.145)
 melody(32,.625,[[72,2],[76,1],[77,1],[74,2],[69,1],[70,1]],.173)
 stars(32,.3125,[84,0,0,0,88,0,89,0,86,0,0,0,81,0,82],.213)
 // 37–45. The same figure on a wooden flute, with a light six-beat sway.
 passage(37,2,['f','g','d','c'],[.4,.39,.41,.47],0,.065)
 melody(37,1/3,[[69,3],[72,2],[69,1],[70,3],[67,2],[62,1],[65,3],[69,2],[74,1],[72,3],[67,2]],.164,'wind',.21)
 for(let j=0;j<4;j++){
  const t=37+j*2,keys=chords[['f','g','d','c'][j]]
  for(const [tick,k] of [[0,1],[1,3],[2,4],[3,5],[5,4]]){
   pluck(t+tick/3,keys[k]+12,k===1?.173:.102,false,-.31)
   if(tick===3)pluck(t+tick/3,keys[k]+24,.111,true,.37)
  }
 }
 // 45–54. The horn takes the tune uphill. A two-second pickup crosses
 // the first pillars of the viaduct, then the original march resumes.
 passage(45,3,['b','ff','g'],[.48,.59,.55],.38,.064)
 melody(45,.75,[[58,2],[62,1],[65,1],[69,2],[65,2],[67,2],[62,2]],.186,'horn',.2)
 stars(45,.75,[74,0,0,77,81,0,77,0,79,0,74,70],.153)
 passage(54,2,['A'],[.49],.41,.037)
 bow(54,61,1.75,.157,'horn',.23,.47,.18)
 // 56–74. Footfalls on the causeway, with an answer from the horns.
 passage(56,3,['d','b','g','c','as','A'],[.46,.55,.62,.66,.59,.67],.46,.06)
 melody(56,.75,[[57,2],[60,1],[62,3],[65,2],[67,3],[65,1],[64,2],[60,2],[62,4],[61,3.5]],.23,'horn')
 for(let j=0;j<6;j++){drum(56+j*3,38,[.29,.24,.36,.28,.39,.42][j]);drum(58.25+j*3,33,.14)}
 // 74–96. Choir entering the candlelit nave. Rising harp harmonics in the tower.
 swell(74,.14);drum(74,38,.61)
 passage(74,3,['d','h','ff','c'],[.84,.8,.7,.51],.27,.155)
 melody(74,.75,[[74,2],[77,1],[76,1],[74,3],[69,1],[72,3],[69,1],[67,3]],.264)
 stars(74,.375,[86,0,0,0,89,88,0,0,86,0,0,0,0,0,81,0,84,0,0,0,0,81,0,0,79],.22)
 passage(86,2.5,['g','d','b','as'],[.43,.41,.55,.41],.53,.03)
 for(let j=0;j<4;j++){
  const n=[[62,67,70,74],[65,69,74,76],[65,69,70,74],[64,67,69,74]][j]
  stars(86+j*2.5,.3125,[n[0],0,n[1],n[2],n[3],0,n[2]+12,0],.15)
 }
 // 96–102. The chamber phrase pauses at the dormitory threshold.
 passage(96,3,['d','a'],[.36,.28],.28,.024)
 melody(96,.75,[[62,3],[57,1],[60,3],[0,1]],.156,'wind')
 stars(96,.75,[74,0,81,77,76,0,0,72],.23)
 // 102–110. A low D pedal under the gallery. A narrow choir cluster
 // moves in contrary motion and the last bell comes back from the vault.
 drum(102,26,.29)
 bow(102,26,7.16,.161,'bow',.52,1.36,.02)
 bow(102,38,6.89,.104,'horn',1.71,1.63,-.29)
 bow(102,45,3.95,.083,'bow',1.3,1.18,.19)
 bow(102.12,65,4.6,.104,'choir',2.02,1.31,-.31)
 bow(102.5,64,3.47,.06,'choir',1.56,1.23,.35)
 bow(105.41,63,3.86,.084,'choir',1.88,1.15,-.34)
 bow(105.74,58,3.74,.102,'choir',1.82,1.07,.34)
 bow(106.1,43,3.2,.088,'bow',1.11,.92,-.23)
 for(const [t,m,pan] of [[102.24,81,-.47],[104.69,74,.29],[107.78,79,-.35]]){
  pluck(t,m,.13,true,pan)
  pluck(t+.329,m,.054,true,-pan)
  pluck(t+.716,m,.026,true,pan)
 }
 swell(109.99,.034,2.28)
 function vaults(){
  // A strike excites both a short burst of grit and the resonant modes of
  // the material. Decay varies from a latch to the clock's large bronze bell.
  function knock(at,f,d,g,pan,metal=0){
   const k=Math.round(at*rate),n=Math.round(d*rate),lg=g*Math.sqrt(.5-.5*pan),rg=g*Math.sqrt(.5+.5*pan)
   let grit=0,lo=0
   for(let i=0;i<n;i++){
    const t=i/rate,p=f*TAU*t,e=exp(-4*t/d)
    grit+=(.18+.52*metal)*(jitter()-grit)
    lo+=.064*(grit-lo)
    const body=sin(p)+.42*sin(p*1.68)+.24*sin(p*2.91)
    const rim=.51*sin(p*3.03)+.32*sin(p*4.47)+.26*sin(p*5.43)+.3*sin(1.006*p)
    const x=smooth(t/.0017)*smooth((d-t)/.023)*e*(body+e*metal*rim+exp(-81*t)*(grit*2.7+lo*6))
    left[k+i]+=x*lg;right[k+i]+=x*rg
   }
  }
  // 110–116. A pendulum swings between two pawls with a second, lighter
  // click as each tooth clears. The ostinato turns into an orrery arpeggio.
  passage(110,2,['g','d','as'],[.39,.42,.5],.34,.024)
  for(let j=0;j<12;j++){
   const t=110+j*.5,pan=.38*sin(j*.5)-.21,a=j%2
   knock(t,a?291:191,a?.27:.36,a?.136:.171,pan,.92)
   knock(t+.067+jitter()*.008,577+29*jitter(),.13,.062,pan,.75)
   for(let i=1;i<4;i++)knock(t+.12*i,112+19*rand(),.104,.046,-.52,.47)
   if(!a)bow(t,38,.18,.133,'bow',.047,.215,.19)
  }
  melody(110,.5,[[55,3],[58,1],[57,2],[53,2],[52,1],[55,1],[57,2]],.14,'horn',.22)
  // 116–122. Three turning rings, each at its own speed.
  knock(116,146.83,5.4,.215,.27,1)
  swell(116,.087,1.48)
  passage(116,3,['d','h'],[.58,.49],0,.099)
  melody(116,.75,[[69,2],[72,1],[74,1],[77,2],[74,1],[70,1]],.182,'bow')
  for(let j=0;j<24;j++){
   const n=(j<12?[62,65,69,74,76,81]:[58,65,70,74,77,81])[j%6]
   pluck(116+j*.25,n,.129,false,.71*sin(j*.57))
   if(j%3===0)pluck(116+j*.25,n+12,.148,true,-.56*cos(j*.49))
   if(j%4===2)knock(116+j*.25,733.9,.57,.036,.62*sin(j*.42),.96)
  }
  // 122–126. Droplets with a rising air bubble and two vault reflections.
  bow(122,26,3.92,.166,'bow',.39,.88)
  bow(122.29,46,3.12,.097,'choir',.91,1.24,.32)
  for(const [at,f,pan] of [[122.38,521,.57],[123.14,817,-.5],[124.52,647,.31],[124.89,492,-.44],[127.85,579,.54],[130.52,664,-.53]]){
   const k=at*rate|0
   for(let i=0;i<rate*.3;i++){
    const t=i/rate,p=TAU*f*(t-.024*(1-exp(-21*t)))
    const x=.111*smooth(t/.004)*exp(-24*t)*(sin(p)+.37*sin(1.994*p)+.28*jitter()*exp(-t*154))
    left[k+i]+=x*(1-pan);right[k+i]+=x*(1+pan)
    left[k+i+8043]+=.34*x;right[k+i+7872]+=.32*x
    left[k+i+14514]+=.127*x;right[k+i+15139]+=.117*x
   }
  }
  // 126–135. Low brass under a semitone descent. Breathy, sibilant reflections
  // travel past the camera, opening out into a choir at the carved face.
  passage(126,3,['mist','low','mist'],[.37,.48,.63],0,.093)
  melody(126,1.5,[[51,1],[46,1],[45,1],[41,1],[39,2]],.224,'horn',.09)
  melody(127,1,[[58,2],[57,2],[53,1],[55,3]],.147,'choir',-.33)
  drum(126,27,.37);drum(132,27,.484)
  for(const [at,d,dir] of [[124.43,2.4,1],[128.52,3.22,-1],[131.06,3.85,1]]){
   let hiss=0,breath=0
   const k=at*rate|0
   for(let i=0;i<d*rate;i++){
    const t=i/rate,u=t/d,x=jitter(),a=sin(PI*u)
    hiss+=.61*(x-hiss);breath+=(.08+.25*u)*(hiss-breath)
    const y=.149*(hiss-breath)*a*a*(.84+.17*sin(19*t)+.1*sin(28*t)),pan=(u-.5)*1.5*dir
    left[k+i]+=y*(1-pan);right[k+i]+=y*(1+pan)
   }
  }
  // 135–142. Heavy stone footfalls in a seven-beat phrase, flame crackles
  // alternating left and right between the columns.
  passage(135,1.75,['d','b','g','A'],[.58,.48,.61,.67],.32,.048)
  melody(135,.4375,[[50,3],[53,1],[58,3],[57,1],[55,2],[50,2],[52,2],[49,2]],.241,'horn',.13)
  for(let j=0;j<4;j++){
   const t=135+1.75*j
   drum(t,[38,34,31,33][j],.41)
   knock(t+.015,82+j*2,.69,.245,j%2?.42:-.45)
   knock(t+.112,109,.39,.139,.16)
   drum(t+1.31,38,.185)
   for(let n=0;n<16;n++)knock(t+rand()*1.71,160+rand()*471,.042+.077*rand(),.014+rand()**3*.061,j%2?.74:-.68)
  }
  // 142–146. A wooden hinge groans under the suspended ninth.
  bow(142,38,3.37,.177,'bow',.54,1.15,-.22)
  bow(142,64,3.46,.106,'choir',.94,.97,.23)
  bow(142,65,2.61,.094,'choir',.93,1.18,-.29)
  function hinge(at,d,pan){
   knock(at,147,.246,.133,pan,.31)
   let p=0,h=0
   for(let i=0;i<d*rate;i++){
    const k=(at*rate|0)+i,t=i/rate,u=t/d
    h+=.016*(jitter()-h)
    p+=TAU*(144+49*sin(4.2*u)+7*sin(31*t)+48*h)/rate
    const x=.073*sin(PI*u)**2*(.59+.41*sin(99*t+7*sin(6*t)))*(sin(p)+.34*sin(2.04*p)+.28*sin(4.98*p)+1.67*h)
    left[k]+=x*(1-pan);right[k]+=x*(1+pan)
   }
  }
  hinge(142.51,1.47,-.52);hinge(144.17,1.18,.46)
  // 146–154. A harp figure is answered in reverse as the cabinet vanishes.
  passage(146,2,['d','g','e','as'],[.28,.39,.4,.25],0,.069)
  melody(146,.5,[[65,3],[64,1],[62,2],[58,2],[63,3],[62,1],[57,3]],.135,'wind',.29)
  for(const [t,n] of [[146,[62,65,69,76,81]],[148,[62,67,70,74,79]],[150,[63,67,70,74,79]],[152,[81,76,74,67,64]]]){
   n.forEach((key,j)=>pluck(t+j*.243,key,.14,j>1,(j-2)*.29))
  }
  hinge(150.63,1.31,-.2);swell(152.57,.085,1.63)
  knock(152.61,113,.52,.198,.18)
 }
 // 154–166. The library resumes the celesta figure on the original third bar.
 passage(154,3,['m','f','g','c'],[.34,.38,.41,.58],.28,.024)
 melody(154,.75,[[58,2],[62,2],[65,3],[69,1],[67,2],[65,2],[64,4]],.156,'wind')
 stars(154,.75,[0,74,77,81,0,84,81,77,79,0,0,86,84,0,79],.23)
 // 166–190. The castle revealed beyond the clock, then the higher observatory.
 passage(166,3,['ff','ca','d','b','g','d','as','A'],[.83,.83,.76,.74,.72,.74,.82,.88],.43,.091)
 for(const t of [166,178]){swell(t,.131);drum(t,t===166?41:38,.5)}
 melody(166,.75,[[69,3],[72,1],[76,2],[79,1],[76,1],[77,3],[74,1],[72,2],[70,2],[67,2],[69,1],[70,1],[69,3],[65,1],[64,2],[62,2],[61,4]],.235)
 melody(166,1.5,[[53,3],[55,1],[57,2],[53,2],[58,2],[57,2],[55,1],[52,3]],.203,'horn',.3)
 // 190–212. Eight short bars with off-beat strings for the pitch.
 const unit=2.75
 passage(190,unit,['d','b','ff','c','g','b','as','A'],[.89,.76,.82,.78,.81,.88,.75,.76],.69,.057)
 swell(190,.15);swell(201,.075)
 for(let j=0;j<8;j++){
  const at=190+j*unit,tones=chords[['d','b','ff','c','g','b','as','A'][j]]
  drum(at,tones[0]<33?tones[0]+12:tones[0],j%4?.38:.64)
  drum(at+unit*.625,38,.255);if(j%2)drum(at+unit*.875,33,.17)
  for(const p of [0,2,3,5,6,7])bow(at+unit*p/8,tones[p===5?1:0]+12,.185,p===0?.225:.133,'bow',.05,.155,.14)
 }
 melody(190,unit/4,[[62,2],[65,1],[64,1],[62,3],[58,1],[60,2],[65,2],[67,3],[64,1],[62,3],[58,1],[65,2],[69,2],[67,2],[62,2],[61,3]],.295,'horn',-.09)
 stars(190,unit/4,[86,0,89,88,86,0,0,82,84,0,89,0,91,0,0,88],.13)
 // 212–243. The melody fragments under the trees before settling at the hearth.
 drum(212,33,.43);swell(212,.09)
 passage(212,5,['low','mist','low','as'],[.43,.34,.25,.28],0,.047)
 stars(213.1,1.24,[81,0,0,76,0,82,79,0,0,0,0,74,0,0,79],.127)
 melody(218,1,[[58,2.8],[55,1.2],[0,2],[57,2],[52,3]],.11,'wind',.35)
 passage(232,11/3,['d','m','c'],[.34,.39,.52],.4,.037)
 stars(232,.91,[74,0,77,81,0,82,77,74,76,0,79,84],.217)
 melody(232,11/6,[[50,1],[53,1],[58,1],[53,1],[52,1],[55,1]],.176,'bow',.27)
 function houses(){
  // A jet of falling water excites many small, high resonances, a simmer
  // in a pot excites fewer, deeper ones. Each bubble shortens as it breaks.
  function water(at,pot=false){
   const k=Math.floor((at-.12)*rate)
   for(const dest of [left,right]){
    let body=0,lo=0,spray=0
    for(let j=0;j<5.25*rate;j++){
     const t=j/rate,env=smooth(t/.75)*smooth((5.25-t)/.73),n=jitter()
     body+=.115*(n-body);lo+=.012*(body-lo);spray+=.53*(n-spray)
     dest[k+j]+=env*((body-lo)*.114+(spray-body)*(pot?.037:.118))*(.9+.086*sin(t*6.71)+.075*sin(t*15))
    }
   }
   for(let i=0;i<(pot?75:465);i++){
    const t=4.98*rand(),f=(pot?122:680)*(1+2.9*rand()),d=(pot?.13:.049)*(.5+rand())
    const amp=(pot?.068:.041)*smooth(t/.46)*smooth((5-t)/.47)*(.28+rand()**2)
    const pan=jitter()*(pot?.43:.87),j0=k+Math.floor(rate*t)
    for(let j=0;j<rate*d;j++){
     const u=j/rate/d,p=TAU*f*d*u*(.81+u*.59)
     const a=amp*smooth(u/.07)*exp(-5*u)*smooth((1-u)*8)*(sin(p)+.19*sin(2.01*p)+.32*jitter())
     left[j0+j]+=a*(1-pan);right[j0+j]+=a*(1+pan)
    }
   }
  }
  // 243–248. The armillary fountain sets the pulse for eight miniatures.
  water(243)
  passage(243,2.5,['d','g'],[.47,.53],.35,.057)
  stars(243,.3125,[81,0,84,86,0,81,77,0,79,0,82,86,0,82,79],.181)
  bow(243,62,4.57,.147,'wind',.36,.68,.29)
  // 248–253. A pair of horns answer one another in the warm common room.
  swell(248,.092,1.21);drum(248,41,.43)
  passage(248,2.5,['ff','c'],[.73,.59],.33,.041)
  melody(248,.625,[[53,2],[57,1],[60,1],[64,2],[60,1],[55,1]],.26,'horn',-.18)
  melody(248.625,.625,[[53,2],[57,1],[60,2],[55,1],[52,1]],.171,'horn',.31)
  // 253–258. A folk dance in six with a mellow reed above plucked strings.
  const beat=2.5/6
  passage(253,2.5,['m','f'],[.4,.34],0,.035)
  melody(253,beat,[[58,2],[62,1],[65,2],[62,1],[60,2],[57,1],[53,2]],.186,'reed',.24)
  for(const [t,keys] of [[253,[46,53,62,65]],[255.5,[45,53,60,65]]]){
   for(let i=0;i<6;i++){
    pluck(t+beat*i,keys[[0,2,3,1,2,1][i]],i%3?.133:.212,false,-.31)
    if(i%3===1)pluck(t+beat*i+.023,keys[1]+12,.089,false,-.21)
   }
  }
  // 258–263. The same phrase floats up to a solo flute and celesta.
  passage(258,2.5,['g','s'],[.44,.41],.26,.095)
  melody(258,beat,[[67,2],[70,1],[74,2],[70,1],[69,2],[67,1],[62,3]],.178,'wind',-.24)
  stars(258,beat,[79,0,82,86,0,0,81,0,79,74],.135)
  // 263–268. Refracted glints over the descending bass of the lake room.
  passage(263,2.5,['mist','A'],[.47,.47],0,.04)
  melody(263,.625,[[58,2],[55,1],[51,1],[52,1],[49,2],[45,1]],.185,'reed',.23)
  stars(263,.625,[79,0,75,0,76,73],.12)
  swell(265.4,.052,1.94)
  // 268–273. Low staccato reed figures punctuate the bubbling cauldron.
  water(268,true)
  passage(268,2.5,['low','as'],[.34,.3],0,0)
  for(let j=0;j<16;j++){
   const n=[38,50,53,57,62,57,53,50,45,52,55,57,62,64,67,69][j]
   const t=268+j*.3125
   if(j%3!==2)bow(t,n,.129,j%4?.151:.211,'reed',.037,.164,-.23)
   if(j%2===0||j>11)pluck(t,n+12,.123,j>12,.23)
  }
  // 273–278. The last notes of the bubbling figure lift into the treble.
  passage(273,2.5,['D','g'],[.59,.48],.42,.095)
  melody(273,.625,[[74,2],[78,1],[81,1],[79,2],[74,2]],.208)
  for(let j=0;j<2;j++){
   const notes=j?[55,62,67,70,74,79,82,86,91]:[57,62,66,69,74,76,78,81,86]
   notes.forEach((n,i)=>pluck(273+j*2.5+i*.143,n,.164-i*.006,i>3,(j?1:-1)*(i-4)*.162))
   swell(273.91+j*2.5,.054,.91)
  }
  // 278–283. Voices emerging through smoke.
  passage(278,2.5,['h','low'],[.37,.32],0,.16)
  melody(278,1.25,[[70,1],[69,1],[65,1],[64,1]],.156,'choir',-.23)
  stars(278,.625,[82,0,81,0,77,0,76],.137)
  // 283–288. Woodwind duet in the glasshouse.
  passage(283,2.5,['f','c'],[.41,.51],.36,.025)
  melody(283,beat,[[65,2],[69,1],[72,2],[69,1],[67,2],[64,1],[60,3]],.176,'wind',-.3)
  melody(283+beat,beat,[[53,2],[57,1],[60,2],[55,3],[52,2]],.146,'reed',.29)
  // 288–293. A last turn of the fountain's figure into the final ascent.
  water(288)
  passage(288,2.5,['m','c'],[.56,.7],.37,.084)
  melody(288,.625,[[58,2],[62,1],[65,1],[67,2],[64,2]],.207,'horn',.15)
  stars(288,.3125,[82,0,86,89,0,86,82,0,84,0,88,91,0,88,84],.165)
 }
 // 293–321. A final statement over open fifths and a quiet major third.
 passage(293,4,['ff','c','d','b','as','D'],[.93,.82,.9,.93,.74,.49],.38,.116)
 swell(293,.16,3);swell(309,.12);drum(293,41,.65);drum(301,38,.53);drum(309,33,.41)
 melody(293,1,[[69,2],[72,1],[77,1],[76,2],[72,1],[67,1],[69,1],[72,1],[74,2],[77,2],[81,2],[79,2],[76,1],[74,1],[66,3]],.302)
 melody(293,2,[[53,2],[55,2],[57,2],[58,2],[55,1],[52,1],[50,2]],.255,'horn',.29)
 stars(293,1,[81,0,84,89,88,0,84,0,81,0,86,0,89,0,0,0,91,0,88,0,86],.188)
 bow(313,38,3,.24,'bow',.58,2);pluck(315.5,69,.153,true)
 // Generate the insert last to preserve each player's original phrasing.
 const windSeed=seed
 vaults()
 houses()
 seed=windSeed
 }
 // Soft stereo gusts and a concert-hall feedback network. The eight lines
 // scatter by an orthogonal Hadamard transform and lose treble on every pass.
 function wind(a){
  let p=0,q=0,r=0,phase=0,g=0
  for(let i=0;i<count;i++){
   if(!(i%1024)){
    const t=i/rate
    g=(t<22?.145:t<54?.115:t>212&&t<233?.19:.058)*(.75+.23*sin(.69*t)+.16*sin(t*.91+1.2))
   }
   const n=jitter();phase+=(g-phase)*.00019
   p+=.021*(n-p);q+=.003*(p-q);r+=.19*(n-r)
   a[i]+=phase*(p-q+r*.06)
  }
 }
 if(!exploring){wind(left);wind(right)}
 const lengths=[1433,1721,1879,2029,2287,2417,2633,2833]
 const lines=lengths.map(n=>new Float32Array(n)),offset=new Int32Array(8),lp=new Float32Array(8),v=new Float32Array(8)
 let peak=0
 for(let i=0;i<count;i++){
  const L=left[i],R=right[i]
  for(let j=0;j<8;j++){
   const value=lines[j][offset[j]]
   v[j]=lp[j]+=.54*(value-lp[j])
  }
  const dl=(v[0]-v[3]+v[4]-v[7])*.34,dr=(v[1]+v[2]-v[5]-v[6])*.34
  for(let k=1;k<=4;k*=2)for(let j=0;j<8;j+=2*k)for(let a=j;a<j+k;a++){
   const b=v[a+k];v[a+k]=v[a]-b;v[a]+=b
  }
  for(let j=0;j<8;j++){
   lines[j][offset[j]]=(j&1?L:R)*(j%3?1:-1)*.36+v[j]*.286
   if(++offset[j]>=lengths[j])offset[j]=0
  }
  const fade=smooth(i/rate/.8)*smooth((count-i)/rate/4.15)
  left[i]=(L+dl)*fade;right[i]=(R+dr)*fade
  peak=max(peak,Math.abs(left[i]),Math.abs(right[i]))
 }
 const scale=1.46/peak
 for(let j=0;j<count;j++){
  left[j]=.956*Math.tanh(left[j]*scale)
  right[j]=.956*Math.tanh(right[j]*scale)
 }
 return {left,right,rate}
}
if(typeof WorkerGlobalScope!=='undefined' && self instanceof WorkerGlobalScope){
 const audio=compose(new URL(self.location.href).searchParams.has('explore'))
 self.postMessage(audio,[audio.left.buffer,audio.right.buffer])
 self.close()
}
