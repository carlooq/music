import test from 'node:test'
import assert from 'node:assert/strict'
import {score,sectors,record,collect,launch,fresh} from './game.js'

test('All 20 wedges and both narrow rings agree with their radii',()=>{
  sectors.forEach((value,i)=>{
    const angle=i*Math.PI/10
    for(const [r,m] of [[16,1],[98.99,1],[99,3],[107,3],[107.01,1],[161.99,1],[162,2],[169.99,2],[171,0]]){
      const offset=1e-8*(r===107?-1:1)
      assert.equal(score((r+offset)*Math.sin(angle),-(r+offset)*Math.cos(angle)).points,value*m)
    }
  })
  assert.equal(score(0,0).points,50)
  assert.equal(score(6.36,0).points,25)
  assert.equal(score(0,15.9).points,25)
  assert.equal(score(0,170).points,6)
  assert.equal(score(170.01,0).points,0)
})
test('Same throw repeats and hits the sight at reference speed. Stronger throws land higher',()=>{
  const aim={x:-40,y:20}
  const shot=launch(aim,0,144,150)
  assert.equal(shot.y,20)
  assert.deepEqual(shot.position(1),{...aim,scale:1})
  assert.equal(shot.hit.points,score(aim.x,aim.y).points)
  assert.ok(launch(aim,10,144,100).x>shot.x)
  assert.ok(launch(aim,-10,144,100).x<shot.x)
  assert.ok(launch(aim,0,144,100).y<shot.y)
  assert.ok(launch(aim,0,144,200).y>shot.y)
  assert.deepEqual(launch(aim,0,144,150).position(.65),shot.position(.65))
})
const dart=points=>({hit:{points}})
const t20={hit:score(0,-103)}
test('15 darts cap, no duplicate fourth throw or score after finish',()=>{
  let g=fresh('high')
  for(let i=0;i<5;i++){
    for(let j=0;j<3;j++)g=record(g,t20)
    assert.equal(record(g,t20),g)
    g=collect(g)
  }
  assert.ok(g.over)
  assert.equal(g.count,15)
  assert.equal(g.total,900)
  assert.equal(g.best,180)
})
test('Bust on 1, overshoot or single checkout restores the entire visit',()=>{
  for(const n of [10,11,12]){
    let g={...fresh('301'),remaining:31,total:270}
    g=record(record(g,dart(20)),dart(n))
    assert.ok(g.bust)
    assert.equal(g.total,270)
    assert.equal(g.remaining,31)
    assert.equal(record(g,t20),g)
    assert.equal(collect(g).turn.length,0)
    assert.equal(g.count,2)
  }
})
test('501 in nine darts, D12 checkout, and bull checkout',()=>{
  let g=fresh('501')
  for(let i=0;i<7;i++)g=collect(record(g,t20))
  g=record(record(g,dart(57)),{hit:{points:24,double:true}})
  assert.equal(g.count,9)
  assert.equal(g.remaining,0)
  assert.ok(g.over)
  const bull=record({...fresh('301'),total:251,remaining:50},{hit:score(0,0)})
  assert.ok(bull.over)
})
