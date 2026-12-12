// The Vigil · a nocturne for divided strings, voices, horn and bronze.
// Every instrument, transient, air current and reflection is synthesized here.
// node vigil-score.js renders the very same mix as the Three.js audio worker.
export const scoreDuration=48

export function compose(){
 const {PI, sin, cos, sqrt, exp, floor, min, max, abs} = Math
 const tau=2*PI,rate=48000,n=rate*scoreDuration
 const left=new Float32Array(n), right=new Float32Array(n)
 let seed=63789
 const random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const noise=()=>random()*2-1
 const pitch=note=>440*(2**((note-69)/12))
 const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
 function gains(amp,pan){
  const a=(.5+.5*pan)*PI/2
  return [amp*cos(a),amp*sin(a)]
 }
 // Harmonic spectra for each register. The paired tables crossfade from soft
 // to full pressure. Body modes and vowels stay fixed as the notes change.
 const shapes=new Map()
 function table(part,m,seat){
  const bin=floor(m/3),id=part+bin+'-'+(seat%2)
  if(shapes.has(id))return shapes.get(id)
  const f=pitch(bin*3+1.5),dark=new Float32Array(2048),bright=new Float32Array(2048)
  let a=0,b=0
  for(let k=1;k<=min(120,12500/f);k++){
   const x=f*k
   const mode=(c,w)=>1/(1+((x-c)/w)**2)
   let g
   if(part==='vocal')g=(.055+1.14*mode(550+seat*14,87)+.61*mode(1100,156)+.14*mode(2660,203))/k**.87
   else if(part==='horn')g=(.54+1.62*mode(406,250)+.32*mode(810,117))*exp(-x/1800)/k**.6
   else if(part==='reed')g=(k%2?1:.32)*(.41+1.31*mode(504,216)+.73*mode(1370,225))/k**1.06
   else g=(.48+mode(265,91)+1.22*mode(455,89)+.65*mode(873,199)+.72*mode(2340,432))/k**.88
   const phase=tau*random(),g1=g*(1+noise()*.12)/(1+(x/1040)**2),g2=g/(1+(x/3850)**2)
   a+=g1*g1;b+=g2*g2
   for(let i=0;i<2048;i++){
    const v=sin(i*k*tau/2048+phase)
    dark[i]+=v*g1;bright[i]+=v*g2
   }
  }
  for(let i=0;i<2048;i++){dark[i]/=sqrt(a);bright[i]/=sqrt(b)}
  const pair=[dark,bright]
  shapes.set(id,pair)
  return pair
 }
 function sustain(start,dur,note,level,part='bow',pan=0,attack=.55,tail=.63,tremolo=0){
  const count=part==='reed'?1:part==='horn'?3:4,f=pitch(note)
  const spread=part==='horn'?.0017:part==='vocal'?.0043:.003
  for(let s=0;s<count;s++){
   const [dark,bright]=table(part,note,s)
   const [l,r]=gains(level*(.96+.09*noise())/sqrt(count),pan+(s&1?.21:-.21))
   const t0=floor(rate*(start+random()*.036)),last=min(n,floor(t0+rate*(dur+tail)))
   const freq=2048*f/rate*(1+spread*((s+.5)/count*2-1)*1.64)
   const phase=random()*tau, vibrato=tau*(4.5+.76*random()), speed=tau*(6.4+1.4*random())
   let ph=2048*random(),step=freq,shade=.016,vol=0
   for(let i=t0;i<last;i+=96){
    const end=min(last,i+96),t=(end-t0)/rate
    const wave=sin(vibrato*t+.56*sin(4*t)+phase)
    const mod=.67*sin(t*3.67+phase)+.33*sin(t*9.18+phase*2)
    const dyn=ease(t/attack)*ease((dur+tail-t)/tail)
    const env=dyn*(.91+.08*mod+.07*sin(3*t+phase*3))*(1.-tremolo*(.5+.5*cos(t*speed+mod)))
    const ds=(freq*(1+spread*(.93*wave*ease(t/.53)+mod*.66)-.007*exp(-12*t))-step)/96
    const dv=(env-vol)/96,db=(min(1,.11+env*(.22+level*1.45)+.1*mod)-shade)/96
    for(let j=i;j<end;j++){
     const u=ph|0,k=(u+1)&2047,t=ph-u
     const a=dark[u]+(dark[k]-dark[u])*t,b=bright[u]+(bright[k]-bright[u])*t
     const v=vol*(a+(b-a)*shade)
     left[j]+=v*l;right[j]+=v*r
     ph+=step;if(ph>=2048)ph-=2048
     step+=ds;vol+=dv;shade+=db
    }
   }
  }
 }
 // Short decaying physical modes. Pitch can descend into the drum body or
 // climb on a bubble. Doublets in the bell's shell produce beating tails.
 function ring(start,hz,amp,decay,pan=0,bend=0,time=.024,attack=.001){
  const [l,r]=gains(amp,pan),i0=floor(start*rate),end=min(n,i0+floor(decay*rate*7))
  let ph=0,g=1,df=bend*tau/rate
  const d=hz*tau/rate,b=exp(-1/(rate*time)),fade=exp(-1/(rate*decay))
  for(let i=i0;i<end;i++){
   const v=g*sin(ph)*min(1,(i-i0)/(attack*rate))
   left[i]+=l*v;right[i]+=r*v
   ph+=d+df;df*=b;g*=fade
  }
 }
 // Two leaky poles and a resonant band pass shape the continuous wind, surf
 // and short mechanical attacks. The band moves during each gust.
 function air(t0,dur,amp,pan,low,high,peak=.4,grain=0){
  const [l,r]=gains(amp,pan),i0=floor(t0*rate),end=min(n,i0+floor(dur*rate))
  let a=0,b=0,c=0,lp=0,bp=0,env=0,f=0
  const h=1-exp(-tau*high/rate),lo=1-exp(-tau*low/rate)
  for(let i=i0;i<end;i+=96){
   const t=(i+96-i0)/(dur*rate)
   const gain=ease(t/peak)*ease((1-t)/(1-peak))*(.83+.17*cos(8*t+pan))
   const dg=(gain-env)/96
   f=2*sin(PI*sqrt(high*low)*(.85+.31*sin(6.5*t+pan*3))/rate)
   const stop=min(end,i+96)
   for(let j=i;j<stop;j++){
    const rand=noise()
    a+=h*(rand-a);b+=lo*(a-b);c+=h*(a-b-c)
    lp+=f*bp;bp+=f*(c-lp-bp*.31)
    const v=(c+bp*grain)*env
    left[j]+=l*v;right[j]+=r*v;env+=dg
   }
  }
 }
 function bell(t,hz,amp,pan=0){
  for(const [ratio,w,life] of [[.5,.81,2.56],[1,1,2.03],[1.193,.43,1.62],[1.504,.22,1.18],[2.003,.72,1.21],[2.65,.32,.67],[3.006,.17,.89],[4.12,.18,.76],[5.365,.27,.34],[6.82,.13,.23],[9.18,.10,.14],[12.76,.055,.098]]){
   for(const s of [-1,1])ring(t+.003*random(),hz*ratio*(1+s*(.0008+random()*.0018)),amp*w*.56,life,pan+s*.25,0,.1,.006)
  }
  air(t,.31,amp,.1,92,2300,.017)
 }
 function hit(t,power,pan=0){
  ring(t,39,power,.73,pan,72,.049,.008)
  ring(t+.002,61.74,power*.55,.45,pan,54,.061,.002)
  ring(t,113,power*.14,.27,pan,33,.024,.002)
  air(t,1.75,power*3.1,pan,36,370,.012,.27)
  air(t,.145,power*.7,pan,540,4600,.04)
 }
 function shore(t,level,pan){
  air(t,2.23,level*1.24,pan,91,471,.26,1)
  air(t+.15,1.85,level*.36,pan*.6,350,3920,.29)
  for(let i=0;i<41;i++){
   const p=random(),x=t+.2+1.51*p,hz=213+random()**2*1460
   ring(x,hz,level*(1-p)*(.016+.053*random()),.015+random()*.029,pan+.16*noise(),-hz*.32,.033)
  }
 }
 // The lake and the return. Detached rolls in the distance, crossing gusts.
 for(const p of [-1,1]){
  for(const [start,duration,power] of [[0,8.96,.62],[6.1,2.7,.29],[7.91,11.3,.18],[16.5,6.55,.32],[21.3,6,.63],[24.4,10,.87],[29.2,9.3,1.34],[36.5,10,.68],[42,6,.31]]){
   air(start+.52*random(),duration,power,p*.85,51,394,.28+.34*random(),.87)
   air(start+.77*random(),duration,power*.11,p*.78,420,2190,.35+.32*random(),.43)
  }
 }
 for(const t of [.02,1.9,4.6,6.1,38.3,41.8,44.65,46.2])shore(t,.18+.15*random(),noise()*.76)
 for(const [t,d,a] of [[.1,7.2,1.19],[10.77,2.7,1.25],[15.1,6,1.2],[21.65,4.26,2.1],[27.5,5.52,2.2],[34,8,3.1]]){
  air(t,d,a,0,32,103,.47,.74)
  air(t+.09,d*.94,a*.55,.41,78,230,.21)
 }
 // Gears and counterweight escaping. Different rims on every other step.
 for(let j=0;j<15;j++){
  const t=10.98+j*.5+.004*noise(),a=j<4?.028:j>13?.055:j%2?.093:.125,p=j%2?.27:-.34
  ring(t,j%2?263:356,a,.062,p,57,.011)
  ring(t,87.3,a*.77,.094,p,67,.025)
  ring(t+.023,822+j%2*313,a*.29,.046,p)
  ring(t+.038,2387,a*.156,.025,p)
  air(t,.043,a*1.85,p,250,6200,.042)
  air(t+.024,.235,a,p,160,1570,.11,.4)
 }
 bell(13.105,pitch(49),.29,-.16)
 bell(17.118,pitch(49),.27,.16)
 // The theme circles the minor second, then falls a fifth into empty space.
 function chord(t,d,notes,a,part,attack,tail,tremolo){
  notes.forEach((m,i)=>sustain(t+i*.042,d,m,a/sqrt(notes.length),part,((i*3)%5-2)*.21,attack,tail,tremolo))
 }
 chord(0,7.31,[25,37,44,52],.244,'bow',2.45,2.3)
 sustain(.67,3.19,64,.088,'vocal',.47,1.36,2)
 sustain(2.81,2.7,50,.114,'horn',-.13,1.95,1.4)
 sustain(4.86,3.54,49,.127,'horn',.16,1.96,1.08)
 ring(6.41,pitch(80),.054,1.14,-.5,0,1,.024)
 chord(7.2,5.82,[26,38,45,52],.207,'bow',1.74,1.37,.46)
 sustain(8.1,1.36,69,.134,'reed',-.15,.52,.45)
 sustain(9.49,.67,68,.113,'reed',-.15,.26,.46)
 sustain(10.21,2.51,61,.115,'reed',-.15,.53,.72)
 hit(12.985,.19)
 chord(12.2,5.71,[25,37,44,50,52],.215,'bow',1.12,1.01,.54)
 chord(15.27,3.36,[56,61,64],.14,'vocal',2.56,1.06)
 chord(17.64,5.04,[28,40,47,56,61],.31,'bow',1.78,1.25)
 chord(18.05,4.21,[59,64,68],.195,'vocal',1.64,1.76)
 sustain(19.8,2.66,66,.172,'vocal',.02,1.9,.7)
 // Ascending filaments join in a single suspended sonority at the tower.
 hit(23,.29)
 chord(22.38,4.19,[30,42,49,57],.29,'bow',1.26,.98)
 chord(22.7,4.13,[54,61,69],.176,'vocal',1.83,1.21)
 chord(26.53,3.51,[26,38,45,57,64],.35,'bow',1.83,.63,.35)
 chord(26.42,3.32,[57,62,69],.24,'vocal',1.22,.99)
 for(let i=0;i<123;i++){
  const u=random(),t=22.77+15.1*u
  const m=[49,54,56,57,61,64,68,69,73,76,78,80,85,88,90][floor(6*u+9*random())]
  const g=(.014+.034*random())*(.52+u),p=sin(u*PI*4+noise()*.7)*.81
  ring(t,pitch(m),g,.29+.6*random(),p,-pitch(m)*.035,.135,.063)
  ring(t+.007,pitch(m)*2.008,g*.19,.26,p,.1,.1,.063)
 }
 hit(30,.39)
 chord(29.35,4.21,[25,37,44,52,61],.377,'bow',1.23,1.08,.3)
 chord(29.78,4.03,[49,56,64],.265,'horn',1.69,1.02)
 chord(29.16,6.26,[61,68,73],.205,'vocal',2.77,2.01)
 chord(33.28,4.46,[26,38,45,54,62],.39,'bow',1.95,.59,.51)
 chord(33.41,4.16,[50,57,62,69],.31,'horn',2.3,.69)
 sustain(34.62,3.17,76,.169,'vocal',-.17,2.85,.8)
 for(let i=0;i<13;i++)hit(29.99+i*.622,.075+.014*i,noise()*.25)
 // The pressure drops, leaving a very soft, high open fifth over the water.
 hit(37.996,.58)
 bell(38.088,pitch(44),.22)
 chord(37.7,5.3,[25,37,44,52],.347,'bow',.42,2.27)
 chord(37.89,3.26,[49,56,64],.216,'horn',.41,2.92)
 chord(38.11,4.84,[61,68],.166,'vocal',.79,2.75)
 sustain(40.84,1.37,62,.104,'reed',-.14,.58,.63)
 sustain(42.29,2.29,61,.103,'reed',-.14,.48,1.91)
 for(let i=0;i<60;i++){
  const u=random(),m=[73,76,80,83,85,88,92][floor(7*random())]
  ring(38+u*6.18,pitch(m),.029*(1-u),.56,noise()*.92,1.8,.3,.027)
 }
 // Thin higher-frequency details: a chain lifting a weight, candle flutter
 // and air parting at the crest. Attack lengths follow the camera cuts.
 for(let j=0;j<5;j++){
  const t=13.18+j
  for(let tooth=0;tooth<6;tooth++){
   const strike=t+.036*tooth+.004*noise()
   const pan=.43-.096*tooth
   air(strike,.038,.056+noise()*.013,pan,1350,7980,.07,.31)
   ring(strike,3142+noise()*146,.0063,.042,pan)
  }
 }
 for(let i=0;i<38;i++){
  const t=18.1+4.71*random(),pan=noise()*.87
  air(t,.026+.08*random(),.007+.018*random(),pan,524,6820,.047)
 }
 for(const side of [-1,1]){
  air(.3+random(),5.8,.019,side*.74,1462,9850,.44,.35)
  air(6.6+random()*.34,1.55,.022,side*.8,1920,6870,.74,.61)
  air(22.03+random()*.24,3.54,.034,side*.91,1810,7680,.33,.54)
  air(29+random()*.3,2.24,.043,side*.77,1260,8680,.43,.49)
  air(34.42+random()*.65,4.68,.069,side*.87,1830,9120,.69,.69)
  air(38.02,5.35,.058,side*.74,2410,11000,.025,.57)
 }
 // An unpitched metallic wash above the surge has a longer decay on the
 // lower partials. Twenty milliseconds of scatter softens the leading edge.
 for(let j=0;j<147;j++){
  const x=random(),hz=1730+9910*x,p=noise()*.9
  const gain=.0049*(1-.76*x)
  ring(38+random()*.02,hz,gain,.39+(1-x)*.95,p,0,1,.009)
 }
 // A diffuse stone enclosure. An orthogonal reflection matrix scatters each
 // echo. A low cut prevents the long rumble masking the clock and choir.
 const size=[1343,1753,2053,2311,2843,3001,3323,3697]
 const delays=size.map(x=>new Float32Array(x)),y=new Float32Array(8),ix=new Int32Array(8)
 const lp=new Float32Array(8),low=new Float32Array(8)
 let peak=0,dcL=0,dcR=0
 for(let i=0;i<n;i++){
  const l=left[i],r=right[i]
  let sum=0
  for(let j=0;j<8;j++){
   const v=delays[j][ix[j]]
   low[j]+=.017*(v-low[j])
   lp[j]+=.45*(v-lp[j])
   sum+=y[j]=lp[j]-low[j]*.47
  }
  const lout=.414*(y[0]+y[1]-y[2]-y[3]),rout=.414*(y[4]-y[5]+y[6]-y[7])
  for(let j=0;j<8;j++){
   delays[j][ix[j]]=.884*(sum*.25-y[j])+(j&1?l:r)*.36*(j%3?1:-1)
   if(++ix[j]===size[j])ix[j]=0
  }
  dcL+=.0023*(l+lout-dcL);dcR+=.0023*(r+rout-dcR)
  const fade=ease(i/(rate*.73))*ease((n-i)/(rate*3.68))
  left[i]=(l+lout-dcL)*fade;right[i]=(r+rout-dcR)*fade
  peak=max(peak,abs(left[i]),abs(right[i]))
 }
 const gain=1.21/peak
 for(let i=0;i<n;i++){
  left[i]=.985*Math.tanh(gain*left[i])
  right[i]=.985*Math.tanh(gain*right[i])
 }
 return {rate,left,right}
}

if(typeof WorkerGlobalScope!=='undefined' && self instanceof WorkerGlobalScope){
 const mix=compose()
 self.postMessage(mix,[mix.left.buffer,mix.right.buffer])
 self.close()
}
