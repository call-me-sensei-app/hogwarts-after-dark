import * as T from 'three'

// One unbroken lap, all distances in metres. The fourth ordinate is the
// desired airspeed, with a little time traded for height on each climb.
export const flightDuration=120
const marks=[
 // Rush along the lake, skim past the boat landing and duck under the viaduct.
 [143,13,214,25],[108,4.3,182,31],[78,2.1,157,33],[48,3.2,144,32],
 [22,6.1,143.15,30],[-9,13,137,29],[-44,28,119,25],
 // Follow the cliff then pop up over the library.
 [-81,48,91,23],[-91,60,58,21],[-76,70,21,20],[-62,85,-7,19],[-50,101,-33,18],
 // Bank around the Astronomy Tower and climb into the heart of the spires.
 [-24,114,-55,17],[11,121,-56,18],[39,117,-36,18],[41,105,-5,19],
 [18,96,23,18],[-4,91,36,17],[-27,95,28,17],[-34,104,6,17],
 [-23,116,-20,18],[13,120,-26,20],[54,111,-1,24],[99,93,25,29],
 // Fall down into the oval, skim the grass and pull through the north hoop.
 [153,82,43,31],[201,74,31,31],[221,56,8,33],[223,39,-14,36],
 [221,23,-41,39],[232,20.4,-67,42],[244,21,-97,41],[238,27,-128,37],
 [234,36,-149,31],[228,50,-165,27],[215,69,-181,24],[188,84,-195,25],
 // Skirt the treetops, dropping down into the gamekeeper's clearing.
 [128,90,-212,33],[65,82,-232,38],[-20,73,-239,38],[-91,70,-239,34],
 [-158,63,-229,30],[-188,65,-207,27],[-183,51,-171,24],[-157,39.5,-143,22],
 [-127,36,-117,20],[-106,63,-88,20],
 // Summit and a long accelerating dive down the western shore.
 [-87,101,-54,20],[-60,133,-24,19],[-24,145,4,18],[7,137,42,21],
 [11,110,89,31],[-4,64,143,41],[-31,44,206,43],[-49,61,268,37],
 [-53,74,333,35],[-38,68,387,31],[-23,47,418,23],[-5,39,426.3,19],
 // Skim the engine and the snowy station roof, then slip between the shops.
 [14,39.3,425.5,15],[30,47.2,416,16],[31,51,403,18],[25,43,389,21],
 [21,35,374,23],[23.8,33.4,354,27],[20.45,34,333,28],[22,34,307,28],
 // The coach road and gatehouse. Break over the lake and return to the start.
 [21.3,35.5,289,29],[23.8,38,265,31],[20.4,41.1,239,30],[22.8,43.1,218,29],
 [22,43.5,192,26],[24,49,166,23],[41,51,147,23],[74,43,143,24],
 [119,30,151,26],[157,24,171,24],[177,20,194,19],[173,18,214,15],[158,16,220,17]
]
const path=new T.CatmullRomCurve3(marks.map(([x,y,z])=>new T.Vector3(x,y,z)),true,'centripetal')
const count=marks.length*120
const lengths=path.getLengths(count)
const wrap=x=>x-Math.floor(x)
const N=marks.length
function speed(p){
 const i=Math.floor(p)%N,k=p-Math.floor(p)
 return T.MathUtils.lerp(marks[i][3],marks[(i+1)%N][3],k*k*(3-2*k))
}
const clock=new Float64Array(count+1)
for(let i=1;i<=count;i++)clock[i]=clock[i-1]+(lengths[i]-lengths[i-1])/speed((i-.5)/120)
const lap=clock[count]
function parameter(time){
 const t=wrap(time/flightDuration)*lap
 let a=0,b=count
 while(b-a>1){
  const m=(a+b)>>1
  if(clock[m]>t)b=m
  else a=m
 }
 return (a+(t-clock[a])/(clock[b]-clock[a]))/count
}
const point=(t,out)=>path.getPoint(parameter(t),out)
const behind=new T.Vector3(),ahead=new T.Vector3(),near=new T.Vector3(),far=new T.Vector3()
const tangent=new T.Vector3(),target=new T.Vector3(),gaze=new T.Vector3()
// Half-glances towards a feature let the rider see into each turn, while
// keeping the body of the broom aligned with the forward motion.
const sights=[
 // Start, ease in, hold until, finish, strength, target
 [-2,0,.7,3.2,.28, 0,64,11],
 [6,10,14,18,.43, -16,70,9],
 [17,20,22.4,25,.34, 0,83,12],
 [23,26.5,31,33,.48, -9,94,15],
 [32,33,33.5,35,.24, -10,96,-22],
 [35,38,40.5,44,.38, 234,30,-80],
 [46.4,47.3,48.3,49.1,.25, 234,36,-149],
 [50,53.5,57,61,.42, -11,71,0],
 [61,64,65.5,66.8,.34, -145,29,-139],
 [68,72,75,79,.50, -10,78,-12],
 [75,78,80,82,.34, 13,82,25],
 [80,81.5,82,84,.27, 63,49,26],
 [90,93,94,96,.32, 22,38,410],
 [94,95.5,96.4,97,.32, 12,34,427],
 [109,110,110.5,111.7,.20, 64,8,112],
 [115,118.4,119,122,.33, 1,51,11]
]

export function flyPath(t,camera){
 const f=parameter(t),k=speed(f*N)
 path.getPoint(f,camera.position)
 // The rider turns to scan the next bend just before rolling into it. Sample
 // both sides of the turn so the horizon never snaps at a spline joint.
 point(t-.83,behind)
 point(t-.26,near)
 point(t+.72,ahead)
 point(t+1.38,far)
 tangent.subVectors(ahead,near).normalize()
 const dx=far.x-ahead.x,dz=far.z-ahead.z
 const bx=near.x-behind.x,bz=near.z-behind.z
 const yaw=Math.atan2(bz*dx-bx*dz,bx*dx+bz*dz)
 const bank=.66*Math.tanh(yaw*1.18)
 tangent.y=tangent.y*(tangent.y>0?.68:.86)-.057-T.MathUtils.smoothstep(camera.position.y,74,161)*.27
 tangent.normalize()
 const at=wrap(t/flightDuration)*flightDuration
 for(const [a,b,c,d,amount,x,y,z] of sights){
  const sec=at>115&&a<0?at-flightDuration:at<5&&d>flightDuration?at+flightDuration:at
  if(sec<=a||sec>=d)continue
  const w=T.MathUtils.smoothstep(sec,a,b)*(1-T.MathUtils.smoothstep(sec,c,d))
  gaze.set(x,y,z).sub(camera.position).normalize()
  tangent.lerp(gaze,w*amount).normalize()
 }
 target.copy(camera.position).add(tangent)
 camera.lookAt(target)
 camera.rotateZ(bank+.006*Math.sin(t*Math.PI*2/6))
 const plunge=T.MathUtils.smoothstep((near.y-ahead.y)/k,.03,.64)
 camera.fov=67+13*T.MathUtils.smoothstep(k,14,42)+4*plunge
 camera.updateProjectionMatrix()
}

