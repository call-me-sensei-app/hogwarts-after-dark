// A separate camera layer keeps the foreground out of the lake reflection.
import {makeBroom} from './broom.js'
import {makeHands} from './gloves.js'
export function build(ctx){
 const {THREE:T,camera,scene,updates}=ctx
 const rig=new T.Group(),broom=makeBroom(T),hands=makeHands(T)
 scene.add(camera)
 camera.layers.enable(1)
 camera.add(rig);rig.add(broom,hands)
 const glint=new T.PointLight(0xd8e8ff,.105,1.12,1.85)
 glint.position.set(-.37,.29,-.24)
 rig.add(glint)
 rig.traverse(o=>{o.layers.set(1);o.castShadow=false;o.receiveShadow=false})
 rig.visible=false;ctx.broomRig=rig
 let sway=0
 updates.push((time,dt)=>{
  rig.visible=!!ctx.riding
  if(!rig.visible)return
  const t=ctx.rideTime
  const {sin,cos}=Math,body=camera.rotation.z
  sway=T.MathUtils.lerp(sway,body,1-Math.exp(-8*dt))
  const half=Math.tan(camera.fov*Math.PI/360)
  const low=.39*half
  const brace=.0035*sin(t*3.64)+.0012*cos(t*17.6)
  // The rider counters the bank with their wrists. The shaft stays close
  // to the vertical in the frame while the school rolls past behind it.
  rig.position.set(-.006+.004*sin(t*3.1)-sway*.033,-low+brace,-.542+.007*sin(t*4.1))
  rig.rotation.set(.239*half-.018+.009*sin(t*4.3),sway*.108-.010+.008*sin(t*2.1),-sway*.26+.02*sin(3.2*t))
  broom.userData.update?.(t)
  hands.userData.update?.(t)
 })
}
