/* Deterministic rules, independent of the DOM. */
class GemsEngine {
  static levels = Array.from({length:10},(_,i)=>({moves:22+i,goals:[{type:i%5,count:10+i},{type:(i+3)%5,count:10+i}]}))
  constructor(level=0, random=Math.random){
    this.random=random;this.level=level;this.moves=GemsEngine.levels[level].moves;this.score=0
    this.collected=[0,0,0,0,0];this.board=this.freshBoard()
  }
  tile(){return {type:Math.floor(this.random()*5),special:''}}
  freshBoard(){
    for(let attempt=0;attempt<100;attempt++){
      const b=[]
      for(let i=0;i<49;i++){
        let choices=[0,1,2,3,4].filter(t=>!(i%7>1&&b[i-1].type===t&&b[i-2].type===t)&&!(i>13&&b[i-7].type===t&&b[i-14].type===t))
        b.push({type:choices[Math.floor(this.random()*choices.length)],special:''})
      }
      if(this.hint(b))return b
    }
    throw new Error('Could not create a playable board')
  }
  adjacent(a,b){return a>=0&&b>=0&&a<49&&b<49&&(Math.abs(a-b)===7||(Math.floor(a/7)===Math.floor(b/7)&&Math.abs(a-b)===1))}
  groups(b=this.board){
    const groups=[]
    for(let axis of [1,7])for(let line=0;line<7;line++){
      let run=[]
      for(let pos=0;pos<=7;pos++){
        const i=axis===1?line*7+pos:pos*7+line,tile=pos<7?b[i]:null
        if(run.length&&(!tile||tile.type<0||tile.type!==b[run[0]].type)){if(run.length>=3)groups.push(run);run=[]}
        if(tile&&tile.type>=0)run.push(i)
      }
    }
    return groups
  }
  hint(b=this.board){
    for(let i=0;i<49;i++)for(let j of [i+1,i+7])if(this.adjacent(i,j)){
      if(b[i].special==='rainbow'||b[j].special==='rainbow')return [i,j]
      const next=b.slice();[next[i],next[j]]=[next[j],next[i]]
      if(this.groups(next).length)return [i,j]
    }
    return null
  }
  won(){return GemsEngine.levels[this.level].goals.every(g=>this.collected[g.type]>=g.count)}
  status(){return this.won()?'won':this.moves<=0?'lost':'playing'}
  snapshot(){return this.board.map(t=>t?{...t}:null)}
  swap(a,b){
    if(!this.adjacent(a,b)||this.status()!=='playing')return {valid:false,frames:[]}
    const old=this.snapshot();[this.board[a],this.board[b]]=[this.board[b],this.board[a]]
    let groups=this.groups(),forced=[]
    if([this.board[a],this.board[b]].some(t=>t.special==='rainbow')){
      const both=this.board[a].special==='rainbow'&&this.board[b].special==='rainbow'
      const type=this.board[a].special==='rainbow'?this.board[b].type:this.board[a].type
      forced=this.board.flatMap((t,i)=>both||t.type===type||i===a||i===b?[i]:[])
    }
    if(!groups.length&&!forced.length){this.board=old;return {valid:false,frames:[]}}
    this.moves--;const frames=[];let chain=0
    while(groups.length||forced.length){
      chain++;const clear=new Set([...groups.flat(),...forced]),create=new Map()
      if(!forced.length)for(const group of groups){
        if(group.length<4)continue
        const at=group.includes(b)?b:group.includes(a)?a:group[Math.floor(group.length/2)]
        if(!this.board[at].special)create.set(at,{type:group.length>=5?-1:this.board[at].type,special:group.length>=5?'rainbow':group[1]-group[0]===1?'row':'column'})
      }
      // Expanding the set also activates special tiles reached by other specials.
      for(const i of clear){
        const tile=this.board[i]
        if(tile.special){create.delete(i)
          if(tile.special==='row')for(let k=0;k<7;k++)clear.add(Math.floor(i/7)*7+k)
          if(tile.special==='column')for(let k=0;k<7;k++)clear.add(i%7+k*7)
          if(tile.special==='rainbow')for(let k=0;k<49;k++)if(this.board[k].type===this.board[(i+1)%49].type)clear.add(k)
        }
      }
      for(const i of clear){const type=this.board[i].type;if(type>=0)this.collected[type]++;this.score+=10*chain}
      frames.push({board:this.snapshot(),clear:[...clear],chain})
      for(const i of clear)this.board[i]=null
      for(const [i,tile] of create)this.board[i]=tile
      // Record travel in rows, including tiles entering from above the board.
      const drops=Array(49).fill(0)
      for(let col=0;col<7;col++){
        let dest=6
        for(let row=6;row>=0;row--){
          const tile=this.board[row*7+col]
          if(!tile)continue
          this.board[dest*7+col]=tile
          drops[dest*7+col]=dest-row
          dest--
        }
        const incoming=dest+1
        for(;dest>=0;dest--){
          this.board[dest*7+col]=this.tile()
          drops[dest*7+col]=incoming
        }
      }
      frames.push({board:this.snapshot(),clear:[],chain,drops})
      groups=this.groups();forced=[]
      if(chain>=100){this.board=this.freshBoard();frames.push({board:this.snapshot(),clear:[],chain});break}
    }
    let shuffled=false
    if(!this.hint()&&this.status()==='playing'){this.board=this.freshBoard();shuffled=true}
    return {valid:true,frames,chain,shuffled}
  }
}
if(typeof module!=='undefined')module.exports=GemsEngine
