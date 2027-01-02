import {sectors,launch,fresh,collect} from './game.js'

// Game ratings, not measured PDC statistics. Stable by player, independent of user skill.
export function profile(player){
  let seed=17
  for(const ch of player.id)seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0
  function rating(base){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return Math.max(12,Math.min(99,Math.round(base+24*(seed/4294967296-.5))))
  }
  const base=player.rookie?13:player.rank?94-64*((player.rank-1)/127)**.65:28
  const accuracy=rating(base),doubles=rating(base),nerve=rating(30+.61*base)
  return {player,accuracy,doubles,nerve,look:{color:seed%6,metal:(seed>>>8)%3,pattern:(seed>>>16)%3}}
}

export function startOpponent(player,mode,rng=Math.random){
  const form=Math.floor(rng()*5)-2
  return {...profile(player),form,game:fresh(mode),active:false}
}

export function passTurn(human,bot){
  const current=bot.active?bot.game:human
  if(current.over||(!current.bust&&current.turn.length<3))return {human,bot}
  return bot.active
    ?{human,bot:{...bot,game:collect(bot.game),active:false}}
    :{human:collect(human),bot:{...bot,active:true}}
}

const targets=[]
for(let n=20;n>=1;n--){
  const angle=sectors.indexOf(n)*Math.PI/10
  for(const [factor,r] of [[1,132],[2,166],[3,103]])
    targets.push({x:r*Math.sin(angle),y:-r*Math.cos(angle),factor,points:n*factor})
}
targets.push({x:0,y:0,factor:2,points:50},{x:0,y:-11,factor:1,points:25})
const finish=n=>n===50||n>=2&&n<=40&&n%2===0
const setup=n=>[40,32,36,24,16,20,12,8].indexOf(n)
const routes=new Map()
function canClose(n,darts){
  if(finish(n))return true
  if(n<2||darts<2||n>60*darts-10)return false
  return targets.some(t=>canClose(n-t.points,darts-1))
}

// Choose a legal checkout when available. Otherwise leave a preferred double
// or score heavily without leaving a bogey number for the next visit.
export function targetFor(n,darts){
  if(finish(n))return targets.find(t=>t.factor===2&&t.points===n)
  if(n>230)return targets[2]
  const key=n*4+darts
  if(routes.has(key))return routes.get(key)
  let best,highest=-Infinity
  for(const t of targets){
    const left=n-t.points
    if(left<2)continue
    let value=t.points
    if(darts>1&&canClose(left,darts-1))value+=500
    if(finish(left))value+=200+(setup(left)>=0?60-setup(left)*5:0)-(left===50?50:0)
    if(t.points===50)value-=65
    if(t.factor===1&&t.points<=20&&finish(left))value+=115
    if(left<=170&&!canClose(left,3))value-=45
    if(value>highest){best=t;highest=value}
  }
  routes.set(key,best)
  return best
}

export function spread(bot,target,otherLeft){
  const skill=target.factor===2?bot.doubles:bot.accuracy
  const pressure=(otherLeft<=100?1:0)+(bot.game.remaining<=50?1:0)
  return (bot.player.rookie?1.12:1)*(7+(100-skill)*.22)*(1-.075*bot.form)*(1+pressure*(100-bot.nerve)/360)
}
export function computerShot(bot,otherLeft,rng=Math.random){
  const g=bot.game
  if(!bot.active||g.over||g.bust||g.turn.length===3)return null
  const target=g.doubleIn?targetFor(40,1):targetFor(g.remaining,3-g.turn.length)
  const sigma=spread(bot,target,otherLeft)
  // Sample hand error before launch. The common trajectory and board decide the hit.
  const radius=sigma*Math.sqrt(-2*Math.log(Math.max(1e-8,rng())))
  const angle=rng()*Math.PI*2
  const aim={x:target.x+radius*Math.cos(angle),y:target.y+radius*Math.sin(angle)}
  const shot=launch(aim,.96*Math.exp((rng()-.5)*.19),(rng()-.5)*.065)
  shot.target={points:target.points,double:target.factor===2}
  return shot
}
