import test from 'node:test'
import assert from 'node:assert/strict'
import {applyTour,initial} from './tour.js'
import {newSeason,start,finishLeg} from './season.js'
import {players,standings,schedule,entry} from '../../src/darts/season.js'
import {targetFor,matchBot,replayOpening,passTurn} from '../../src/darts/opponent.js'
import {score,record,fresh} from '../../src/darts/game.js'

function random(){
 let n=1234
 return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
}
const pools={pc:150000,et:230000,masters:500000,uk:750000,match:1000000,ec:750000,slam:1000000,finals:750000,gp:750000,wc:5000000}
function check(s,i){
 const r=s.results.at(-1),e=schedule[i]
 assert.equal(r.i,i)
 assert.equal(s.index,i+1)
 assert.equal(s.results.length,114)
 const paid=r.pay.filter((_,j)=>!(j%2))
 assert.equal(new Set(paid).size,paid.length)
 assert.equal(r.pay.reduce((a,v,j)=>a+(j%2?v:0),0),pools[e.type],e.name)
 assert.equal(s.last.at(-1).games.length,1)
 const main=s.last.filter(r=>!r.title.startsWith('Eliminacje'))
 const ids=new Set(main.flatMap(r=>r.games.flatMap(([a,b])=>[a,b])))
 assert.equal(ids.size,e.size,e.name)
 assert.ok([...ids].every(id=>players[id]))
 if(e.type==='slam')assert.equal(main[0].games.length,48)
}
test('Season from debut to the Worlds, all main fields, prize funds, legs and sets',()=>{
 const s=newSeason(),rng=random()
 assert.equal(standings(s).at(-1).id,0)
 assert.equal(schedule.length,57)
 for(let i=0;i<57;i++){
   assert.notEqual(entry(s),'Bez kwalifikacji')
   start(s,false,rng)
   assert.ok(s.run)
   let legs=0
   while(s.run&&legs++<300)finishLeg(s,true,rng)
   check(s,i)
   assert.equal(s.results.at(-1).winner,0)
   assert.equal(s.results.at(-1).prize,schedule[i].prizes.at(-1))
 }
 assert.equal(standings(s)[0].id,0)
})
test('Passing all events pays rivals only, rejects replays, rolls off earnings',()=>{
 const rng=random()
 const act=(d,action,index=d.circuit?.index)=>applyTour(d,{action,version:d.version,index},Date.now(),rng)?.data
 let d=act(initial(),'career')
 assert.equal(act(d,'nextYear'),undefined)
 const original=standings(d.circuit)
 for(let i=0;i<57;i++){
   d=act(d,'skip')
   check(d.circuit,i)
   assert.equal(act(d,'skip',i),undefined)
   assert.equal(d.wallet,0)
   assert.ok(d.circuit.results.at(-1).winner)
 }
 assert.notDeepEqual(standings(d.circuit),original)
 const end=standings(d.circuit)
 d=act(d,'nextYear')
 assert.equal(d.circuit.year,2)
 assert.deepEqual(standings(d.circuit),end)
 assert.equal(standings(d.circuit,'pc')[0].money,0)
 assert.ok(standings(d.circuit,'pro')[0].money)
 const expired=d.circuit.results[0].pay
 d=act(d,'skip')
 const latest=d.circuit.results.at(-1).pay
 const sums=end.reduce((a,row)=>({...a,[row.id]:row.money}),{})
 for(const [pay,factor] of [[expired,-1],[latest,1]]){
   for(let j=0;j<pay.length;j+=2)sums[pay[j]]=(sums[pay[j]]||0)+factor*pay[j+1]
 }
 for(const row of standings(d.circuit))assert.equal(row.money,sums[row.id])
})
test('Server visits continue between legs, preserve purchases, pay exactly once',()=>{
 const rng=random()
 let d={...initial(),wallet:100,owned:[5]}
 function act(action,darts){
   d=applyTour(d,{action,version:d.version,index:d.circuit?.index,darts},Date.now(),rng).data
 }
 act('career')
 act('skip')
 act('start')
 for(let i=0;i<300&&d.circuit.run;i++){
   let left=d.circuit.run.match.human.remaining
   const darts=[]
   for(let n=3;n>0&&left>0;n--){
     const {x,y}=targetFor(left,n)
     darts.push({x,y,samples:[{x:0,y:0,t:0},{x:0,y:-96,t:100}]})
     left-=score(x,y).points
   }
   act('visit',darts)
 }
 assert.equal(d.circuit.index,2)
 const reports=d.circuit.results.at(-1).reports
 assert.equal(reports.length,7)
 assert.deepEqual(reports.at(-1).score,[8,0])
 assert.equal(reports.at(-1).pair[0].outs,8)
 assert.equal(reports.at(-1).pair[0].points,501*8)
 assert.ok(reports.at(-1).pair[1].darts>0)
 assert.equal(d.wallet,15100)
 assert.deepEqual(d.owned,[5])
 assert.equal(d.total,15000)
 assert.equal(d.circuit.last.at(-1).games[0][2],8)
})
test('Grand Prix double-in',()=>{
 const game=record({...fresh('501'),doubleIn:true},{hit:score(0,-103)})
 assert.equal(game.remaining,501)
 const open=record(game,{hit:score(0,-166)})
 assert.equal(open.remaining,461)
 assert.equal(open.doubleIn,false)
})

test('Replay CPU openers from 501, including a new set after an even number of legs',()=>{
 const rng=random()
 for(const type of ['pc','gp']){
   const s=newSeason()
   start(s,false,rng)
   const r=s.run
   Object.assign(r,{type,set:2,target:3})
   for(const starts of [true,true,false]){
     finishLeg(s,true,rng)
     const m=JSON.parse(JSON.stringify(r.match))
     const p=players[r.opponent],b=matchBot(p,m)
     assert.equal(b.active,starts)
     assert.equal(b.game.remaining,501)
     if(!starts)continue
     assert.equal(m.opening.length,3)
     for(const flight of m.opening)b.game=record(b.game,replayOpening(flight))
     const after=passTurn(m.human,b)
     assert.equal(after.bot.active,false)
     assert.deepEqual(after.bot.game,m.computer)
     assert.equal(matchBot(p,{...m,human:{...m.human,count:3}}).active,false)
     delete m.opening
     assert.deepEqual(matchBot(p,m).game,m.computer)
   }
 }
})

test('Difficulty follows live TOP 15, survives saves and is locked through the whole match',()=>{
 const rng=random()
 let d=initial()
 const act=(action,level)=>applyTour(d,{action,level,index:d.circuit?.index,version:d.version},Date.now(),rng)
 assert.equal(act('difficulty','invalid'),null)
 assert.equal(act('difficulty','constructor'),null)
 d=act('difficulty','medium').data
 d=act('career').data
 d=act('skip').data
 d=act('start').data
 const elite=standings(d.circuit).slice(0,15).map(p=>p.id)
 assert.deepEqual(d.circuit.run.elite,elite)
 d=JSON.parse(JSON.stringify(act('difficulty','easy').data))
 const s=d.circuit,r=s.run
 assert.equal(d.level,'easy')
 assert.equal(r.match.elite,elite.includes(r.opponent))
 assert.equal(r.match.level,'medium')
 const opponent=r.opponent
 for(let i=0;i<r.target&&r.opponent===opponent;i++){
   assert.equal(r.match.level,'medium')
   finishLeg(s,true,rng)
 }
 assert.notEqual(r.opponent,opponent)
 assert.equal(r.match.level,'easy')
 assert.equal(r.match.elite,elite.includes(r.opponent))
})
