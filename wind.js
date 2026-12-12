// Swift Passage · express lap for a rider, chamber orchestra and the wind.
// Reprises the string, brass and hammer timbres from Between the Fells.
export const flightDuration=120
export function compose(){
 const rate=32000,count=flightDuration*rate,TAU=2*Math.PI,{sin,cos,exp,pow,min,max,PI}=Math
 const left=new Float32Array(count),right=new Float32Array(count)
 let seed=75217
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
   else if(voice==='choir')weight=(.38+2*peak(455,83)+.96*peak(1020,122)+.87*peak(2460,280))/h**1.06
   else if(voice==='horn')weight=(.33+peak(396,302)+.22*peak(870,360))*exp(-f0/2500)/(h**.77)
   else weight=(.48+peak(298,70)+.74*peak(518,110)+.42*peak(930,155)+.51*peak(2490,540))*(.74+.26*sin(h*(.43+seat*.027)))/(h**.729*(1+(f0/3820)**2))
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
  const seats=voice==='wind'?2:3
  const f=hz(tone)
  for(let s=0;s<seats;s++){
   const w=wave(tone,voice,s&1)
   const variation=voice==='wind'?.00085:voice==='horn'?.0014:.0039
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
 // A twelve-pulse rocking metre. Interleaving cellos and violas give the
 // sharp turns their accent. Saltando, horn and upper strings trade motifs.
 function sequence(start,stop,harmony,shape,action){
  const bar=(stop-start)/harmony.length,pulse=bar/12
  for(let i=0;i<harmony.length;i++){
   const c=chords[harmony[i]],t=start+bar*i,l=shape[i]
   for(let k=0;k<6;k++){
   const a=[.32,.18,.25,.21,.19,.137][k]*l
    bow(t+k*.008,c[k],bar*.987,a,'bow',bar*.164,bar*.203,[.03,.22,-.22,.24,-.38,.34][k])
    if(k===5&&action>.71)bow(t+.12,c[k]+12,bar*.87,l*.058,'choir',bar*.38,bar*.57,.04)
   }
   if(action>.3){
    for(const [tick,index,v] of [[0,0,.31],[2,1,.17],[3,2,.21],[5,1,.112],[6,0,.28],[7,0,.11],[9,1,.21],[11,2,.124]]){
     const pitch=c[index]+(index===0?12:0)
     bow(t+tick*pulse,pitch,pulse*.84,v*l*action*1.14,'bow',pulse*.14,pulse*.47,(index-1)*.28)
    }
    if(action>.64){
     drum(t,c[0]<33?c[0]+12:c[0],.45*l*action)
     drum(t+pulse*6,38,.265*l*action)
     if(i%2)drum(t+pulse*11,33,.22*l*action)
    }
   }
   const upper=i%2?[1,3,4,5,4,2,3,4,5,3,4,1]:[2,1,3,4,3,5,2,3,4,1,3,5]
   for(let j=0;j<12;j++){
    if(j%3&&action<.47)continue
    pluck(t+pulse*j,c[upper[j]]+12,l*(j%3?.091:.21)*(jitter()*.15+.94),false,(j-6)*.068)
   }
  }
  return bar/4
 }
 // The brass entrance returns the lake's minor third and rising whole step.
 function answer(t,beat,notes,level,timbre='horn'){
  melody(t,beat,notes,level,timbre,timbre==='horn'?.21:-.24)
  for(const [m,d,g=1] of notes){
   if(m>0&&d>=1.75)pluck(t+.052,m+(m<68?24:12),level*.44*g,true,-.25)
   t+=d*beat
  }
 }
 // A moving stream of stratified pressure. Very low frequencies shadow the
 // rider's head while sharper gusts break up around the two ears independently.
 function air(side,channel,control){
  let n1=0,n2=0,n3=0,n4=0,n5=0,n6=0,bristle=0
  let v=0,p=0,f=0,g=0,df=0,dg=0,tone=0,pitch=0,color=0,whine=0,overtone=0
  for(let i=0;i<count;i++){
   if(i%256===0){
    const t=(i+128)/rate
    let k=1
    while(control[k][0]<t)k++
    const [t0,v0,p0]=control[k-1],[t1,v1,p1]=control[k]
    const a=smooth((t-t0)/(t1-t0))
    v=v0+(v1-v0)*a
    p=p0+(p1-p0)*a
    const flicker=.053*sin(t*17.138+side)+.072*sin(t*6.783+side*.12)+.115*sin(t*4.123+side*.31)+.149*sin(t*1.09)
    const shudder=.061*sin(t*32.27+side)+.049*sin(t*49.351)
    dg=((.12+2.09*v**1.76)*(1+flicker+shudder+side*p*.36)-g)/256
    df=((.056+.168*v)-f)/256
    color=.096+v*.155
    pitch=TAU*(145+287*v*v+12*sin(t*2.9)+5*sin(t*6.3)+side*3)/rate
    whine=smooth((v-.61)*2.6)
    // Wind briefly masks the strings at full speed.
    bristle=.975-.33*whine
   }
   const x=jitter()
   n1+=.0037*(x-n1)
   n2+=.034*(x-n2)
   n3+=f*(x-n3)
   n4+=.49*(x-n4)
   n5+=.0017*(x-n5)
   n6+=.00092*(n5-n6)
   tone+=pitch*(1+.153*n1)
   overtone+=pitch*2.19*(1+.084*n2)
   if(tone>TAU)tone-=TAU
   if(overtone>TAU)overtone-=TAU
   // Whistle in two registers, broken up by low-pressure eddies.
   const hum=(n5-n6)*sin(tone)*(1+2.17*whine)+.54*whine*n1*sin(overtone)
   const rumble=(n1-n5)*3.05
   const breeze=(n2-n1)*.57+(n3-n2)*color+(n4-n3)*.105
   channel[i]=bristle*channel[i]+g*(rumble+breeze+hum)
   g+=dg;f+=df
  }
 }
 // A narrow pressure front, trailing turbulent wake and two resonances.
 // Their centres fall in pitch as the obstacle crosses behind the listener.
 function pass(t,length,dir,gain,edge=1){
  let a=0,b=0,c=0,d=0,phase=0,low=0,band=0,treble=0,ring=0
  const pitch=250+rand()*370
  const begin=Math.floor((t-length)*rate)
  for(let j=0;j<2.47*length*rate;j++){
   const i=begin+j
   if(i<0||i>=count-24)continue
   const u=j/(length*rate)-1
   const x=jitter()
   a+=.51*(x-a);b+=.091*(x-b);c+=.016*(x-c);d+=.0049*(x-d)
   const shift=Math.tanh(7.4*u)
   const coeff=TAU*pitch*(1.09-.41*shift)/rate
   phase+=coeff*(1+.029*c)
   low+=coeff*band;band+=coeff*(x-low-.21*band)
   treble+=2.76*coeff*ring;ring+=2.76*coeff*(x-treble-.37*ring)
   const wave=2.45*(c-d)+.86*(b-c)+.29*(a-b)
   const rush=(.185*band+.075*ring+c*1.35*sin(phase))*edge
   const weight=smooth((u+1)*1.7)*smooth((1.47-u)*1.15)
   const y=gain*weight*((wave+rush)/(1+u*u*(u<0?14:8))+.85*d)
   const pan=dir*(.24+.51*Math.tanh(3.5*u+.82))
   const lag=Math.floor(13*Math.abs(pan))
   left[i+(pan<0?lag:0)]+=y*(1+pan)
   right[i+(pan>0?lag:0)]+=y*(1-pan)
  }
 }
 // Accelerating flutter of fine twigs and the narrow whine of the shaft.
 // These wind up across a dive and slip down abruptly when the rider levels.
 function dive(start,end,amount,pan){
  let ground=0,turbulence=0,n=0,grain=0,flutter=0,phi=0,w=0
  const i0=Math.floor(start*rate),span=(end-start)*rate
  for(let j=0;j<span;j++){
   const t=j/rate,u=j/span,at=i0+j
   if(at<0||at>=count)continue
   const v=smooth(u*1.28),hold=smooth((1-u)*5.7)
   const x=jitter()
   n+=.014*(x-n);grain+=.142*(x-grain)
   ground+=.0028*(x-ground);turbulence+=.00065*(ground-turbulence)
   flutter+=TAU*(4.1+v*11.7+3.05*sin(t*2.71)+n*21)/rate
   const rattle=sin(flutter)*.14+.21*sin(flutter*1.81)
   const target=TAU*(147+461*v*v+57*sin(t*2.18)+13*sin(t*6.14))*(.63+.37*hold)/rate
   w+=.015*(target-w);phi+=w*(1+n*.15)
   const whine=(.022+ground*.92+turbulence)*sin(phi)+.38*n*sin(phi*2.73)
   const y=amount*v*hold*(1+rattle)*(3.31*(ground-turbulence)+.48*(grain-n)+whine)
   const side=pan*.4*sin(t*2.59+v*.8)
   left[at]+=y*(1+side);right[at]+=y*(1-side)
  }
 }
 function streaks(start,end,step,volume){
  let side=rand()<.5?-1:1
  for(let t=start;t<end;t+=step*(.62+.71*rand())){
   const speed=(t-start)/(end-start)
   pass(t,(.23+.17*rand())*(1-.41*speed),side,volume*(.49+.48*rand()),1.52)
   if(rand()<.72)side=-side
  }
 }
 // Stick-slip in the saddle leather excites three short, damped wood modes.
 function flex(at,length,g,pan){
  const t0=Math.floor(at*rate),end=min(count-t0,Math.floor(length*rate))
  const f=136+rand()*58
  const base=TAU*f/rate
  let p=0,q=0,r=0,drag=0,snap=0,thud=0,rub=0,rasp=0,drift=0
  for(let i=0;i<end;i++){
   const t=i/rate,u=i/end
   const noise=jitter()
   thud+=.046*(noise-thud);rub+=.135*(noise-rub);rasp+=.52*(noise-rasp)
   drift+=.005*(noise-drift)
   drag+=(.8+.49*sin(u*5)+.4*drift)/rate*(55+27*sin(t*7))
   if(drag>=1){drag-=1;snap=rand()*.9+.1}
   snap*=.9943
   p+=base*(1+.39*u+.13*sin(u*7)+drift*.68)
   q+=base*2.37*(1+.16*sin(u*2.9)+drift)
   r+=base*4.42*(1+.07*sin(u*5.25))
   const wood=(.41*sin(p)+.24*sin(q)+.11*sin(r))*snap
   const cloth=(rub-thud)*.73+(rasp-rub)*.37
   const envelope=smooth(u*9)*smooth((1-u)*2.9)
   const y=g*envelope*((wood+cloth)*(.69+snap)+thud*2.6*exp(-u*7))
   left[t0+i]+=y*(1-pan)
   right[t0+i]+=y*(1+pan)
  }
 }
 // 00–04.8. Three short bars across the lake with a drum pickup into shade.
 let q=sequence(0,4.8,['d','g','A'],[.56,.59,.74],.87)
 answer(0,q,[[57,1],[60,.5],[62,2.5],[65,2],[67,1],[65,1],[64,1],[61,2.5]],.19)
 swell(4.68,.091,1.56);drum(4.82,33,.62)
 // 04.8–16.8. Break out from under the viaduct and rise over the cliffs.
 q=sequence(4.8,16.8,['d','h','ff','ca','g','as'],[.86,.8,.81,.65,.6,.62],.93)
 answer(4.8,q,[[74,2],[76,1],[77,1],[81,2],[77,1],[74,1],[72,2.5],[69,1.5],[67,2],[72,2],[70,1],[69,2],[67,1],[64,2],[62,2]],.206,'bow')
 melody(4.8,q*2,[[50,2],[53,2],[57,3],[55,1],[58,1],[55,1],[57,2]],.16,'horn',.28)
 // 16.8–36.8. Celesta answering the clock across the open towers.
 q=sequence(16.8,36.8,['d','a','m','c','ff','h','g','A'],[.59,.54,.47,.49,.62,.65,.51,.59],.55)
 answer(16.8,q,[[69,2],[72,1],[74,1],[76,3],[72,1],[70,2],[69,1],[65,1],[67,2],[64,2]],.159,'wind')
 answer(26.8,q,[[69,3],[72,1],[74,2],[77,1],[74,1],[70,3],[67,1],[64,2],[61,2]],.197,'bow')
 for(let i=0;i<12;i++)pluck(16.8+q*2.5*i,[69,81,72,76,70,74,76,81,77,74,79,73][i],.114,true)
 // 36.8–49. The tempo accelerates from 146 to 180 bpm on the drop.
 swell(36.8,.13);swell(44.98,.1,1.6);swell(48.93,.157,2.86)
 q=sequence(36.8,45,['d','b','ff','g','A'],[.72,.77,.78,.79,.82],1.02)
 answer(36.8,q,[[62,2],[65,1],[64,1],[62,2],[58,1],[65,1],[69,2],[65,1],[60,1],[67,2],[62,2],[61,1],[57,3]],.217)
 q=sequence(45,49,['d','g','A'],[.72,.68,.8],1.2)
 for(let i=0;i<8;i++)drum(48.24+i*.086,38,.089+.032*i)
 melody(45,q*.5,[[69,2],[72,1],[74,3],[76,1],[77,1],[79,2],[77,1],[74,2],[70,2],[69,1],[67,2],[64,1],[61,1],[64,4]],.191)
 // 49–70. Lift over the northern hoop. Canopy rush and a glimpse of firelight.
 drum(48.95,38,.62)
 q=sequence(49,54,['ff','c','d'],[.93,.81,.63],.72)
 answer(49,q,[[77,2],[76,1],[72,1],[76,2],[79,2],[74,3.5]],.223,'bow')
 q=sequence(54,66.5,['low','e','b','g','as'],[.49,.48,.42,.44,.41],.36)
 melody(54,q,[[50,2],[53,2],[55,3],[58,1],[62,3],[65,1],[67,2],[62,2],[57,3]],.146,'bow')
 for(let i=0;i<9;i++)pluck(54+1.29*i,[76,81,79,82,81,77,74,79,76][i],.109,true)
 q=sequence(66.5,70,['d','c'],[.46,.54],.45)
 answer(66.5,q,[[65,2],[69,1],[74,1],[76,2],[72,1],[67,1]],.162,'wind')
 // 70–94. Crest the keep, then dive through a rising string figure.
 swell(70,.11);swell(79.6,.085);swell(82,.159)
 q=sequence(70,82,['ff','c','d','b','g','A'],[.73,.68,.81,.88,.85,.83],.77)
 answer(70,q,[[57,1],[60,1],[65,2],[64,3],[60,1],[62,2],[65,2],[70,2],[69,1],[65,1],[67,2],[62,2],[61,2],[64,2]],.245)
 melody(70,q,[[69,2],[72,1],[77,1],[76,2],[72,1],[67,1],[69,1],[72,1],[74,2],[77,1],[81,3],[79,2],[74,2],[73,2],[76,2]],.178,'bow')
 q=sequence(82,94,['d','b','ff','c','g','A'],[.87,.72,.78,.69,.64,.66],1.03)
 answer(82,q,[[81,3],[77,1],[74,2],[70,2],[72,3],[69,1],[67,2],[64,1],[60,1],[62,2],[58,1],[55,1],[57,2],[61,2]],.214,'bow')
 // 94–108. The steam whistle is a moving echo of the main score's D.
 // Direction, apparent pitch and loudness all change as the train flashes past.
 function engine(at){
  let p=0,r=0,f=0,air=0
  for(let j=-rate*2;j<rate*2;j++){
   const t=j/rate,i=Math.floor(at*rate)+j
   const radial=t/Math.sqrt(.095+t*t),pan=radial*.69
   const x=jitter()
   f+=.093*(x-f);air+=.39*(x-air)
   p+=TAU*582*(1-.113*radial+.008*sin(t*17)+f*.029)/rate
   r+=TAU*294*(1-.113*radial+.008*sin(t*17))/rate
   const call=(sin(p)+.22*sin(2*p)+.5*sin(r)+.21*sin(3*r))*.187
   const brakes=(air-f)*.64*(.8+.19*cos(39*t))
   const y=(call+brakes)*smooth(t+2)*smooth(2-t)/(1+t*t*2.6)
   left[i]+=y*(1-pan);right[i]+=y*(1+pan)
  }
 }
 engine(96.81)
 q=sequence(94,100,['d','h','c'],[.62,.57,.58],.83)
 answer(94,q,[[65,1],[69,2],[74,1],[72,1],[70,2],[69,1],[67,2],[64,2]],.18,'wind')
 q=sequence(100,108,['ff','ca','b','g','A'],[.67,.66,.7,.63,.71],1)
 answer(100,q,[[69,2],[72,1],[77,1],[76,2],[72,2],[74,3],[69,1],[67,2],[62,2],[61,1],[64,3]],.209,'bow')
 // 108–120. Six quick bars skim the viaduct and settle onto open water.
 swell(108,.14,1.28)
 q=sequence(108,117,['d','b','ff','c','as','A'],[.86,.81,.76,.72,.77,.7],1.03)
 answer(108,q,[[62,2],[65,1],[69,1],[70,2],[65,2],[69,3],[65,1],[67,2],[64,2],[62,4],[61,3.5]],.24)
 sequence(117,120,['d'],[.58],.17)
 drum(117,38,.45);pluck(117,74,.15,true);bow(117,62,1.14,.165,'horn',.16,.71,.14)
 // Mix the orchestral room first. The rider and the air are heard directly.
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
   lines[j][offset[j]]=(j&1?L:R)*(j%3?1:-1)*.36+v[j]*.276
   if(++offset[j]>=lengths[j])offset[j]=0
  }
  left[i]=L+dl;right[i]=R+dr
 }
 // Speed and bank measured at the lake, cliff faces and turn apexes.
 const curve=[[0,.86,-.1],[2,1,-.4],[4.52,.91,-.16],[4.8,.24,0],[5.12,1,.24],
  [7,.8,-.6],[10.5,.95,-.71],[13,.81,-.25],[16,.5,.48],[21,.51,.85],[23,.71,.61],[26,.44,.9],
  [29,.56,.5],[32.6,.61,.74],[35,.33,-.31],[37,.48,-.71],[40,.85,-.76],[43,1,.63],[45,1.08,.45],
  [47.3,1.13,-.64],[48.85,1.06,.57],[49.31,.53,.1],[49.58,1.03,.1],[52,.59,-.41],
  [54,.68,-.26],[58,.88,.21],[62,.94,-.54],[65,.72,-.65],[67.4,.55,-.86],[70,.81,.29],[74,.63,.84],
  [77,.49,.54],[80,.29,.35],[82,.48,-.24],[85,.84,-.37],[89,1.16,-.69],[93,1.03,.55],
  [96.9,.72,-.67],[99.5,.84,.44],[102,.72,-.63],[104,.73,.67],[107.5,1.01,-.53],
  [108.1,.37,0],[108.5,.91,.69],[110,.73,.94],[113,1.04,.81],[116,.96,.52],[120,.86,-.1]]
 air(-1,left,curve);air(1,right,curve)
 for(const p of [[-.2,5.04,.7,-1],[6,11.6,.64,.75],[20.2,23.58,.61,-1],[27.8,32.3,.55,1],
  [36.9,45.2,.88,-1],[44.4,49.63,.79,.85],[55.3,62.8,.64,-1],[64.9,68.1,.66,1],
  [81.5,90.8,1.16,-1],[92.4,97.41,.68,-1],[100,104.9,.76,1],[105.3,108.44,.84,-.7],[109,115.9,.95,1]])dive(...p)
 for(const p of [[2.8,.62,-1,.73],[4.58,.28,-1,1.03],[4.79,.59,.85,1.38],[4.99,.38,-.7,1.18],[8.41,.71,.7,.82],
   [11.2,.45,.9,.67],[16,.54,-1,.53],[22.89,.57,1,.93],[26.6,.42,1,.64],[30.22,.63,.95,.88],
   [34.28,.64,-1,.64],[39.75,1,-1,.63],[44.93,.37,-1,1.37],[47.3,.84,.5,.53],
   [49.261,.36,1,1.34,1.55],[49.343,.38,-1,1.33,1.52],[51.71,.82,.76,.71],[58.16,.6,-.5,.61],
   [62,.71,.78,.6],[67.45,.43,-.92,.85],[74.4,.62,-.8,.79],[79.6,1.31,.71,.53],[88.56,1.3,.45,.76],
   [95.54,.53,-.96,.75],[96.93,.41,-.92,.97],[99.67,.51,-1,1.03],[102,.39,.99,.9],[103.55,.35,-1,.95],
   [108.08,.52,.87,1.35],[109.66,.82,-.93,.77],[112.41,1.42,-.84,.73],[117.32,.94,.64,.68]])pass(...p)
 for(const p of [[.56,4.21,.53,.41],[7.24,13.1,.78,.54],[24.4,33.3,1.43,.39],
   [41.22,44.47,.57,.51],[45.3,49.16,.345,.5],[54.5,66,.84,.41],
   [89.54,96.02,.48,.49],[97,100.6,.41,.52],[101.3,104.45,.33,.69],[104.7,107.86,.44,.71],
   [108.51,110.4,.26,.64],[113.3,117.2,.61,.41]])streaks(...p)
 // A short band-limited return as the rider ducks into the stone arch.
 for(const at of [4.8,108.1]){
  let l=0,r=0
  for(let i=-16000;i<23000;i++){
   const j=Math.round(at*rate)+i
   const gain=smooth((i+16000)/10400)*smooth((23000-i)/11400)
   l+=.26*(left[j-1319]-l);r+=.24*(right[j-811]-r)
   left[j]+=r*.37*gain;right[j]+=l*.31*gain
  }
 }
 for(const t of [1.1,4.29,5.37,8.9,13.08,16.3,21.8,24.3,28.5,33.67,36.7,40.7,43.89,45.31,47.2,49.38,54.88,58.11,62.14,66.81,68.25,70.9,77.2,82.7,87.05,91.4,96.13,100.1,104.56,108.76,111.64,115.41,117.48]){
   const pan=jitter()*.42
   flex(t,.26+rand()*.31,.26+.28*rand(),pan)
   if(rand()>.51)flex(t+.29,.18,.215,-pan)
 }
 for(let i=0;i<count;i++){
  const fade=smooth(i/rate/.21)*smooth((count-1-i)/rate/.94)
  left[i]*=fade;right[i]*=fade
  peak=max(peak,Math.abs(left[i]),Math.abs(right[i]))
 }
 const scale=min(.677,1.43/peak)
 for(let j=0;j<count;j++){
  left[j]=.956*Math.tanh(left[j]*scale)
  right[j]=.956*Math.tanh(right[j]*scale)
 }
 return {left,right,rate}
}
if(typeof WorkerGlobalScope!=='undefined' && self instanceof WorkerGlobalScope){
 const audio=compose()
 self.postMessage(audio,[audio.left.buffer,audio.right.buffer])
 self.close()
}
