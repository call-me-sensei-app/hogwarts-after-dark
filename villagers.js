// The station clock and High Street share one timetable. A traveller joins
// a continuous route at a particular landmark, even after a shot change.
import {walkers} from './gait.js'

export function build(ctx){
  const {THREE:T,scene,updates}=ctx
  const crowd=new T.Group()
  crowd.name='The last train · station and High Street'
  scene.add(crowd)
  const paths=[]
  function floorAt(x,z){
    for(const floor of ctx.floors){
      const y=floor(x,z,32)
      if(y!=null)return y
    }
    return z>398?32.25:31.03
  }
  const ground=([x,z])=>[x,floorAt(x,z),z]
  function meet(seed,scale,position,lookAt){
    paths.push({seed,scale,speed:0,offset:0,points:[ground(position),ground(lookAt)]})
  }
  // Keep a common repeat period so paths crossing each other stay safe
  // even after many minutes. Shorter errands have a more leisurely stride.
  const period=190
  function circuit(seed,scale,when,route,landmark){
    const i=route.indexOf(landmark)
    const points=route.slice(i).concat(route.slice(0,i)).map(ground)
    const length=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),true).getLength()
    paths.push({seed,scale,speed:length/period,offset:-when/period,points,loop:true})
  }

  // The west platform leads through one side of the vaulted underpass.
  // Follow the packing crates south, turn by the school approach and take
  // the opposite side of the steps back to the platform clock.
  function west(seed,scale,when,mark,d=0){
    const marks={
      platform:[12.5,419.34+d],
      arch:[20.78+d,404.34],
      inn:[18.68+d,384.44],
      books:[18.69+d,333.3]
    }
    const route=[
      marks.platform,[17.8,419.34+d],[20.28+d,418.6+d],[20.78+d,415.93],
      marks.arch,[20.68+d,398.33],[20.58+d,397.82],[20.19+d,394.18],[20.1+d,393.65],
      marks.inn,[18.93+d,372.3],[19.11+d,361.4],[18.88+d,350.3],marks.books,
      [19.23+d,315.84],[20+d*.3,311.24+d],[21.86,310.18+d],[23.15-d,312.72],
      [23.03-d,326.48],[22.03-d,344.3],[22.95-d,370.4],[22.87-d,385.61],
      [23.27-d,393.8],[23.27-d,394.2],[23.34-d,397.81],[23.34-d,398.27],
      [23.35-d,409],[23.47-d,417.1],[22.82,421.51],[20.55,422.32+d*.80],
      [10.62,422.29+d*.81],[5.76,422.46+d],[4.23+d*1.16,421.55],[5.47,419.49+d]
    ]
    circuit(seed,scale,when,route,marks[mark])
  }
  west(112,.987,23.48,'platform')
  west(136,.924,20.91,'platform',.85)
  west(32,.969,30,'arch',.05)
  west(43,.927,32,'inn')
  west(37,1.006,30.55,'inn',.91)
  west(114,.996,41,'books',.22)

  // Arrivals from the east luggage stand. Turn around the canopy columns,
  // walk past the sweet shop and return via the coach road. Not everyone
  // needs to go as far as the last shop.
  function east(seed,scale,when,mark,zEnd,d=0){
    const marks={
      luggage:[33.05,423.32-d],
      tailor:[24.58+d,354.18],
      apothecary:[24.85+d,320.54],
    }
    const route=[
      marks.luggage,[26.82,423.26-d],[22.19,422.7-d],[20.98+d*.8,419.03],
      [21.04+d*.8,407.81],[21.04+d*.8,398.21],[21.04+d*.8,397.81],
      [21.56+d,394.11],[21.64+d,393.6],[23.98+d,384.63],[24.86+d,369.7],marks.tailor,
      [24.47+d,341.1],
      ...(zEnd<315?[marks.apothecary]:[]),
      [25.27+d,zEnd+4.8],[24.28+d,zEnd+1.17],[22.02,zEnd-d],
      [21.1-d*.28,zEnd+2.7],[21.97-d*.93,342.4],[21.91-d*.94,357.4],[22.32-d*.89,382.81],
      [23.41-d*.8,393.68],[23.41-d*.8,394.15],[23.48-d*.8,397.84],[23.48-d*.8,398.23],
      [23.45-d*.8,412.27],[24.01-d,417.59],[26.74,419.36+d],[33.82,420.14+d*.3],
      [39.74,419.33+d],[44.11+d,419.71+d],[45.22+d,421.72],[41.28,423.43-d]
    ]
    circuit(seed,scale,when,route,marks[mark])
  }
  east(99,1.02,27,'luggage',312)
  east(19,1.021,38,'tailor',326)
  east(88,.976,38.6,'tailor',326,.92)
  east(26,.984,36,'apothecary',308)
  east(92,1.026,36.62,'apothecary',308,.96)

  meet(81,.939,[15.09,424.14],[16.45,423.88])
  meet(62,1.018,[16.43,424.19],[15.38,424.28])
  meet(97,.962,[36.5,418.86],[34.91,424.67])
  meet(57,.971,[17.84,359.24],[15.33,357.43])
  meet(108,.942,[17.73,358.05],[17.56,359.24])
  meet(52,.918,[26.75,329.3],[28.51,330.06])

  const local=Object.create(ctx)
  local.updates=[]
  const cast=walkers(local,paths,{winter:true,parent:crowd})
  updates.push((t,dt,cam)=>{
    const p=cam.position
    crowd.visible=Math.hypot(p.x-22,p.y-33,p.z-368)<305
    if(!crowd.visible)return
    for(const animate of local.updates)animate(ctx.rideTime??t,dt,cam)
    // Keep the soles at the actual step height and local snow depth.
    for(const actor of cast.children){
      const q=actor.position
      q.y=floorAt(q.x,q.z)
    }
  })
}
