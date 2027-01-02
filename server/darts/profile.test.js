import test from 'node:test'
import assert from 'node:assert/strict'
import {publicProfile,retire} from './profile.js'
import {initial,applyTour} from './tour.js'
import {newSeason,start,finishLeg} from './season.js'

function rng(){
  let x=57
  return ()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296)
}
test('Public profile excludes preseason, opponent reports, inventory and wallet',()=>{
  const data={...initial(),wallet:551,owned:[3],circuit:newSeason()}
  const read=()=>publicProfile(data,'Jan',false)
  const blank=read()
  assert.equal(blank.matches,0)
  assert.equal(blank.bestRank,null)
  for(const field of ['wallet','owned','run','circuit','history','seasons','version'])assert.ok(!(field in blank))
  const s=data.circuit
  const report={pair:[{points:501,darts:9,max:2,attempts:1,outs:1,high:141},{points:90,darts:3}],score:[6,0],nines:1}
  s.run={reports:[report]}
  assert.equal(read().nines,1)
  s.run=null
  s.index=1
  const row={...s.results.at(-1),i:0,winner:0,reports:[report],rank:8}
  s.results[113]=row
  assert.deepEqual(read().cups,[{year:1,i:0}])
  assert.equal(read().bestAverage,167)
  assert.equal(read().stats.darts,9)
  assert.equal(read().wins,1)
  assert.equal(read().bestRank,8)
  const archived={year:3}
  retire(archived,row)
  assert.deepEqual(archived.records.cups,read().cups)
  assert.equal(archived.records.nines,1)
})
test('Perfect legs are counted for the human player once per completed match',()=>{
  const s=newSeason(),random=rng()
  start(s,false,random)
  const r=s.run
  r.score[0]=r.target-1
  Object.assign(r.match.human,{over:true,count:9,total:501})
  finishLeg(s,true,random)
  assert.equal(s.run.reports[0].nines,1)
  assert.equal(s.run.nines,0)
})
test('Advancing calendar matches individual skips and cannot interrupt play or cross seasons',()=>{
  const data={...initial(),circuit:newSeason(),wallet:50}
  const move=(d,action,to,random)=>applyTour(d,{version:d.version,index:d.circuit.index,action,to},Date.now(),random)?.data
  const random=rng()
  let single=data
  for(let i=0;i<12;i++)single=move(single,'skip',null,random)
  const bulk=move(data,'advance',12,rng())
  assert.deepEqual(bulk.circuit,single.circuit)
  assert.equal(bulk.wallet,50)
  assert.equal(bulk.total,0)
  for(const n of [12,4,13.2,57])assert.equal(move(bulk,'advance',n),undefined)
  const active=move(data,'start',null,rng())
  assert.equal(move(active,'advance',5),undefined)
})
