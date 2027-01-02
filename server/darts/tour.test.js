import {career} from '../../src/darts/career.js'
import {roster} from '../../src/darts/roster.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {applyTour,calendar,initial} from './tour.js'
import {targetFor,computerShot,profile} from '../../src/darts/opponent.js'
import {score,record,collect,fresh} from '../../src/darts/game.js'
import {issue,signer} from '../stars/keys.js'
import {createHandler} from '../../api/stars.js'

const now=Date.parse('2027-01-02T13:00:00Z')
const enter={action:'enter',event:'open',version:0}
const visit=data=>{
  const darts=[]
  let left=data.run.match.human.remaining
  for(let i=3;i>0&&left>0;i--){
    const {x,y}=targetFor(left,i)
    darts.push({x,y,samples:[{x:0,y:0,t:0},{x:0,y:-96,t:100}]})
    left-=score(x,y).points
  }
  return {action:'visit',version:data.version,darts}
}
test('Full tournament, replay CPU rolls, ranks, payout and spending',()=>{
  let data=applyTour(initial(),enter,now).data
  assert.ok(data.run.rounds[0].bracket.slice(1).every(p=>p.rookie))
  assert.equal(applyTour(data,{...enter,version:1},now),null)
  for(let i=0;i<30&&data.run.match;i++){
    const before=data.run.match
    const input=visit(data)
    const {data:next,rolls}=applyTour(data,input,now)
    assert.equal(applyTour(next,input,now),null)
    if(rolls.length){
      const b={...profile(data.run.rounds.at(-1).bracket[1]),active:true,form:before.form,game:before.computer}
      for(const row of rolls)b.game=record(b.game,computerShot(b,next.run.match.human.remaining,()=>row.shift()))
      assert.deepEqual(collect(b.game),next.run.match.computer)
    }
    data=JSON.parse(JSON.stringify(next))
  }
  assert.equal(data.run.stage,5)
  assert.deepEqual(data.run.rounds.map(r=>r.bracket.length),[4,2,8,4,2])
  assert.equal(data.wallet,2500)
  assert.equal(data.seasons['2027 Q1'],2500)
  assert.equal(applyTour(data,{...enter,version:data.version},now),null)
  const purchase={action:'buy',pattern:3,version:data.version,price:0}
  const bought=applyTour(data,purchase,now).data
  assert.equal(bought.wallet,2250)
  assert.equal(bought.total,2500)
  assert.equal(applyTour(bought,{...purchase,version:bought.version},now),null)
  assert.ok(applyTour(bought,{...enter,version:bought.version},now+7*86400000))
})
test('Warsaw week, withdrawal and invalid visits',()=>{
  assert.equal(calendar(Date.parse('2027-01-03T23:00Z')).week,'2027-01-04')
  assert.equal(calendar(now).week,'2026-12-28')
  const data=applyTour(initial(),enter,now).data
  assert.equal(applyTour(data,{action:'visit',version:1,darts:[],won:true},now),null)
  assert.equal(applyTour(data,{action:'buy',pattern:5,version:1},now),null)
  const result=applyTour(data,{action:'withdraw',version:1},now).data
  assert.equal(result.wallet,0)
  assert.equal(applyTour(result,{...enter,version:2},now),null)
})
test('Authenticated store signs results and rejects a stale visit',async t=>{
  const handler=createHandler(signer(issue()))
  const row={name:'userStats/test',fields:{username:{stringValue:'Test'}},updateTime:'stamp'}
  t.mock.method(globalThis,'fetch',async(url,init)=>{
    if(url.includes('accounts:lookup'))return Response.json({users:[{email:'test@example.org',localId:'test'}]})
    if(url.endsWith(':runQuery'))return Response.json([{document:row}])
    if(init.method==='PATCH'){
      assert.ok(url.includes('currentDocument.updateTime=stamp'))
      Object.assign(row.fields,JSON.parse(init.body).fields)
    }
    return Response.json(row)
  })
  async function call(input,status=200){
    let out
    await handler({method:'POST',headers:{authorization:'Bearer test'},body:{game:'darts',...input}},
      {setHeader(){},status(s){assert.equal(s,status);return this},json(x){out=x}})
    return out
  }
  let {data}=await call(enter)
  const first=visit(data)
  data=(await call(first)).data
  await call(first,409)
  while(data.run.match)data=(await call(visit(data))).data
  assert.equal((await call({action:'top'})).rows[0].total,2500)
  row.fields.dartsTourV1.stringValue=row.fields.dartsTourV1.stringValue.replace('"wallet":2500','"wallet":9000')
  await call({action:'load'},503)
})
test('Quarterfinal loss completes the bracket and pays once',()=>{
  let data=applyTour(initial(),enter,now).data
  while(data.run.stage<2)data=applyTour(data,visit(data),now).data
  data.run.match.computer={...fresh('501'),remaining:40,total:461}
  const dart={x:0,y:-185,samples:[{x:0,y:0,t:0},{x:0,y:-96,t:100}]}
  const input={action:'visit',version:data.version,darts:[dart,dart,dart]}
  const rng=()=>.99999
  const next=applyTour(data,input,now,rng).data
  assert.equal(next.wallet,250)
  assert.equal(next.history[0].stage,2)
  assert.equal(next.run.rounds.length,5)
  assert.ok(next.run.rounds.at(-1).winners[0].name)
  assert.equal(applyTour(next,input,now),null)
})

test('Solo ranks, ties, qualification, title and separate rival prizes',()=>{
  let data=initial()
  const world={...enter,event:'world'}
  assert.equal(applyTour(data,world,now),null)
  data=applyTour(data,{...enter,event:'local'},now).data
  while(data.run.match)data=applyTour(data,visit(data),now).data
  assert.equal(data.total,500)
  assert.equal(Object.keys(data.rivals).length,7)
  assert.equal(Object.values(data.rivals).reduce((a,b)=>a+b),650)
  assert.equal(career(data).titles,1)
  assert.ok(applyTour(data,{...world,version:data.version},now))
  for(const id of Object.keys(data.rivals))data.rivals[id]=500
  assert.equal(career(data).me.rank,1)
  data.rivals[data.run.rounds[2].bracket[1].id]=501
  assert.equal(career(data).me.rank,2)
})

test('World Finals requires both a final and rank 16 or better',()=>{
  const data={...initial(),total:250}
  const world={...enter,event:'world'}
  assert.equal(applyTour(data,world,now),null)
  data.history.push({stage:4,withdrawn:true})
  assert.equal(applyTour(data,world,now),null)
  data.history.push({stage:4})
  data.rivals=Object.fromEntries(roster.slice(0,16).map(p=>[p.id,500]))
  assert.equal(career(data).me.rank,17)
  assert.equal(applyTour(data,world,now),null)
  delete data.rivals[roster[0].id]
  assert.equal(career(data).me.rank,16)
  assert.ok(applyTour(data,world,now))
})
