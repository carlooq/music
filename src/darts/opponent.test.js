import test from 'node:test'
import assert from 'node:assert/strict'
import {roster} from './roster.js'
import {score,record,collect,fresh} from './game.js'
import {matchBot,profile,targetFor,passTurn,computerShot,spread,startOpponent} from './opponent.js'

test('All profiles are distinct, stable and bounded. Form and pressure affect aim',()=>{
  const keys=new Set()
  for(const p of roster){
    const a=profile(p)
    assert.deepEqual(profile(p),a)
    const ratings=[a.accuracy,a.doubles,a.nerve]
    assert.ok(ratings.every(n=>n>=1&&n<=99))
    keys.add(ratings.join(','))
  }
  assert.equal(keys.size,144)
  const low=startOpponent(roster[1],'301',()=>0)
  const high=startOpponent(roster[1],'301',()=>.99)
  const d=targetFor(32,1)
  assert.ok(spread(low,d,301)>spread(high,d,301))
  assert.ok(spread(low,d,40)>spread(low,d,301))
  assert.ok(spread({...low,doubles:99},d,301)<spread({...low,doubles:1},d,301))
})
test('Every reachable checkout can be finished in the available darts with perfect aim',()=>{
  const reachable=new Set([50,...Array.from({length:20},(_,i)=>2*i+2)])
  for(let darts=1;darts<=3;darts++){
    for(let n=2;n<=501;n++){
      const target=targetFor(n,darts)
      const hit=score(target.x,target.y)
      assert.equal(hit.points,target.points)
      assert.ok(n-hit.points>=2||(n===hit.points&&hit.double))
      if(!reachable.has(n))continue
      let g={...fresh('501'),remaining:n,total:501-n}
      for(let j=darts;j>0&&!g.over;j--){
        const t=targetFor(g.remaining,j)
        g=record(g,{hit:score(t.x,t.y)})
      }
      assert.ok(g.over,'checkout '+n+' with '+darts)
    }
    for(const n of [...reachable]){
      for(let i=1;i<=20;i++)for(const m of [1,2,3])reachable.add(n+i*m)
      reachable.add(n+25);reachable.add(n+50)
    }
  }
})
test('Turns pass after three darts or a bust, but never after a win',()=>{
  const b=startOpponent(roster[0],'301')
  let h=fresh('301')
  assert.equal(computerShot(b,301),null)
  assert.equal(passTurn(h,b).bot.active,false)
  const dart={hit:score(0,-103)}
  h=[dart,dart,dart].reduce(record,h)
  const next=passTurn(h,b)
  assert.equal(next.human.remaining,121)
  assert.equal(next.human.turn.length,0)
  assert.ok(next.bot.active)
  const finish={...b.game,total:261,remaining:40}
  const bust=record(finish,dart)
  const again=passTurn(next.human,{...next.bot,game:bust})
  assert.equal(again.bot.active,false)
  assert.equal(again.bot.game.remaining,40)
  const win=record(finish,{hit:score(0,-166)})
  const end=passTurn(next.human,{...next.bot,game:win})
  assert.ok(end.bot.active&&end.bot.game.over)
  assert.equal(computerShot(end.bot,121),null)
})
test('All opponents can play both legs with scored physical throws',()=>{
  let seed=5
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  for(const p of roster)for(const mode of ['301','501']){
    const b={...startOpponent(p,mode,rng),active:true}
    while(!b.game.over&&b.game.count<300){
      const shot=computerShot(b,40,rng)
      const point=shot.position(1)
      assert.deepEqual(shot.hit,score(point.x,point.y))
      b.game=collect(record(b.game,shot))
    }
    assert.ok(b.game.over,p.name)
    assert.equal(b.game.remaining,0)
    assert.ok(b.game.turn.at(-1).hit.double)
  }
})

test('501 duels track scoring and double benchmarks without forcing individual results',()=>{
  let seed=812
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(const id of ['luke-littler','tom-bissell','thibault-tricole','arno-merk']){
    const p=roster.find(a=>a.id===id)
    const {avg,pct}=profile(p)
    let points=0,darts=0,attempts=0,outs=0
    for(let i=0;i<500;i++){
      const pair=[0,1].map(()=>({...startOpponent(p,'501',rng),active:true}))
      for(let j=0;j<80;j++){
        const b=pair[j%2]
        do{
          b.game=record(b.game,computerShot(b,pair[1-j%2].game.remaining,rng))
        }while(!b.game.over&&!b.game.bust&&b.game.turn.length<3)
        if(b.game.over)break
        b.game=collect(b.game)
      }
      for(const {game:g} of pair){
        points+=g.total
        darts+=g.count
        attempts+=g.stats.attempts||0
        outs+=g.stats.outs||0
      }
    }
    assert.equal(outs,500)
    assert.ok(Math.abs(3*points/darts-avg)<2,id)
    assert.ok(Math.abs(100*outs/attempts-pct)<4,id)
  }
})

test('Difficulty scales target average with a smaller reduction through rank 15',()=>{
 for(const [level,regular,elite] of [['real',1,1],['hard',.95,.97],['medium',.85,.9],['easy',.75,.82]]){
   for(const p of [roster[14],roster[15],roster[75]]){
     const b=startOpponent(p,'501',Math.random,level)
     assert.ok(Math.abs(b.avg-profile(p).avg*(p.rank<=15?elite:regular))<1e-8)
     const match={computer:fresh('501'),human:fresh('501'),form:0,level,elite:p.rank>15}
     assert.ok(Math.abs(matchBot(p,match).avg-profile(p).avg*(p.rank<=15?regular:elite))<1e-8)
   }
 }
})
