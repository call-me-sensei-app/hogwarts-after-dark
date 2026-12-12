// Local two-player chess. Each square is indexed from a8 (0) to h1 (63).
// Upper case is White. Keep the array identity stable for the renderer.
const lines=[[0,-1],[0,1],[-1,0],[1,0]]
const diagonals=[[-1,-1],[-1,1],[1,-1],[1,1]]
const compass=[...lines,...diagonals]
const horse=[[-2,-1],[-2,1],[2,-1],[2,1],[-1,-2],[-1,2],[1,-2],[1,2]]
const square=(x,y)=>x<0||y<0||x>=8||y>=8?-1:y*8+x
const isWhite=p=>p===p.toUpperCase()

// Attacks are geometric. A pinned piece can still protect a square from
// the opposing king. Do not include castling or forward pawn moves here.
function attacked(board,n,white){
 const x=n%8,y=n>>3
 const pawn=white?'P':'p',knight=white?'N':'n'
 for(const dx of [-1,1]){
  if(board[square(x+dx,y+(white?1:-1))]===pawn)return true
 }
 for(const [dx,dy] of horse){
  if(board[square(x+dx,y+dy)]===knight)return true
 }
 for(const [dx,dy] of compass){
  for(let d=1;d<8;d++){
   const j=square(x+d*dx,y+d*dy)
   if(j<0)break
   const p=board[j]
   if(!p)continue
   if(isWhite(p)===white){
    const t=p.toUpperCase()
    if(t==='Q'||t===(dx&&dy?'B':'R')||(t==='K'&&d===1))return true
   }
   break
  }
 }
 return false
}

function move(board,from,to){
 const p=board[from],t=p.toUpperCase()
 if(t==='P'&&from%8!==to%8&&!board[to]){
  // En passant removes the bypassed pawn, possibly exposing a rook attack.
  board[to+(p==='P'?8:-8)]=null
 }
 if(t==='K'&&Math.abs(to-from)===2){
  const side=Math.sign(to-from),rook=from+(side>0?3:-4)
  board[from+side]=board[rook]
  board[rook]=null
 }
 board[to]=t==='P'&&(to<8||to>=56)?(p==='P'?'Q':'q'):p
 board[from]=null
}

function legalMoves(board,from,white,rights,ep){
 const x=from%8,y=from>>3,t=board[from].toUpperCase()
 const result=[]
 function add(to){
  if(to<0)return
  const victim=board[to]
  if(victim&&(isWhite(victim)===white||victim.toUpperCase()==='K'))return
  const test=board.slice()
  move(test,from,to)
  if(!attacked(test,test.indexOf(white?'K':'k'),!white))result.push(to)
 }
 if(t==='P'){
  const dir=white?-1:1
  const next=square(x,y+dir),far=square(x,y+2*dir)
  if(!board[next]){
   add(next)
   if(y===(white?6:1)&&!board[far])add(far)
  }
  for(const dx of [-1,1]){
   const to=square(x+dx,y+dir)
   if(to===ep||board[to])add(to)
  }
 }else if(t==='K'||t==='N'){
  for(const [dx,dy] of t==='K'?compass:horse)add(square(x+dx,y+dy))
  if(t==='K'&&from===(white?60:4)&&!attacked(board,from,!white)){
   for(const side of [-1,1]){
    const rook=from+(side>0?3:-4)
    if(!rights.has(rook)||board[rook] !== (white?'R':'r'))continue
    if(board[from+side]||board[from+2*side]||(side<0&&board[from-3]))continue
    // A one-step king move must be legal before testing the full castle.
    if(result.includes(from+side))add(from+2*side)
   }
  }
 }else{
  const directions=t==='Q'?compass:t==='R'?lines:diagonals
  for(const [dx,dy] of directions){
   for(let d=1;d<8;d++){
    const to=square(x+d*dx,y+d*dy)
    if(to<0)break
    add(to)
    if(board[to])break
   }
  }
 }
 return result
}

function insufficient(board){
 let knights=0,bishops=0,shade=-1
 for(let j=0;j<64;j++){
  const t=board[j]?.toUpperCase()
  if(!t||t==='K')continue
  if(t==='N'){knights++;continue}
  if(t!=='B')return false
  const color=(j+(j>>3))%2
  if(shade!==-1&&shade!==color)return false
  bishops++;shade=color
 }
 return knights===0||(!bishops&&knights===1)
}

export function chessGame(){
 const board=Array(64).fill(null),positions=new Map()
 let white,selected,label,legal,rights,ep,halfMoves,ended
 function update(){
  const side=white?'White':'Black'
  const check=attacked(board,board.indexOf(white?'K':'k'),!white)
  legal=board.map((p,n)=>p&&isWhite(p)===white?legalMoves(board,n,white,rights,ep):[])
  const enPassant=ep>=0&&legal.some((moves,n)=>board[n]?.toUpperCase()==='P'&&moves.includes(ep))?ep:-1
  const key=board.map(p=>p||'.').join('')+side+[...rights].join(',')+'/'+enPassant
  const occurrences=(positions.get(key)||0)+1
  positions.set(key,occurrences)
  ended=true
  if(!legal.some(moves=>moves.length)){
   label=check?'Checkmate · '+(white?'Black':'White')+' wins':'Stalemate · Draw'
  }else if(insufficient(board))label='Draw · Insufficient material'
  else if(halfMoves>=150)label='Draw · 75 moves'
  else if(occurrences>=5)label='Draw · Fivefold repetition'
  else{
   label=side+' to move'+(check?' · Check':'')
   ended=false
  }
 }
 function reset(){
  board.fill(null)
  for(const [row,text] of [[0,'rnbqkbnr'],[1,'pppppppp'],[6,'PPPPPPPP'],[7,'RNBQKBNR']]){
   for(let i=0;i<8;i++)board[row*8+i]=text[i]
  }
  positions.clear()
  white=true;selected=-1;ep=-1;halfMoves=0;rights=new Set([0,7,56,63])
  update()
 }
 function play(n){
  if(ended)return false
  if(!Number.isInteger(n)||n<0||n>=64||n===selected){selected=-1;return false}
  if(selected===-1||!legal[selected].includes(n)){
   selected=board[n]&&isWhite(board[n])===white?n:-1
   return false
  }
  const from=selected,t=board[from].toUpperCase()
  // Revoke rights permanently when a king or rook moves or a rook is taken.
  if(t==='K'){
   rights.delete(white?56:0);rights.delete(white?63:7)
  }
  rights.delete(from);rights.delete(n)
  halfMoves=t==='P'||board[n]?0:halfMoves+1
  ep=t==='P'&&Math.abs(from-n)===16?(from+n)/2:-1
  move(board,from,n)
  white=!white;selected=-1;update()
  return true
 }
 reset()
 return {
  board,play,reset,
  get label(){return label},
  get selected(){return selected},
  get targets(){return selected===-1?[]:legal[selected].slice()}
 }
}
