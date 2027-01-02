import {tally} from './stats.js'
import {trajectory} from './flight.js'
// Millimetres on the board, positive Y down. Shared by artwork and scoring.
export const sectors=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5]
export const rings=[6.35,15.9,99,107,162,170]
export function score(x,y){
  const r=Math.hypot(x,y)
  if(r<=rings[0])return {label:'BULL',points:50,double:true}
  if(r<=rings[1])return {label:'25',points:25}
  if(r>rings[5])return {label:'Pudło',points:0}
  const index=Math.floor(Math.atan2(x,-y)*10/Math.PI+20.5)%20
  const n=sectors[index]
  const factor=r>=rings[4]?2:r>=rings[2]&&r<=rings[3]?3:1
  return {label:['','','D','T'][factor]+n,points:n*factor,double:factor===2}
}

export function launch(aim,pace,slope){
  const shot=trajectory(aim,pace,slope)
  return {...shot,target:score(aim.x,aim.y),hit:score(shot.x,shot.y)}
}
export const modes={training:'Trening',high:'15 lotek',301:'301',501:'501'}
export function fresh(mode){
  return {mode,remaining:Number(mode)||0,total:0,count:0,turn:[],best:0,bust:false,over:false}
}
export const turnSum=g=>g.turn.reduce((sum,d)=>sum+d.hit.points,0)
export function record(g,dart){
  if(g.over||g.bust||g.turn.length===3)return g
  if(g.doubleIn){
    if(dart.hit.double)g={...g,doubleIn:false}
    else dart={...dart,hit:{...dart.hit,points:0}}
  }
  const turn=[...g.turn,dart], count=g.count+1
  const {points,double}=dart.hit
  const x01=!!Number(g.mode)
  const left=g.remaining-points
  const bust=x01&&(left<0||left===1||(left===0&&!double))
  const over=x01?left===0&&!bust:g.mode==='high'&&count===15
  const total=bust?g.total-turnSum(g):g.total+points
  const best=!bust&&(over||turn.length===3)?Math.max(g.best,turnSum({turn})):g.best
  const stats=x01?tally(g,dart,over,bust,turnSum({turn}),turn.length===3||over):g.stats
  return {...g,stats,turn,count,bust,over,total,best,remaining:x01?Number(g.mode)-total:0}
}
export function collect(g){
  return !g.over&&(g.bust||g.turn.length===3)?{...g,bust:false,turn:[]}:g
}

export function reaction(g){
  const hit=g.turn.at(-1)?.hit
  if(g.bust)return 'bust'
  if(g.over&&Number(g.mode))return 'checkout'
  if(turnSum(g)===180)return 'maximum'
  if(!hit?.points)return 'miss'
  if(hit.label==='BULL')return 'bull'
  if(hit.label==='T20')return 't20'
  if(hit.double)return 'double'
  return hit.label.startsWith('T')?'triple':'single'
}
