import {build as draw0} from './arcade.js'
import {build as draw1} from './clockroom.js'
import {build as draw2} from './astronomy.js'
import {build as draw3} from './requirement.js'
import {build as draw4} from './chamber.js'
import {build as draw5} from './chess.js'
import {build as draw6} from './house.js'
import {build as draw7} from './lessons.js'
import {build as draw8} from './bathroom.js'
const registry={
  "arcade":{build:draw0},
  "clockroom":{build:draw1},
  "astronomy":{build:draw2},
  "requirement":{build:draw3},
  "chamber":{build:draw4},
  "chess":{build:draw5},
  "house":{build:draw6},
  "lessons":{build:draw7},
  "bathroom":{build:draw8}
}
import {hallway} from './passers.js'
import {pupils} from './gathering.js'
import {windowRenderer} from './windows.js'
// Destination IDs match the tour index. Each doorway has a reciprocal route.
// These interiors load on entry and keep their state, including the chess game.
import {galleries as halls} from './timetable.js'
export {halls}
const names=['North Arcade','Dungeons','Seventh Floor','Clock Tower','Astronomy Chamber','Room of Requirement','Chamber of Secrets','Wizard Chess','Gryffindor Common Room','Hufflepuff Common Room','Ravenclaw Common Room','Slytherin Common Room','Potions','Charms','Divination','Herbology']
const data=[
 ['arcade',8,36,16,3.2,0],['arcade',8,36,16,3.2,1],['arcade',8,36,16,3.2,2],
 ['clockroom',16,16,6.6,6.4],['astronomy',18,18,7,4.0],['requirement',20,30,13,3.6],
 ['chamber',24,70,33,4.3],['chess',26,34,15,3.2],
 ...Array.from({length:4},(_,i)=>['house',18,18,7,2.8,i]),
 ...Array.from({length:4},(_,i)=>['lessons',14,20,i===2?6.48:8,i===2?1.92:2.85,i])
]
export const rooms=data.map(([file,width,depth,z,y,variant=0],i)=>({
  name:names[i],file,width,depth,variant,entry:[0,1.74,z],aim:[0,y,i===3?-6.8:i===4?-1.64:0]
}))
export const bathroom={file:'bathroom',name:'Girls’ Bathroom',width:16,depth:16,entry:[0,1.74,6.78],aim:[0,2.01,0]}
const roomAt=id=>id===39?bathroom:rooms[id-21]
// An unmarked threshold still has a destination in the travel menu.
export const doorLabel=(id,stops)=>id===26||id===27?null:stops[id][0]
export const routes={2:21,3:21,4:23,5:23,6:25,11:24,12:22,13:23,14:23,16:21,
  24:21,25:21,26:23,27:39,39:21,28:22,29:23,30:22,31:22,32:22,33:22,34:21,35:23,36:21}
export const shortcut={KeyC:16,KeyJ:17,KeyN:18,KeyP:19,KeyX:20,KeyI:21,KeyU:26,KeyK:39,KeyZ:28,KeyO:24,Minus:35,Slash:23,Quote:25,Comma:37,Semicolon:38}
export async function installInteriors(ctx,stops){
 const {THREE:T,scene,camera,sun,hemi,renderer}=ctx
 const modules=new Map(Object.entries(registry))
 const cache=new Map()
 const heraldry=scene.getObjectByName('The Four Founders • Oriel')?.children.find(c=>c.material?.isMeshBasicMaterial && c.material.map)?.material.map
 const outdoors=new T.Group()
 for(const obj of scene.children.slice())if(obj!==camera&&!obj.isLight)outdoors.add(obj)
 scene.add(outdoors)
 const key=sun.clone(),fill=hemi.clone()
 key.shadow.mapSize.set(1536,1536)
 Object.assign(key.shadow.camera,{left:-32,right:32,top:32,bottom:-32})
 key.shadow.camera.updateProjectionMatrix()
 scene.add(key,fill)
 key.visible=fill.visible=false
 ctx.interiorSun=key
 function showGrounds(visible){
   outdoors.visible=sun.visible=hemi.visible=visible
   key.visible=fill.visible=!visible
   if(ctx.room)ctx.room.scene.visible=!visible
 }
 const obstacle=(arr,x,z,w,d)=>arr.push({x,z,w:w*.5,d:d*.5})
 function init(index){
  if(cache.has(index))return cache.get(index)
  const room=roomAt(index),group=new T.Group(),obstacles=[]
  group.name=room.name;group.visible=false
  const local={...ctx,...room,heraldry,scene:group,updates:[],barriers:[],floors:[],obstacles,
    rect:(...args)=>obstacle(obstacles,...args),circle:(x,z,r)=>obstacles.push({x,z,r}),
    doors:halls[index-21]?.map(i=>doorLabel(i,stops)),tip:text=>{local.hint=text},id:index,active:false}
  modules.get(room.file).build(local)
  pupils(local)
  hallway(local,ctx)
  scene.add(group);cache.set(index,local)
  return local
 }
 const shade=ctx.setLighting,exteriorFog=scene.fog
 const restore={pos:new T.Vector3(),rot:new T.Quaternion()}
 function light(i){
  ctx.period=i
  scene.fog=exteriorFog
  if(ctx.lastPeriod!==i||!ctx.room){shade(i);ctx.lastPeriod=i}
  if(!ctx.room)return
  const crypt=ctx.room.id===27,dim=ctx.room.id===22||ctx.room.id===28
  key.position.copy(sun.position).sub(sun.target.position)
  key.color.copy(sun.color)
  fill.color.copy(hemi.color);fill.groundColor.copy(hemi.groundColor)
  const scale=i===2?1.13:1
  key.intensity=(crypt?.28:dim?.76:2.34)*scale
  fill.intensity=(crypt?.5:dim?.56:.83)*scale
  scene.fog=new T.FogExp2(crypt?0x173533:dim?0x282734:0x405371,crypt?.016:dim?.018:.008)
  renderer.shadowMap.needsUpdate=true
 }
 ctx.setLighting=light
 ctx.enter=index=>{
   const next=roomAt(index)?init(index):null
   if((ctx.room??null)===next)return
   if(ctx.room){ctx.room.boardView=false;ctx.room.active=ctx.room.scene.visible=false}
   ctx.room=next
   if(next?.id===39){next.turning=false;next.open=0}
   if(next)next.active=next.scene.visible=true
   if(next&&ctx.broomRig)ctx.broomRig.visible=false
   showGrounds(!next)
   ctx.roomTip=''
   light(ctx.period??1)
 }
 const steps=ctx.updates.splice(0),render=ctx.render
 const windows=windowRenderer(ctx,outdoors,exteriorFog,steps,showGrounds)
 let frameStep=0
 ctx.updates.push((t,dt,cam)=>{
   frameStep=dt
   if(!ctx.room){
     for(const step of steps)step(t,dt,cam)
     return
   }
   ctx.atmosphere.clock.value=t
   restore.pos.copy(camera.position);restore.rot.copy(camera.quaternion);restore.fov=camera.fov
   for(const step of ctx.room.updates)step(t,dt,cam)
   ctx.roomTip=ctx.room.hint||''
 })
 ctx.render=t=>{
   const throughGlass=windows(t,frameStep)
   render(t)
   ctx.tris+=throughGlass
   if(ctx.room){
    camera.position.copy(restore.pos);camera.quaternion.copy(restore.rot)
    camera.fov=restore.fov;camera.updateProjectionMatrix()
   }
 }
}
