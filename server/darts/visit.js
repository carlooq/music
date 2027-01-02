import {record,launch} from '../../src/darts/game.js'
import {stroke} from '../../src/darts/flight.js'

// Accept exactly one complete visit. The client cannot submit a score.
export function visit(game,darts){
  let human=game
  if(!Array.isArray(darts)||!darts.length||darts.length>3)return null
  for(const d of darts){
    if(!d||human.bust||human.over||!Number.isFinite(d?.x)||!Number.isFinite(d?.y)||Math.hypot(d.x,d.y)>198.001)return null
    if(!Array.isArray(d.samples)||d.samples.length>2048||!d.samples.every((p,i)=>Number.isFinite(p?.t)&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&(!i||p.t>=d.samples[i-1].t)))return null
    const f=stroke(d.samples)
    if(!f||!Number.isFinite(f.pace)||!Number.isFinite(f.slope))return null
    human=record(human,launch({x:d.x,y:d.y},f.pace,f.slope))
  }
  return human.over||human.bust||human.turn.length===3?human:null
}
