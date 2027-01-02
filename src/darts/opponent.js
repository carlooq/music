import {sectors,launch,fresh,collect} from './game.js'

import {benchmarks} from './benchmarks.js'

// Separate scoring and finishing. Stable estimates for players outside the published lists.
export function profile(player){
  let seed=17
  for(const ch of player.id)seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0
  function rating(base){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return Math.max(12,Math.min(99,Math.round(base+24*(seed/4294967296-.5))))
  }
  const [average,checkout]=benchmarks[player.id]||[]
  const noise=rating(50)-50
  const avg=average??(player.rookie?71+noise*.45:player.rank?89-Math.max(0,player.rank-60)*.055+noise*.15:81+noise*.38)
  const finishingNoise=rating(50)-50
  const pct=checkout??((player.rank?33:player.rookie?23:29)+finishingNoise*.16)
  const clamp=n=>Math.min(99,Math.max(1,Math.round(n)))
  const accuracy=clamp(75+(avg-90)*2-(pct-36)*.55)
  const doubles=clamp(75+(pct-36)*3)
  const nerve=rating(70+(avg-90)*1.2)
  return {player,avg,pct,accuracy,doubles,nerve,look:{color:seed%6,metal:(seed>>>8)%3,pattern:(seed>>>16)%3}}
}

export const levels={
  real:{label:'Realny',regular:0,elite:0},
  hard:{label:'Trudny',regular:5,elite:3},
  medium:{label:'Średni',regular:15,elite:10},
  easy:{label:'Łatwy',regular:25,elite:18}
}

export function opponentProfile(player,level='real',elite=!!player.rank&&player.rank<=15){
  const base=profile(player)
  const reduction=levels[level][elite?'elite':'regular']/100
  if(!reduction)return base
  // Scale intended scoring pace, never the number of points awarded for a hit.
  return {...base,avg:base.avg*(1-reduction),pct:base.pct*(1-reduction),doubles:base.doubles-3*base.pct*reduction,reduction}
}

export function startOpponent(player,mode,rng=Math.random,level='real'){
  const form=Math.floor(rng()*5)-2
  return {...opponentProfile(player,level),form,game:fresh(mode),active:false}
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
  // Calibrated in complete 501 duels, including flight errors and busts.
  const sigma=target.factor===2
    ? 288/bot.pct+(75+3*(bot.pct-36)-bot.doubles)*.065
    : 7.97+(93-bot.avg)/5.55+(bot.pct-37)*.045+Math.max(0,85-bot.avg)*.046
  const pressure=(otherLeft<=100?1:0)+(bot.game.remaining<=50?1:0)
  return sigma*(1-.028*bot.form)*(1+pressure*(100-bot.nerve)/2200)
}
export function computerShot(bot,otherLeft,rng=Math.random,replay){
  const g=bot.game
  if(!bot.active||g.over||g.bust||g.turn.length===3)return null
  const target=g.doubleIn?targetFor(40,1):targetFor(g.remaining,3-g.turn.length)
  const sigma=spread(bot,target,otherLeft)
  // Sample hand error before launch. The common trajectory and board decide the hit.
  const radius=sigma*Math.sqrt(-2*Math.log(Math.max(1e-8,rng())))
  const angle=rng()*Math.PI*2
  const aim={x:target.x+radius*Math.cos(angle),y:target.y+radius*Math.sin(angle)}
  const pace=.96*Math.exp((rng()-.5)*.19),slope=(rng()-.5)*.065
  const shot=launch(aim,pace,slope)
  shot.target={points:target.points,double:target.factor===2}
  replay?.push({aim,pace,slope,target:shot.target})
  return shot
}

// Recreate the actual flight even if the simulator changes between sessions.
export function replayOpening({aim,pace,slope,target}){
  return {...launch(aim,pace,slope),target}
}
export function matchBot(player,match){
  const opening=!!match.opening?.length&&!match.human.count
  return {...opponentProfile(player,match.level,match.elite),form:match.form,active:opening,
    game:opening?{...fresh(match.human.mode),doubleIn:match.human.doubleIn}:match.computer}
}
