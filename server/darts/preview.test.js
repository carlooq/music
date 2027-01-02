import test from 'node:test'
import assert from 'node:assert/strict'
import {newSeason,start,finishLeg} from './season.js'
import {preview} from '../../src/darts/preview.js'
import {schedule} from '../../src/darts/season.js'

test('First match, subsequent match, old save and new tournament previews',()=>{
  let seed=812
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const s=newSeason()
  start(s,true,rng)
  start(s,false,rng)
  const r=s.run
  const first=preview(s)
  assert.equal(first.prize,schedule[1].prizes[1])
  assert.ok(first.sides.every(p=>!p.stats&&!p.games.length))
  const opponent=r.opponent
  for(let i=0;i<6;i++){
    Object.assign(r.match.human,{total:501,count:i===0?9:15,over:true,stats:{outs:1,attempts:2,high:100+i,max:1}})
    finishLeg(s,true,rng)
  }
  assert.notEqual(r.opponent,opponent)
  const [me,other]=preview(s).sides
  assert.equal(me.games[0].us,6)
  assert.equal(me.stats.points,3006)
  assert.equal(me.stats.darts,84)
  assert.equal(me.stats.high,105)
  assert.equal(me.stats.attempts,12)
  assert.equal(other.stats.matches,1)
  assert.equal(other.stats.outs,other.games[0].us)
  assert.ok(other.stats.darts>0)
  assert.ok(other.stats.attempts>=other.stats.outs)
  delete r.formBook
  assert.equal(preview(s).sides[1].stats,null)
  assert.equal(preview(s).sides[1].games.length,1)
})
test('Late entry and partial results never supply guessed averages',()=>{
  const s=newSeason()
  s.index=5
  s.run={opponent:1,reports:[],rounds:[{games:[[1,2,6,2],[1,3,6,1]]}],formBook:{1:{darts:54,matches:1}},phase:'main',step:1}
  const [a,b]=preview(s).sides
  assert.equal(a.games.length,0)
  assert.equal(b.games.length,2)
  assert.equal(b.stats,null)
})
