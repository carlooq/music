import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,score,record,collect} from './game.js'
import {scoreboard} from './scoreboard.js'

const t20={hit:score(0,-103)}
const miss={hit:score(0,200)}
const d20={hit:score(0,-166)}

test('Show remaining points and announce the sum only when a visit ends',()=>{
  for(const mode of ['301','501']){
    let g=fresh(mode)
    for(let i=1;i<=3;i++){
      g=record(g,t20)
      const s=scoreboard(g)
      assert.equal(s.value,Number(mode)-60*i)
      assert.equal(s.visit,60*i)
      assert.equal(s.ended,i===3)
    }
    assert.equal(scoreboard(g).kind,'maximum')
    assert.equal(scoreboard(collect(g)).ended,false)
    assert.equal(scoreboard(collect(g)).visit,0)
  }
})
test('Early checkout and bust use awarded points, including a rolled-back dart',()=>{
  const g={...fresh('301'),remaining:100,total:201}
  const a=record(g,t20)
  const win=scoreboard(record(a,d20))
  assert.equal(win.kind,'checkout')
  assert.equal(win.value,0)
  assert.equal(win.visit,100)
  assert.ok(win.ended)
  const bust=scoreboard(record(a,t20))
  assert.equal(bust.kind,'bust')
  assert.equal(bust.value,100)
  assert.equal(bust.visit,0)
  assert.ok(bust.ended)
})
test('15 darts counts down independently of visit and cumulative scores',()=>{
  let g=fresh('high')
  for(let i=0;i<15;i++){
    assert.equal(scoreboard(g).value,15-i)
    g=record(collect(g),i%3===0?miss:d20)
  }
  assert.equal(g.total,400)
  assert.equal(scoreboard(g).value,0)
  assert.equal(scoreboard(g).visit,80)
  assert.ok(scoreboard(g).ended)
})
test('Training keeps total after a scoreless visit and still displays zero',()=>{
  let g=collect([d20,miss,d20].reduce(record,fresh('training')))
  g=[miss,miss,miss].reduce(record,g)
  const s=scoreboard(g)
  assert.equal(s.value,80)
  assert.equal(s.visit,0)
  assert.equal(s.kind,'visit')
  assert.ok(s.ended)
})
