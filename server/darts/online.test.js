import test from 'node:test'
import assert from 'node:assert/strict'
import {changeRoom,online} from './online.js'
import {issue,signer} from '../stars/keys.js'
import {fresh,collect,record,launch} from '../../src/darts/game.js'
import {line,combine} from '../../src/darts/stats.js'
const samples=[{x:0,y:0,t:0},{x:0,y:-96,t:100}]
const t20={x:0,y:-103,samples},bull={x:0,y:0,samples}
const maximum=[t20,t20,t20]
test('Two clients play a signed 501, reject intruders, stale updates and wrong turns',async t=>{
  let doc
  t.mock.method(globalThis,'fetch',async(url,init)=>{
    if(url.includes('userStats'))return Response.json({fields:{username:{stringValue:url.includes('alice')?'Alice':'Bob'}}})
    if(init.method==='PATCH'){
      assert.ok(url.includes(doc?'updateTime='+doc.updateTime:'exists=false'))
      doc={...JSON.parse(init.body),updateTime:String(Number(doc?.updateTime||0)+1)}
    }
    return Response.json(doc)
  })
  const keys=signer(issue())
  let code
  async function call(uid,action,version,darts,status=200){
    return online({keys,uid,now:1,database:'db',headers:{},input:{action,code,version,darts},send:(s,x)=>{assert.equal(s,status);return x}})
  }
  code=(await call('alice','create')).code
  await call('alice','throw',1,maximum,409)
  assert.equal((await call('bob','join')).me,1)
  await call('third','join',2,null,409)
  await call('bob','throw',2,maximum,409)
  await call('alice','throw',2,[t20],409)
  await call('alice','throw',2,maximum)
  await call('alice','throw',2,maximum,409)
  assert.equal((await call('bob','read')).games[0].remaining,321)
  await call('bob','throw',3,maximum)
  await call('alice','throw',4,maximum)
  await call('bob','throw',5,maximum)
  const aim=(sectorIndex,r)=>({x:r*Math.sin(sectorIndex*Math.PI/10),y:-r*Math.cos(sectorIndex*Math.PI/10),samples})
  const end=await call('alice','throw',6,[t20,aim(11,103),aim(18,166)]) // T20 T19 D12
  assert.equal(end.winner,0)
  assert.equal(end.games[0].stats.max,2)
  assert.equal(end.games[0].stats.high,141)
  await call('bob','throw',7,maximum,409)
})
test('Stats combine raw counts and separate 100s, 140s and maximums',()=>{
 let game=fresh('501')
 for(const visit of [[bull,bull,bull],[bull,bull,{x:200,y:0}],maximum]){
   for(const aim of visit)game=record(game,launch(aim,.96,0))
   game=collect(game)
 }
 assert.deepEqual(line(game),{darts:9,points:430,hundreds:1,big:1,max:1,attempts:0,outs:0,high:0})
 const shot=launch({x:0,y:-166},.96,0)
 game=record({...fresh('501'),remaining:40,total:461},{...shot,hit:{points:0}})
 game=record(game,shot)
 assert.equal(game.stats.attempts,2)
 assert.equal(game.stats.outs,1)
 assert.equal(combine(line(game),line(game)).high,40)
 assert.equal(changeRoom({expires:0},{action:'join'},'id','name',1),null)
})
