import test from 'node:test'
import assert from 'node:assert/strict'
import {create,step} from './engine.js'
import {footPath,snapshot,interpolate} from './motion.js'

test('Stopa pozostaje w miejscu względem platformy podczas podparcia',()=>{
  for(let i=0;i<=20;i++){
    const [x,y]=footPath(i/100)
    assert.ok(Math.abs(x+112*i/100-11.2)<1e-8)
    assert.equal(y,-4)
  }
  assert.deepEqual(footPath(0),footPath(1))
})

test('Wysokość skoku rośnie z czasem nacisku, a pełny skok zachowuje zasięg',()=>{
  let last=0
  for(let duration=0;duration<=21;duration++){
    const g=create(0)
    let top=0
    for(let i=0;i<110;i++){
      step(g,{press:i===0,hold:i<duration})
      top=Math.max(top,400-g.y)
    }
    assert.ok(top>last)
    assert.ok(top>=79 && top<146)
    last=top
  }
  assert.ok(last>145)
})

test('Strzelanie nie zamraża cyklu biegu, a interpolacja nie zmienia fizyki',()=>{
  const g=create(3)
  for(let i=0;i<32;i++){
    const a=snapshot(g)
    step(g,{fire:i===0})
    const after=snapshot(g)
    const mid=interpolate(a,g,.5)
    assert.ok(mid.motion.stride>a.motion.stride && mid.motion.stride<g.motion.stride)
    assert.equal(mid.x,(a.x+g.x)/2)
    assert.deepEqual(snapshot(g),after)
  }
})
test('Wślizg obniża pozycję od razu, a skok natychmiast go przerywa',()=>{
  const g=create(1)
  step(g,{duck:true})
  assert.ok(g.slide && g.motion.slide>0 && g.motion.slide<1)
  for(let i=0;i<10;i++)step(g,{})
  assert.equal(g.motion.slide,1)
  step(g,{press:true,hold:true})
  assert.ok(!g.slide && !g.ground && g.vy<0)
  assert.ok(g.motion.slide>0 && g.motion.slide<1)
})
test('Puszczenie wślizgu pod pnączem nie podnosi Echo przed wyjazdem',()=>{
  const g=create(1)
  g.x=g.traps[0].x-60
  for(let i=0;i<55;i++)step(g,{down:i<19})
  assert.ok(!g.slide && !g.end)
})
test('Można skoczyć zaraz po zejściu z krawędzi i tuż przed lądowaniem',()=>{
  const g=create(0)
  g.x=950
  for(let i=0;i<6;i++)step(g,{})
  assert.equal(g.ground,false)
  step(g,{press:true,hold:true})
  assert.ok(g.vy<0)
  while(g.vy<0 || g.y<357)step(g,{hold:true})
  step(g,{press:true,hold:true})
  for(let i=0;i<9;i++)step(g,{hold:true})
  assert.ok(g.vy<0)
})
