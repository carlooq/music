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
  const shot=launch(aim,.96,0)
  assert.equal(shot.y,20)
  assert.deepEqual(shot.position(1),{...aim,scale:1})
  assert.equal(shot.hit.points,score(aim.x,aim.y).points)
  assert.ok(launch(aim,1.44,.07).x>shot.x)
  assert.ok(launch(aim,1.44,-.07).x<shot.x)
  assert.ok(launch(aim,1.44,0).y<shot.y)
  assert.ok(launch(aim,.72,0).y>shot.y)
  assert.deepEqual(launch(aim,.96,0).position(.65),shot.position(.65))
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

import {stroke,view} from './flight.js'
function swipe(n,path){
  return Array.from({length:n+1},(_,i)=>({t:160*i/n,...path(i/n)}))
}
test('Steady gesture is independent of sample rate, time held before motion and duplicate events',()=>{
  for(const n of [4,10,20,40]){
    const a=swipe(n,t=>({x:t*5,y:-153.6*t}))
    const v=stroke([{x:0,y:0,t:-700},...a,...a.slice(-1)])
    assert.ok(Math.abs(v.pace-.96)<1e-8)
    assert.ok(Math.abs(v.slope-5/153.6)<1e-8)
  }
})
test('Velocity and direction of release matter even with identical endpoints',()=>{
  const fast=stroke(swipe(16,t=>({x:40*t*(t-1),y:-154*t*t})))
  const slow=stroke(swipe(16,t=>({x:40*t*(1-t),y:-154*t*(2-t)})))
  assert.ok(fast.pace>slow.pace)
  assert.ok(fast.slope>0&&slow.slope<0)
  const aim={x:0,y:0}
  assert.ok(launch(aim,fast.pace,fast.slope).y<launch(aim,slow.pace,slow.slope).y)
})
test('Taps, reverse motion, stalled strokes and too short flicks do not spend a dart',()=>{
  const start={x:0,y:0,t:0}
  for(const y of [0,80,-25])assert.equal(stroke([start,{x:10,y,t:60}]),null)
  assert.equal(stroke([start,{x:0,y:-140,t:130},{x:0,y:-140,t:300}]),null)
})
test('Camera follows live tip, holds at scored location and resets without changing impact',()=>{
  for(const n of sectors.keys())for(const pace of [.3,.96,2]){
    const a=n*Math.PI/10
    const s=launch({x:166*Math.sin(a),y:-166*Math.cos(a)},pace,0)
    const duration=s.time*3300
    const mid=view(s,duration*.5)
    assert.ok(mid.zoom>2)
    const tail=mid.tip.x*mid.zoom+mid.panX+mid.pose.depth*157*mid.tip.scale*mid.zoom*Math.cos(mid.pose.angle)
    assert.ok(Math.abs(tail)<235)
    const v=view(s,duration+100)
    assert.deepEqual(v.tip,{x:s.x,y:s.y,scale:1})
    assert.ok(Math.abs(v.tip.x*v.zoom+v.panX)<.01&&Math.abs(v.tip.y*v.zoom+v.panY)<.01)
    assert.equal(view(s,duration+601).zoom,1)
    assert.equal(view(s,duration+601).done,true)
    assert.equal(view(s,s.time*500,true).zoom,1)
  }
})

import {reaction} from './game.js'
import {fineAim} from './flight.js'

test('Fine aim keeps the first tap, scales corrections and respects the board limit',()=>{
  const a={x:0,y:-103}
  assert.deepEqual(fineAim(a,a),a)
  assert.deepEqual(fineAim(a,{x:10,y:-103}),{x:3.8,y:-103})
  const p=fineAim(a,{x:1000,y:-900})
  assert.ok(Math.hypot(p.x,p.y)<=198.00001)
})
test('Small pace deviations stay within a treble, larger errors still miss',()=>{
  for(const ratio of [.9,1.1]){
    const d=launch({x:0,y:-103},.96*ratio,.06)
    assert.equal(d.hit.label,'T20')
    assert.ok(d.x>0&&d.x<4)
  }
  assert.notEqual(launch({x:0,y:-103},.55,0).hit.label,'T20')
})
test('Feedback distinguishes winning doubles, 180 and void scores',()=>{
  let g=fresh('training')
  const d={hit:score(0,-166)}
  assert.equal(reaction(record(g,d)),'double')
  assert.equal(reaction(record(g,{hit:score(0,0)})),'bull')
  assert.equal(reaction(record(g,{hit:score(103,0)})),'triple')
  g=record(g,t20)
  assert.equal(reaction(g),'t20')
  assert.equal(reaction(record(record(g,t20),t20)),'maximum')
  const end={...fresh('301'),remaining:40,total:261}
  assert.equal(reaction(record(end,t20)),'bust')
  assert.equal(reaction(record(end,d)),'checkout')
})
test('Lift-off jitter is suppressed while sustained angles still move the dart',()=>{
  for(const n of [5,10,20,40]){
    const path=swipe(n,t=>({x:t===1?16:0,y:-153.6*t}))
    const a=stroke(path)
    assert.ok(Math.abs(launch({x:0,y:0},a.pace,a.slope).errorX)<2.2)
    const b=stroke(swipe(n,t=>({x:16*t,y:-153.6*t})))
    assert.ok(launch({x:0,y:0},b.pace,b.slope).errorX>5)
  }
})
test('Lift rebound is ignored, but drawing back cancels the throw',()=>{
  const a=swipe(10,t=>({x:0,y:-153.6*t}))
  assert.deepEqual(stroke([...a,{x:4,y:-148,t:177}]),stroke(a))
  assert.equal(stroke([...a,{x:4,y:-95,t:200}]),null)
})
test('A backswing and pause before a continuous throw do not change its direction',()=>{
  const path=swipe(16,t=>({x:-10*t,y:-153.6*t}))
  const v=stroke([{t:-500,x:8,y:-32},{t:-400,x:0,y:0},...path])
  assert.deepEqual(v,stroke(path))
})
test('Acceleration along a straight diagonal preserves the release angle',()=>{
  const v=stroke(swipe(16,t=>({x:15*t*t,y:-150*t*t})))
  assert.ok(Math.abs(v.slope-.1)<1e-8)
})
