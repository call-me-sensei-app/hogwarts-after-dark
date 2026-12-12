// The doors of the three galleries, left bank then right bank. The order is
// shared with navigation. No student uses the hidden room or the washroom.
export const galleries=[
 [16,24,34,36,22,25,23,39],
 [21,3,33,31,28,32,30,12],
 [21,26,35,29,25,13,14,4]
]
// A circuit is a sequence of actual lesson and common room visits. Connecting
// galleries are inserted between them. The pauses happen beyond closed doors.
const visits=[
 [16,36,4,35,33,3,24,34],
 [32,33,34,36,4,25,31,3],
 [29,35,36,24,3,33,4,14],
 [24,36,35,13,34,3,31,12],
 [4,35,33,30,16,34,24,25],
 [3,12,34,4,29,36,16,33],
 [14,35,25,36,34,30,3,16],
 [31,33,16,36,25,4,35,34],
 [16,34,13,14,4,33,32,24],
 [3,30,24,35,4,34,16,12],
 [35,29,25,33,3,36,34,4],
 [12,32,3,34,36,35,14,16],
 [36,33,31,34,25,35,13,24],
 [25,4,14,24,36,3,33,30],
 [34,36,16,12,3,4,35,29]
]
export const period=360
// Seconds from the start of each cycle. Rehearsed at 8 Hz by blocking.mjs.
const offsets=[228.25,37.875,174.75,126.875,355.75,48.125,294.5,152.625,129.125,3,.875,179,57.375,289.875,355.75]
const {abs,sign,sin,atan2,cos}=Math
const hallOf=room=>21+galleries.findIndex(doors=>doors.includes(room))
function edge(T,hall,from,to,seed){
 const doors=galleries[hall-21],entry=doors.indexOf(from),exit=doors.indexOf(to)
 if(entry<0||exit<0||entry===exit)throw Error('Unreachable school door')
 const side=i=>i<4?-1:1,depth=i=>12-8*(i%4)
 const a=side(entry),b=side(exit),start=depth(entry),end=depth(exit),span=end-start
 const line=[]
 const add=(x,z)=>line.push(new T.Vector3(x,.012,z))
 add(a*6.56,start);add(a*3.65,start);add(a*2.73,start)
 if(span){
   const lane=sign(span)*(1.18+.41*sin(seed*7.65))
   const bend=(side)=>Math.min(.42*abs(span),1.45+.71*abs(side*2.73-lane))
   add((lane+a*2.73)*.5,start+sign(span)*.22*bend(a))
   add(lane,start+sign(span)*bend(a))
   if(abs(span)>10)add(lane+.27*sin(seed*1.54),(start+end)*.5)
   add(lane,end-sign(span)*bend(b))
   add((lane+b*2.73)*.5,end-sign(span)*.22*bend(b))
 }else add(0,start+a*.45)
 add(b*2.73,end);add(b*3.65,end);add(b*6.56,end)
 const path=new T.CatmullRomCurve3(line)
 const length=path.getLength()
 return {path,length,hall,entry,exit,from,to}
}
export function school(T){
 return visits.map((places,i)=>{
   const seed=17+11*i,scale=.982+.049*sin(2.1*seed),speed=1.32+.176*sin(seed*7.3),trips=[]
   function go(hall,from,to,rest){
     const id=seed+trips.length,segment=edge(T,hall,from,to,id)
     segment.duration=segment.length/(speed+.096*cos(id*2.3))
     segment.rest=rest?1+.65*sin(id*2.32):0
     trips.push(segment)
   }
   places.forEach((from,j)=>{
     const to=places[(j+1)%places.length]
     // The astronomy room opens onto two floors.
     const src=from===25&&hallOf(to)===23?23:hallOf(from)
     const dst=to===25&&src===23?23:hallOf(to)
     if(src===dst)go(src,from,to,true)
     else{
       go(src,from,src===21?dst:21,false)
       if(src!==21&&dst!==21)go(21,src,dst,false)
       go(dst,dst===21?src:21,to,true)
     }
   })
   const walking=trips.reduce((t,p)=>t+p.duration,0)
   const handoff=1.05
   const rest=(period-walking-handoff*trips.length)/trips.reduce((t,p)=>t+p.rest,0)
   if(rest<0)throw Error('School timetable over capacity')
   let time=0
   for(const leg of trips){
     leg.start=time;leg.end=time+leg.duration
     time=leg.end+handoff+rest*leg.rest
   }
   return {seed,scale,speed,trips,offset:offsets[i]??0}
 })
}
const Tmod=(x,n)=>x-n*Math.floor(x/n)
export function locate(student,time){
 const now=Tmod(time+student.offset,period)
 const leg=student.trips.find(q=>now>=q.start&&now<q.end)
 if(!leg)return null
 const u=(now-leg.start)/leg.duration
 const progress=u+.021*sin(2*Math.PI*u)/Math.PI+.003*sin(6*Math.PI*u)
 return {leg,progress}
}
export function role(T,student,room){
 const {seed,speed,scale}=student,at=new T.Vector3(),ahead=new T.Vector3(),behind=new T.Vector3()
 const smooth=T.MathUtils.smoothstep,hidden={distance:0,amount:0}
 return {seed,speed,scale,sample(t,actor){
   const moment=locate(student,t)
   actor.visible=moment?.leg.hall===room.id
   if(!actor.visible)return hidden
   const {leg,progress:f}=moment,{path,length}=leg
   path.getPointAt(f,at)
   // The last screen of darkness is at 6.075 m. Cull beyond it once a
   // full stride is concealed, before the next traveller enters the bend.
   if(abs(at.x)>6.49){actor.visible=false;return hidden}
   const x=abs(at.x)
   if(x>2.25){
     const slot=f<.5?leg.entry:leg.exit
     const open=smooth(x,2.25,3.56)*(1-smooth(x,5.41,6.51))
     room.doorOpen[slot]=Math.max(open,room.doorOpen[slot])
   }
   const sample=(d,p)=>path.getPointAt(T.MathUtils.clamp(f+d/length,0,1),p)
   sample(-.24,behind);sample(.24,ahead)
   actor.position.copy(at)
   const yaw=atan2(behind.x-ahead.x,behind.z-ahead.z)
   actor.rotation.y=yaw
   sample(.97,ahead)
   const turn=atan2(at.x-ahead.x,at.z-ahead.z)-yaw
   return {distance:f*length,amount:1,look:.71*atan2(sin(turn),cos(turn))}
 }}
}
