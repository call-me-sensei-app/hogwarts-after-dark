import {walkers} from './gait.js'

// All four routes are continuous circuits in world space. The first point is
// an actor's mark for the tracking shot, not a spawn or a point to turn around.
const library=[
 [-28.12,15.6],[-28.01,7],[-28.22,-5.8],[-28.24,-10.6],[-30.73,-12.83],
 [-35,-12.87],[-42,-11.06],[-48,-9.24],[-54,-8.92],[-60,-9.05],[-65.28,-8.53],
 [-69.85,-3.14],[-70.8,9],[-70.36,24],[-70.82,42],[-69,51.2],
 [-62.3,54],[-50,53.58],[-39.7,53.8],[-31.4,53.53],[-28,49.3],
 [-27.87,38.1],[-28.13,31],[-28.08,22]
]
const armillary=[
 [-26.52,-4.54],[-26.49,4],[-26.61,16.9],[-26.57,28.2],[-26.71,32.4],
 [-24,36.18],[-18,36.98],[-11.4,36.72],[-6.31,39.07],[-5.82,45.6],
 [-8.63,50.62],[-15.22,52.23],[-23.21,50.95],[-23.88,45.4],[-22.17,39.44],
 [-21.54,31],[-22.16,22],[-23.13,15],[-22.2,7],[-20.9,-4],[-21.15,-10.7],
 [-23.83,-13.11],[-26.42,-11.4]
]
const viaduct=[
 [19.92,142],[19.83,116],[20.1,90],[20,74],[18.41,67],[14,62.63],
 [9.1,58.7],[7.7,54.6],[3,53.7],[-6,53.92],[-14.5,54.32],[-20.7,52.74],
 [-22.34,45.94],[-20.32,39.93],[-13.38,38.99],[-5.75,41.45],[-1,47.57],
 [5.41,47.49],[14.69,48.9],[23.5,47.43],[29.03,51.46],[29.72,60.2],
 [25.77,66.8],[24.17,75],[24.46,95.25],[24.08,121],[24.47,160],
 [24.27,188],[24.3,199],[24.32,204.36],[22.38,206.7],[20.32,204.14],
 [20.03,198],[19.95,188],[20.12,162]
]
const east=[
 [28.74,50.34],[23.71,46.2],[17.62,46.11],[13.53,49.38],[13.62,55.9],
 [20.41,61.62],[29.44,62.61],[35.83,58.6],[36.02,54.44],[41.56,53.73],[50.68,53.64],
 [62.71,54.18],[69.18,51.27],[70.38,44.4],[67.28,38.19],[56.1,37.84],
 [48.9,36.37],[48.08,30.09],[47.97,22.6],[47.71,15.52],[44.04,11.61],
 [42.25,7.65],[43.09,3.02],[46.05,.89],[44.11,-2.89],[38.29,-1.1],
 [37.43,6.2],[38.16,17.14],[38.04,23.9],[38.13,29.07],[37.41,38.54],
 [37.44,44.14],[36.85,46.7],[35.41,48.1],[32.51,49.63]
]

function paving(x,z){
 if(z>194)return 40.043
 if(z>72)return 40.029
 if(z>=42&&x>=0&&x<=44)return Math.hypot(x-22,z-57)<8.12?40.115:40.066
 if(z>=-10.25&&z<=33.25&&Math.abs(x+27.5)<3.12)return 40.08
 if(Math.abs(x+27)<3.22&&z<=50.74||Math.abs(x+70.8)<3.24||
   Math.abs(x+50)<3.91&&z>=34.04||Math.abs(x-46.16)<3.45&&z<51.18||
   Math.abs(x-70.96)<2.69&&z>=19.01)return 40.037
 if(x<0&&(Math.abs(z-54)<3.9||Math.abs(z-36.88)<3.33&&x>-27)||
   x>44&&(Math.abs(z-54)<3.69||Math.abs(z-37.85)<3))return 40.02
 return 40
}

export function build(ctx){
 const {THREE:T}=ctx,paths=[],updates=[]
 // Vary the spacing on bends. Each pair shares a lap time but retains
 // separate footsteps, lane, stride length and a small longitudinal stagger.
 function circuit(marks,lap,at,...cast){
   const base=new T.CatmullRomCurve3(marks.map(([x,z])=>new T.Vector3(x,40,z)),true)
   for(const [seed,scale,lane,delay] of cast){
     const pts=base.points.map((p,i)=>{
       const d=base.getTangent(i/marks.length)
       // At the east arch, narrow between the stone drum and the lantern.
       const narrow=marks===east&&p.z>43&&p.z<45
       const width=lane*(1+.12*Math.sin(i*2.29+seed))*(narrow?.65:1)
       return new T.Vector3(p.x+d.z*width,40,p.z-d.x*width)
     })
     const route=new T.CatmullRomCurve3(pts,true)
     paths.push({points:pts.map(p=>p.toArray()),seed,scale,loop:true,
       speed:route.getLength()/lap,offset:-(at+delay)/lap})
   }
 }
 // These lap times divide 576 seconds. Offsets are timed so that traffic
 // reaches shared crossings in turns for the full cycle, even in Walk mode.
 circuit(library,144,102,[51,1.02,.47,-.26],[67,.944,-.46,.34],
   [71,1.041,-.13,43],[84,1.011,.45,93],[63,.958,-.47,93.51])
 circuit(armillary,144,102,[48,.981,0,0],[98,.978,.16,97.2],[64,1.016,-.16,99.46])
 circuit(viaduct,288,54,[62,.956,.48,.11],[54,1.014,-.49,-.35],
   [85,.994,.08,112],[36,.972,-.46,143.5],[73,1.027,.41,144.03],[99,1.018,.17,203])
 circuit(east,192,70,[13,.957,.49,.04],[24,1.022,-.48,.43],
   [96,1.034,.11,-16],[74,.974,-.46,54],[83,1.01,.46,54.46],[59,1.033,-.13,86])

 const crowd=walkers({...ctx,updates},paths)
 crowd.name='Between lessons · castle grounds'
 ctx.updates.push((t,dt,cam)=>{
   crowd.visible=ctx.vigilTime==null
   if(!crowd.visible)return
   for(const step of updates)step(ctx.rideTime??t,dt,cam)
   for(const person of crowd.children){
     const p=person.position
     p.y=paving(p.x,p.z)
     person.visible=cam.position.distanceToSquared(p)<190*190
   }
 })
}
