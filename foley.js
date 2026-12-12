// Spatial sound for free movement and a quieter production bed under the
// scored cameras. Use the same context and master as the Three.js listener.
export function ambience(ctx,listener){
 const audio=listener.context,master=audio.createGain(),room=audio.createGain()
 master.gain.value=room.gain.value=0
 master.connect(listener.getInput())
 const {sin,cos,min,max,abs,hypot,random}=Math
 const clamp=x=>min(1,max(0,x))
 const target=(param,value,lag=.06)=>param.setTargetAtTime(value,audio.currentTime,lag)
 let enabled=false,level=0
 function setEnabled(on){
  enabled=Boolean(on)
  if(!enabled){level=0;last=-1;target(master.gain,0,.012)}
 }
 // Diffuse returns behind the listener. A damped feedback loop follows
 // two early reflections from the walls. No convolution or downloaded IR.
 for(const [time,pan,amp,feedback] of [[.043,-.65,.25,0],[.078,.63,.21,0],[.131,-.31,.19,.52],[.181,.44,.14,.44]]){
  const delay=audio.createDelay(.2),tone=audio.createBiquadFilter(),tap=audio.createGain(),side=audio.createStereoPanner()
  delay.delayTime.value=time;tap.gain.value=amp;side.pan.value=pan
  tone.type='lowpass';tone.frequency.value=3150
  room.connect(delay);delay.connect(tone);tone.connect(tap);tap.connect(side);side.connect(master)
  if(feedback){
   const recirculate=audio.createGain();recirculate.gain.value=feedback
   tone.connect(recirculate);recirculate.connect(delay)
  }
 }
 // A shared white excitation buffer supplies the random starting point for
 // every gust and transient. Uncorrelated offsets prevent phase cancellation.
 const noise=audio.createBuffer(1,Math.ceil(audio.sampleRate*3.5),audio.sampleRate)
 const samples=noise.getChannelData(0)
 for(let j=0;j<samples.length;j++)samples[j]=2*random()-1
 function band(f,q){
  const source=audio.createBufferSource(),filter=audio.createBiquadFilter()
  source.buffer=noise;source.loop=true
  filter.type='bandpass';filter.frequency.value=f;filter.Q.value=q
  source.connect(filter)
  return [source,filter]
 }
 function route(input,pan,wet){
  const stereo=audio.createStereoPanner()
  stereo.pan.value=pan;input.connect(stereo);stereo.connect(master)
  if(wet)stereo.connect(room)
  return stereo.pan
 }
 function bed(freq,q,pan){
  const [source,filter]=band(freq,q),gain=audio.createGain()
  gain.gain.value=0
  filter.connect(gain)
  const balance=route(gain,pan,false)
  source.start(0,noise.duration*random())
  return (v,p=pan,f=freq)=>{
   target(gain.gain,v,.105)
   target(balance,p,.085)
   target(filter.frequency,f,.17)
  }
 }
 const windL=bed(205,.78,-.74),windR=bed(177,.77,.78),air=bed(1070,.64,.16)
 const spill=bed(2970,.57,-.1),water=bed(638,.86,.2),embers=bed(325,.7,-.05)
 const steam=bed(2195,.72,0),rolling=bed(104,.89,0),hollow=bed(109,3.4,.19)
 const crowdL=bed(381,1.34,-.51),crowdR=bed(605,1.58,.57)
 // Each one-shot owns its own envelope. Stop the source on the audio clock
 // so that a dropped video frame cannot lengthen a sound or hold a note.
 function sound(f,amp,duration,pan,delay=0,finish=0,attack=.002,q=.85){
  const t=audio.currentTime+delay,g=audio.createGain(),peak=t+attack
  let src
  if(finish){
   src=audio.createOscillator()
   src.frequency.setValueAtTime(f,t)
   src.frequency.exponentialRampToValueAtTime(finish,t+duration*.76)
   src.connect(g);src.start(t)
  }else{
   const [s,filter]=band(f,q)
   filter.connect(g);src=s;src.start(t,random()*noise.duration)
  }
  g.gain.setValueAtTime(0,t)
  g.gain.linearRampToValueAtTime(amp,peak)
  g.gain.exponentialRampToValueAtTime(.000001,t+duration)
  route(g,pan,true);src.stop(t+duration+.01)
 }
 let stepSide=1,angle,docked
 function foot(index,speed,inside){
  const snow=index===18||index===19,grass=index===7||index===8||index===9
  const wood=index===10||index===14||index===35
  const soft=snow||grass,pan=(stepSide*=-1)*.16
  const a=(.81+.31*random())*(.27+.73*clamp(speed/2.4))
  const pitch=.9+random()*.2
  sound((wood?128:105)*pitch,.059*a,.26,pan,0,wood?78:59,.008)
  sound(wood?290:221,.24*a,.26,pan,.004,0,.008)
  if(soft){
   sound(snow?2600:1550,.115*a,.49,pan,.01,0,.036,.57)
   for(let i=0;i<4;i++)sound((snow?2800:1231)+1800*random(),a*.076,.064,pan,.025+random()*.13)
  }else{
   sound((wood?920:1800)*pitch,.131*a,.126,pan)
   sound(wood?532:1140,.092*a,.16,pan,.065+.018*random())
   sound(inside?2820:1970,.054*a,.31,pan,.094,0,.016)
   if(wood)sound(281*pitch,a*.014,.346,pan,.018,197*pitch)
  }
 }
 function owl(){
  const pan=random()<.5?-.68:.63,hz=371+49*random()
  for(const [at,dur,amp,pitch] of [[0,.74,.019,1.04],[.85,.32,.013,1.13],[1.17,1.09,.016,.97]]){
   const f=hz*pitch
   sound(f,amp,dur,pan,at,f*.87,.11)
   sound(f*2,amp*.148,dur,pan,at,f*1.73,.114)
   sound(f,.024,dur,pan,at,0,.125,3)
  }
 }
 let px=0,py=0,pz=0,last=-1,walk=0,clock=0,elapsed=0,nextBird=3,nextFire=0,nextWater=0,nextTick=0,lastPuff,lastWheel,nextCloth=0
 let opening=0,nextDrip=0,nextShuffle=0,company=null
 const tracks=new WeakMap()
 const leaves=new Float32Array(8)
 let doorRoom=null
 const insideIDs=new Set([3,4,5,12,13,14,15,16])
 const closeTo=(d,range)=>1/(1+(d/range)**2)
 function update(dt,mode,index,manual){
  const vigil=mode==='Vigil',tour=mode==='Tour'
  const gain=!enabled?0:vigil?.52:tour?.65:mode==='Walk'||mode==='Fly'||(mode==='Broom'&&manual)?1:0
  if(level!==gain){level=gain;target(master.gain,level,level?.08:.012)}
  if(!level){last=-1;return}
  const cam=ctx.camera,{x,y,z}=cam.position
  const entering=index!==last,previous=last
  const changed=last<0||dt<=0||hypot(x-px,y-py,z-pz)>max(4,dt*100)
  // A passenger standing on the rotating staircase should hear stone sliding,
  // not a stream of footsteps merely because the platform carries them.
  const moving=(index===12||index===13)&&ctx.motion?.angle!=null
  if(moving&&!changed&&angle!==undefined&&mode==='Walk'&&py>=65.5&&py<=70.97){
   const a=ctx.motion.angle-angle,u=px+9,v=pz-18.65
   px=-9+u*cos(a)+v*sin(a)
   pz=18.65+v*cos(a)-u*sin(a)
  }
  angle=moving?ctx.motion.angle:undefined
  const move=changed?0:hypot(x-px,z-pz),speed=changed?0:hypot(x-px,y-py,z-pz)/dt
  px=x;py=y;pz=z;last=index
  const bath=ctx.room?.id===39
  const inside=bath||insideIDs.has(index)||(index>=21&&index<=36)
  const cave=bath||[22,27,28,32].includes(index),forest=index===8||index===9
  const facing=cam.rotation.y
  function bearing(dx,dz){
   return .83*(dx*cos(facing)-dz*sin(facing))/max(1,hypot(dx,dz))
  }
  clock+=dt;elapsed+=dt
  const arcade=ctx.room?.id>=21&&ctx.room.id<=23&&(mode==='Walk'||tour)
  const doors=arcade&&ctx.room.doorOpen
  if(doors?.length===8){
   // Snapshot a cut or unmute. A door already swinging should never
   // retrigger its latch because the camera entered a new corridor.
   if(entering||changed||doorRoom!==ctx.room)leaves.set(doors)
   else for(let j=0;j<8;j++){
    const before=leaves[j],now=doors[j]
    if(before===now)continue
    leaves[j]=now
    const dx=(j<4?-4:4)-x,dz=12-(j%4)*8-z
    const pan=bearing(dx,dz),a=closeTo(hypot(dx,dz,y-1.2),6.2)
    if(a<.082)continue
    // Slightly different masses and hinge resonances on each oak leaf.
    const k=.94+.097*sin(3.72*j+index)
    if(before<.04&&now>=.04){
     sound(897*k,.081*a,.127,pan)
     sound(1337*k,.012*a,.25,pan,.008,1324*k)
     sound(334*k,.109*a,.191,pan,.032)
    }
    if((before<.22&&now>=.22)||(before>.64&&now<=.64)){
     const up=now>before,from=(up?163:206)*k,to=(up?205:151)*k
     sound(from,.012*a,.64,pan,0,to,.091)
     sound(from*2.12,.005*a,.38,pan,.047,to*2.04,.071)
     sound(from*2.81,.057*a,.51,pan,.012,0,.061,2.3)
    }
    if(before>.022&&now<=.022){
     sound(123*k,.052*a,.39,pan,0,72*k,.007)
     sound(252*k,.19*a,.269,pan,.003)
     sound(1305*k,.079*a,.136,pan,.041)
    }
   }
   doorRoom=ctx.room
  }else doorRoom=null
  const aperture=bath?clamp(ctx.room.open||0):0
  if(bath){
   const tap=bearing(-x,1.18-z)
   if(entering)nextDrip=clock+.23
   // Follow the actual motion of the brass spout, then the eight basin
   // panels and the final stop at the foot of the shaft. Resuming a room
   // with the mechanism already open should not replay the turn.
   if(!entering&&opening===0&&aperture>0){
    sound(1126,.053,.39,tap,0,1097)
    sound(2403,.026,.26,tap,.003,2400)
    sound(510,.18,.162,tap,.017)
    sound(1953,.096,.46,tap,.047,0,.027)
   }
   if(!entering&&opening<.29&&aperture>=.29){
    for(let k=0;k<4;k++)sound(497+random()*414,.118,.21,tap*.6+.21*cos(k*2),k*.034)
    sound(135,.043,1.72,tap,0,56,.18)
   }
   if(!entering&&opening<1&&aperture===1){
    sound(97,.088,.88,tap,0,42,.012)
    sound(260,.28,.53,tap,.021)
    sound(913,.086,.35,-tap,.159)
   }
  }else if(previous===39&&index===27&&opening>.5){
   // Water and the low pipe resonance follow the descent into the tunnel.
   sound(287,.186,1.56,-.33,0,0,.09)
   sound(946,.102,1.14,.41,.11,0,.12)
   sound(89,.047,1.86,0,.03,38,.054)
   nextWater=clock+.58
  }
  opening=aperture
  if(entering){
   company=null
   nextShuffle=clock+.12+random()*.36
  }
  if(changed){walk=.43;lastPuff=lastWheel=undefined}
  if(entering&&forest)nextBird=clock+1.4+random()*2.2
  if(moving&&docked===false&&ctx.motion.docked&&!changed){
   sound(103,.072,.56,.12,0,48,.007)
   sound(417,.24,.28,.19,.024)
   sound(672,.129,.36,-.27,.118)
  }
  docked=moving?ctx.motion.docked:undefined
  if(mode==='Walk'&&move>0){
   walk+=move
   if(walk>=.82+min(8,speed)*.175){
    foot(index,speed,inside);walk=0
   }
  }
  // Update slowly varying gains at 30 Hz. Distance for footfalls is taken
  // from every video frame, including the last stride before coming to rest.
  if(elapsed<1/30&&!changed&&!entering)return
  elapsed=0
  target(room.gain,cave?1.26:inside?.93:forest?.27:.14,.12)
  const flight=mode==='Broom'?clamp((ctx.airspeed||speed)/40):mode==='Fly'?clamp(speed/63):0
  const gust=.81+.13*sin(clock*1.63)+.12*sin(clock*.71+1)+.07*cos(clock*2.73)
  const force=(inside?.022:forest?.065:.083+.058*clamp((y-32)/69))+.19*flight
  windL(force*gust,-.74,171+flight*237+31*sin(clock*.74))
  windR(force*(1.6-gust),.76,193+flight*277+31*cos(clock*.64))
  air((inside?.006:forest?.027:.021)*gust+flight*.073,.32*sin(clock*.82),760+flight*1360)
  const turning=moving&&!docked
  const sliding=sin(Math.PI*aperture)
  if(bath)hollow(.081+.137*aperture+.42*sliding,bearing(-x,-z),134-74*aperture+6*cos(clock*11))
  else hollow(turning?.33:cave?.151:inside?.068:.018,turning?sin(angle):-.19,
   turning?81+24*cos(2*angle):88+(index%6)*7+sin(.8*clock)*3)
  if(forest&&clock>=nextBird){owl();nextBird=clock+10+random()*18}
  // The Vigil already carries the exact mechanical clicks and bell strikes.
  if(!vigil&&index===24&&clock>=nextTick){
   nextTick=clock+.5
   sound(469,.024,.16,.32,0,209)
   sound(2063,.093,.072,-.11,.022)
  }
  let spray=0,pan=.16
  if(!inside){
   for(const [u,v] of [[-14.42,44.83],[47,7]]){
    const a=closeTo(hypot(u-x,v-z,42-y),6.9)
    if(a>spray){spray=a;pan=bearing(u-x,v-z)}
   }
  }
  const lap=index===10||(!inside&&y<7)?.45*gust:vigil&&index===0?.33*gust:0
  if(bath){
   const tap=bearing(-x,1.18-z),near=closeTo(hypot(x,z),4.5)
   spill(.009+near*(.017*(1-aperture)+.029*sliding),tap,2430-1030*aperture)
   water(.026+near*.049+.124*sliding,tap*.57,770-565*aperture)
   if(clock>=nextDrip){
    const f=(1-.68*aperture)*(741+random()*659)
    const p=tap*.7+.25*(random()-.5)
    sound(f,.014+.012*near,.165,p,0,f*1.37,.004)
    sound(2320,.046,.064,p,.004)
    sound(f*.67,.006,.28,-p,.116,f*.81,.006)
    nextDrip=clock+.24+random()**2*1.24
   }
  }else{
   spill(spray*.046+lap*.019,pan)
   water(spray*.109+lap*.116+(index===27?.031:0),pan*.7)
  }
  if((index===32||index===33)&&clock>=nextWater){
   const low=index===32
   for(let j=0;j<3;j++){
    const hz=(low?131:352)*(1+.72*random())
    sound(hz,.012,.135+.068*random(),.54*sin(clock+j*.11),j*.083,hz*1.61,.011)
   }
   nextWater=clock+(low?2:.47)+random()*(low?4:1.17)
  }else if((spray>.1||lap||index===27)&&clock>=nextWater){
   const hz=385+random()*1032
   sound(hz,(spray*.021+lap*.011+.005),.195,pan+.11*(random()-.5),0,hz*1.39,.006)
   nextWater=clock+(index===27?.92:.061)+random()*(index===27?2.41:.19)
  }
  // A low diffuse rustle across both sides of the assembly, with closer
  // individual robes shifting. No voices or footsteps attached to the crane.
  const gathering=index===3&&(vigil||ctx.assembly)
  // Sample motion in the local coordinates used by gait.js. Only people
  // actually walking accumulate stride length, independently of camera speed.
  if(arcade||(tour&&index===18)){
   const winter=index===18
   const walkers=arcade?ctx.room.walkers:null
   if(!walkers&&!company)company=(winter?ctx.scene:ctx.room?.scene)?.getObjectByName?.(winter?'On the snowy road':'Between lessons')
   let nearest=0,where=0
   for(const actor of walkers??company?.children??[]){
    if(!actor?.position||actor.visible===false||actor.parent?.visible===false){
     if(actor)tracks.delete(actor)
     continue
    }
    const p=actor.position
    let track=tracks.get(actor)
    if(!track||entering||changed){
     track={x:p.x,z:p.z,dist:random()*.45,at:clock}
     tracks.set(actor,track)
    }
    const d=hypot(p.x-track.x,p.z-track.z)
    if(d<.45&&clock-track.at<.2)track.dist+=d
    track.x=p.x;track.z=p.z;track.at=clock
    const stride=(winter?.58:.645)*max(.55,actor.scale?.x??1)
    if(!d||track.dist<stride)continue
    track.dist-=stride
    const a=closeTo(hypot(p.x-x,p.z-z,(p.y??0)-y),5.3)
    if(a>nearest){nearest=a;where=bearing(p.x-x,p.z-z)}
   }
   if(nearest>.067){
    const impact=nearest*(.83+.26*random()),k=.91+.17*random()
    sound(winter?1780:553*k,.109*impact,winter?.36:.21,where,0,0,winter?.028:.006)
    sound(110*k,.025*impact,.18,where,.031,74*k)
    if(arcade)sound(1720*k,.041*impact,.162,where,.064,0,.014)
   }
  }
  if(tour&&(index===18||index===21||index===23||index>=33&&index<=36)&&clock>=nextShuffle){
   const p=random()*1.56-.78,study=index>=33
   sound(study?2180:1130,.044+random()*.019,.58,p,0,0,.09,.61)
   sound(study?1371:641,.047,.33,p*.84,.142,0,.039)
   nextShuffle=clock+.42+random()*(study?1.23:.77)
  }
  crowdL(gathering?.118*gust:0,-.54,353+54*sin(clock*1.6))
  crowdR(gathering?.092*(1.65-gust):0,.61,493+83*sin(clock*2.28))
  if(gathering&&clock>=nextCloth){
   const p=random()*1.52-.76,level=.064+.031*random()
   sound(1068+random()*811,level,.62,p,0,0,.112,.53)
   sound(2232,level*.51,.35,p*.83,.16,0,.067,.52)
   sound(343,level*.81,.53,p*.74,.095,0,.076,.85)
   nextCloth=clock+.16+.54*random()
  }
  const hearth=index>=29&&index<=32?closeTo(hypot(x,z+8),7):index===3?.66:index===33?.38:0
  const side=index===3?bearing(22-x,11-z):inside?bearing(-x,-8-z):0
  embers(.078*hearth*gust,side)
  if(hearth&&clock>=nextFire){
   const a=hearth*(.028+.064*random())
   sound(1004+random()*2500,a,.072,side)
   sound(573,a*.67,.122,side,.005)
   nextFire=clock+.084+random()**2*.81
  }
  const rail=ctx.trainState
  // The Tour's tracking shot already has the engine in the main score.
  if(rail&&!inside&&abs(z-427)<78&&!(tour&&(index===20||ctx.trainTime!=null))){
   const dx=8.33+rail.offset-x,dz=427-z
   const engine=closeTo(hypot(dx,dz,34-y),16),p=bearing(dx,dz)
   const train=closeTo(hypot(max(0,abs(dx+34)-36),dz,34-y),15)
   const pace=clamp(rail.speed/7)
   steam(engine*(.021+.018*gust+.041*pace*rail.exhaust),p,1690+785*rail.exhaust)
   rolling(.215*train*pace,p*.42,85+pace*91)
   const puff=Math.floor(rail.phase*2/Math.PI),wheel=Math.floor(-rail.offset/4.3)
   if(lastPuff!==undefined&&puff!==lastPuff&&pace>.02&&engine>.03){
    sound(522,.204*engine,.36,p,0,0,.021)
    sound(121,.035*engine,.23,p,.003,67,.011)
   }
   if(lastWheel!==undefined&&wheel!==lastWheel&&pace>.04&&train>.05){
    for(const d of [0,min(.29,1.43/rail.speed)]){
     sound(329,.23*train,.196,p*.4,d)
     sound(1182,.079*train,.116,p*.4,d+.009)
    }
   }
   lastPuff=puff;lastWheel=wheel
  }else{
   steam(0);rolling(0);lastPuff=lastWheel=undefined
  }
 }
 return {setEnabled,update}
}
