import {walkers} from './gait.js'
import {school,role,galleries} from './timetable.js'
export {build} from './precincts.js'

// Interior rooms have separate coordinate systems. All of them sample the
// same school clock, so a cut or a doorway never restarts a student's walk.
export function hallway(room,world){
 if(!galleries[room.id-21])return
 const cast=world.school??=school(room.THREE)
 const steps=[]
 const profiles=cast.map(student=>role(room.THREE,student,room))
 const group=walkers({...room,updates:steps},profiles)
 room.walkers=group.children
 room.walkers.forEach((actor,i)=>actor.name='Pupil '+cast[i].seed)
 room.updates.push((t,dt,cam)=>{
   group.visible=world.vigilTime==null
   room.doorOpen.fill(0)
   if(!group.visible)return
   for(const step of steps)step(world.rideTime??t,dt,cam)
 })
}
