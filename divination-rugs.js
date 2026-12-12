// Draw the dye pattern first, then break its edges into knots. The front and
// rear runs have different worn lanes, repeats and madder/indigo dye mixes.
export function rugMaterials(ctx,kit){
  const T=ctx.THREE
  function rug(dark){
    let seed=dark?58732:9231
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    const [field,deep,rose,teal,blue,gold,wool,leaf]=dark?
      ['#66412e','#1e2e39','#b36949','#567274','#364c60','#b58952','#d7be8d','#928868']:
      ['#a5583d','#352e2c','#803d2c','#4c6768','#304659','#d9a259','#e4ca97','#9b996e']
    const map=kit.painted(1536,768,(g,w,h)=>{
      const pi=Math.PI
      function poly(c,points,stroke=deep,width=1.7){
        g.beginPath()
        for(const [x,y] of points)g.lineTo(x,y)
        g.closePath();g.fillStyle=c;g.fill()
        if(width){g.lineWidth=width;g.strokeStyle=stroke;g.stroke()}
      }
      // Stepped star motifs follow the warp and weft on small scales.
      function star(x,y,n,r,inner,c,edge,weight){
        const p=[]
        for(let i=0;i<n*2;i++){
          const a=i*pi/n,b=i%2?inner:r
          p.push([x+Math.cos(a)*b,y+Math.sin(a)*b])
        }
        poly(c,p,edge,weight)
      }
      function bud(x,y,r,c,a=gold){
        star(x,y,8,r,r*.68,c,deep,1.5)
        star(x,y,4,r*.63,r*.29,a,deep,1)
        g.fillStyle=deep;g.fillRect(x-r*.14,y-r*.14,r*.28,r*.28)
      }
      function fan(x,y,size,turn,c){
        g.save();g.translate(x,y);g.rotate(turn);g.scale(size,size)
        poly(c,[[0,-18],[5,-10],[11,-13],[10,-5],[16,-4],[9,7],[4,7],[0,14],[-4,7],[-9,7],[-16,-4],[-10,-5],[-11,-13],[-5,-10]])
        poly(wool,[[0,-10],[5,0],[8,-3],[4,4],[0,6],[-4,4],[-8,-3],[-5,0]])
        g.restore()
      }
      g.fillStyle=field;g.fillRect(0,0,w,h)
      // Alternating flower heads and opposite-facing leaves on a lattice.
      g.lineJoin='round'
      for(let j=-4;j<=4;j++)for(let i=-6;i<=6;i++){
        const x=768+i*96+(j%2?48:0),y=384+j*61
        for(const d of [-1,1]){
          g.lineWidth=2;g.strokeStyle=deep
          g.beginPath();g.moveTo(x,y);g.lineTo(x+d*20,y+12)
          g.lineTo(x+d*28,y+49);g.lineTo(x+d*48,y+61);g.stroke()
          poly((i+j)%2?leaf:teal,[[x+d*23,y+29],[x+d*8,y+24],[x+d*6,y+34],[x+d*21,y+42]],deep,1)
          poly(gold,[[x+d*25,y+30],[x+d*36,y+21],[x+d*38,y+31],[x+d*26,y+39]],deep,1)
        }
        if((i+j)%2)bud(x,y,17,blue,wool)
        else fan(x,y,1.35,j%2?pi:0,rose)
      }
      function roundel(x,y,scale,c,contrast){
        g.save();g.translate(x,y);g.scale(scale,scale)
        const n=dark?12:16
        star(0,0,n,205,159,deep,wool,4)
        star(0,0,n,192,145,c,gold,3)
        for(let i=0;i<n;i++){
          fan(0,-152,1.35,0,i%2?rose:teal)
          bud(0,-110,16,i%2?teal:rose)
          g.rotate(2*pi/n)
        }
        star(0,0,8,125,77,contrast,wool,4)
        for(let i=0;i<8;i++){
          bud(0,-91,14,rose,wool);g.rotate(pi/4)
        }
        star(0,0,8,78,56,deep,gold,4)
        star(0,0,8,63,36,rose,wool,3)
        bud(0,0,32,teal,wool)
        g.restore()
      }
      g.save();g.beginPath();g.rect(111,111,w-222,h-222);g.clip()
      for(const x of [110,w-110])for(const y of [110,h-110])roundel(x,y,1.1,blue,teal)
      for(const d of [-1,1]){
        roundel(768+d*380,384,dark?.7:.54,blue,teal)
        for(const q of [-1,1])bud(768+d*254,384+q*146,40,blue,gold)
        bud(768+d*229,384,23,teal,wool)
      }
      roundel(768,384,1.14,dark?rose:blue,dark?blue:teal)
      g.restore()
      // Nested guard bands. Each side ends on a complete motif at the mitre.
      for(const [inset,c,l] of [[56,deep,112],[55,wool,103],[54,blue,94],[56,gold,66],[56,deep,59],[56,teal,52],[55,rose,45],[108,deep,4],[3,deep,4]]){
        g.strokeStyle=c;g.lineWidth=l;g.strokeRect(inset,inset,w-2*inset,h-2*inset)
      }
      for(let side=0;side<4;side++){
        g.save();g.translate([0,w,w,0][side],[0,0,h,h][side]);g.rotate(side*pi*.5)
        const span=(side%2?h:w)-112,steps=side%2?10:22
        for(let i=0;i<steps;i++){
          const x=56+i*span/steps
          for(const base of [15,97]){
            for(let j=0;j<4;j++){
              const dx=x+j*span/(steps*4)
              star(dx,base,4,7,4,j%2?gold:teal,wool,.85)
            }
          }
          if(i%2)fan(x,56,1.29,i%4===1?pi:0,blue)
          else bud(x,56,21,blue,wool)
          poly(leaf,[[x+14,56],[x+33,49],[x+49,56],[x+32,63]])
        }
        g.restore()
      }
      for(const x of [56,w-56])for(const y of [56,h-56])bud(x,y,32,teal,wool)
      // Local abrasion along paths and a washed-out fringe near windows.
      for(let i=0;i<125;i++){
        const x=rnd()*w,y=rnd()*h,r=12+rnd()**2*140
        const a=g.createRadialGradient(x,y,0,x,y,r)
        a.addColorStop(0,i%4?'#dbc2945b':'#231c1a59')
        a.addColorStop(1,'#e3c49900');g.fillStyle=a;g.fillRect(x-r,y-r,2*r,2*r)
      }
      const img=g.getImageData(0,0,w,h),p=img.data,src=p.slice()
      for(let y=0;y<h;y++){
        const shift=Math.round(1.4*Math.sin(y*.023)+.81*Math.sin(y*.114)+rnd()-.5)
        const weft=.9+.12*(y%2)+.065*(rnd()-.5)
        for(let x=0;x<w;x++){
          const i=(x+y*w)*4,j=4*(y*w+Math.max(0,Math.min(w-1,x+shift+Math.round((rnd()-.5)*2.56))))
          const lint=(rnd()-.48)*30+(rnd()>.98?28:0),v=weft*(.92+.077*(x%3)+.19*(rnd()-.5))
          p[i]=src[j]*v+lint;p[i+1]=src[j+1]*v+lint;p[i+2]=src[j+2]*v+lint
        }
      }
      g.putImageData(img,0,0)
    })
    map.anisotropy=8
    const mat=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.003,roughness:.96,side:T.DoubleSide})
    mat.name=dark?'Indigo and walnut wool':'Faded madder and pale wool'
    return mat
  }
  return [rug(false),rug(true)]
}
