import test from 'node:test'
import assert from 'node:assert/strict'
import {create,step} from './engine.js'
import {bridgePose,colourReturn} from './effects.js'

test('Kolory wracają płynnie po zebraniu nutki na każdej trasie',()=>{
  for(let i=0;i<4;i++){
    const g=create(i)
    let previous=colourReturn(g)
    for(const n of g.notes){
      g.ticks+=100;n.taken=g.ticks;g.collected++
      for(let j=0;j<=55;j++){
        const current=colourReturn(g)
        assert.ok(current>=previous && current-previous<.005)
        previous=current
        g.ticks++
      }
    }
    assert.ok(Math.abs(previous-1.07)<1e-10)
  }
})
test('Ugięcie drewnianego mostu zmienia wyłącznie obraz, bez przesunięcia kolizji',()=>{
  const g=create(1)
  const bridge=g.tiles[0]
  assert.equal(bridge.surface,2)
  let bent=false
  for(let i=0;i<140;i++){
    step(g,{})
    const before=bridge.y
    const visual=bridgePose(bridge,g)
    if(visual.y>before)bent=true
    assert.equal(bridge.y,before)
    assert.equal(g.y,before)
    assert.ok(Math.abs(visual.y-before)<4)
  }
  assert.ok(bent)
  step(g,{press:true,hold:true})
  assert.equal(bridgePose(bridge,g),bridge)
})
