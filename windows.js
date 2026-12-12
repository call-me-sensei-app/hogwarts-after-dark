import * as T from 'three'

// The lead and the coloured pieces of glass live in surface UVs. The light
// behind them comes from the same camera ray in a second render of the grounds.
// One scene pass serves every window, even the greenhouse roof.
const channels=new Map()
const inverseViewport={value:new T.Vector2(1,1)},gain={value:1}
export function liveGlass(material,zone,{stained=false}={}){
 const light=channels.get(zone)??{map:{value:null},open:{value:false}}
 channels.set(zone,light)
 material.userData.pane={zone,stained}
 material.customProgramCacheKey=()=>stained?'ground-glass-pigment':'ground-glass-clear'
 material.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{grounds:light.map,litPane:light.open,panePixel:inverseViewport,adaptation:gain})
   s.fragmentShader=`uniform sampler2D grounds;
     uniform bool litPane;
     uniform vec2 panePixel;
     uniform float adaptation;
   `+s.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     #ifdef USE_MAP
     if(litPane){
       vec3 lightRay=texture2D(grounds,gl_FragCoord.xy*panePixel).rgb*adaptation;
       vec3 dye=sampledDiffuseColor.rgb;
       float clarity=max(max(dye.r,dye.b),dye.g);
       float openArea=smoothstep(.028,.166,clarity);
       vec3 glassLight=${stained?`lightRay*(.44+.73*sqrt(dye))*mix(vec3(1.),diffuse,.18)
                      +diffuseColor.rgb*(.17+.14*(1.-openArea))`:
                    `lightRay*(.29+.69*dye)+vec3(.0024,.0032,.0043)*dye`};
       diffuseColor.rgb=mix(dye*.077+.001,glassLight,openArea);
     }
     #endif
   `)
 }
 return material
}

// Local floor origin in world metres, heading in quarter turns, then the
// half-width and half-depth of the surrounding masonry in world space.
export const views={
 21:[-51,49,-35,0,7.9,23],23:[-9,80,15,0,14,17],
 24:[-9,76,-22,1,10,10],25:[47,83,-30,0,10.26,10.26],
 26:[-9,73,15,0,14.3,16.2],29:[-9,65,15,2,14,14],
 30:[-51,41,-35,0,8.35,23],31:[23,76,-51,2,10,10],
 32:[-38,-7.4,137,2,9.01,9.01],33:[63,41,2,0,7.8,25],
 34:[25,58,-35,0,8.4,19.5],35:[-26,74,-51,2,8.6,11],
 36:[-65,40.16,-37,2,7.4,10.2],39:[-31,53,-51,0,10.73,10.73]
}
const central=['Grand Staircase · Portrait Gallery','East dormitory','West dormitory']
const wings=[
 ['hall','The Great Hall',22,17,12,25,40,70],
 ['library','West wing • library and celestial gallery',-50,13,15,20,40,70],
 ['gallery','The vaulted gallery',-27.5,11.5,3.37,21.58,40,49],
 ['dorms',central,-9,15,9.75,6.61,69,73.2]
]
const up=new T.Vector3(0,1,0)
export function outsideCamera(eye,cam,anchor){
 const [x,y,z,turn]=anchor
 eye.position.copy(cam.position).applyAxisAngle(up,turn*Math.PI/2)
 eye.position.x+=x;eye.position.y+=y;eye.position.z+=z
 eye.quaternion.setFromAxisAngle(up,turn*Math.PI/2).multiply(cam.quaternion)
 eye.near=cam.near;eye.far=cam.far;eye.fov=cam.fov;eye.aspect=cam.aspect
 eye.projectionMatrix.copy(cam.projectionMatrix)
 eye.projectionMatrixInverse.copy(cam.projectionMatrixInverse)
 eye.updateMatrixWorld()
}

export function windowRenderer(ctx,outdoors,exteriorFog,steps,showGrounds){
 const {renderer,camera,scene}=ctx
 const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:true})
 const eye=new T.PerspectiveCamera()
 const underwater=new T.FogExp2(0x10363d,.065)
 const materialSet=new Set()
 // The outside of the host wing is solid in distant shots. Clip ONLY the
 // enclosing shell for this view. Adjacent walls and spires still occlude it.
 const planes=[1,-1].flatMap(s=>[new T.Plane(new T.Vector3(s,0,0)),new T.Plane(new T.Vector3(0,s,0)),new T.Plane(new T.Vector3(0,0,s))])
 outdoors.traverse(o=>{
   if(!o.material||!(o.name.startsWith('Castle ·')||o.name==='Wall ivy and ferns'))return
   if(!o.material.isShaderMaterial)materialSet.add(o.material)
 })
 const groupNames=new Map()
 for(const name of [...central,...wings.map(a=>a[1]).flat()])groupNames.set(name,outdoors.getObjectByName(name))
 const suspend=[]
 function hide(names){
   for(const name of [names].flat()){
     const obj=groupNames.get(name)
     if(obj?.visible){suspend.push(obj);obj.visible=false}
   }
 }
 let previous=null
 return (t,dt)=>{
   if(previous){previous.open.value=false;previous.map.value=null;previous=null}
   const room=ctx.room
   let zone='suite',anchor=views[room?.id],host
   if(room){
     if(!anchor)return 0
   }else{
     const p=camera.position
     const which=wings.find(([,group,x,z,dx,dz,low,high])=>
       p.y>=low&&p.y<high&&Math.abs(p.x-x)<dx&&Math.abs(p.z-z)<dz)
     if(!which)return 0
     zone=which[0];host=which[1]
   }
   const channel=channels.get(zone)
   if(!channel)return 0
   const w=renderer.domElement.width,h=renderer.domElement.height
   inverseViewport.value.set(1/w,1/h)
   target.setSize(w,h)
   const fog=scene.fog,initialTarget=renderer.getRenderTarget(),clipping=renderer.localClippingEnabled
   const dirty=renderer.shadowMap.needsUpdate
   let triangles=0
   try{
     outsideCamera(eye,camera,anchor??[0,0,0,0])
     scene.fog=room?.id===32?underwater:exteriorFog
     if(room){
       showGrounds(true)
       for(const step of steps)step(t,dt,eye)
       if([23,26,29].includes(room.id))hide(central)
     }else{
       hide(host)
       if(zone==='dorms')anchor=[-9,69.2,15,0,14,14]
     }
     if(anchor){
       const [x,y,z,,rx,rz]=anchor
       const low=y-3,high=y+19
       const constants=[-x-rx,-high,-z-rz,x-rx,low,z-rz]
       planes.forEach((p,i)=>p.constant=constants[i])
       for(const m of materialSet){m.clippingPlanes=planes;m.clipIntersection=true}
       renderer.localClippingEnabled=true
     }
     renderer.setRenderTarget(target)
     renderer.render(scene,eye)
     triangles=renderer.info.render.triangles
   }finally{
     for(const obj of suspend)obj.visible=true
     suspend.length=0
     renderer.localClippingEnabled=clipping
     if(anchor)for(const m of materialSet){m.clippingPlanes=null;m.clipIntersection=false}
     renderer.setRenderTarget(initialTarget)
     scene.fog=fog
     if(room){
       showGrounds(false)
       if(dirty)renderer.shadowMap.needsUpdate=true
     }
   }
   gain.value=room?.id===32?1.4:ctx.period===1?2.05:1.12
   channel.map.value=target.texture
   channel.open.value=true;previous=channel
   return triangles
 }
}
