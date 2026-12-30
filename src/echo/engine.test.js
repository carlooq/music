import test from 'node:test'
import assert from 'node:assert/strict'
import {create,routes,step} from './engine.js'

routes.forEach(({title},i)=>{
  test(title+' - przejście bez modyfikowania fizyki',()=>{
    const g=create(i)
    for(let n=0;n<6000 && !g.end;n++){
      const edge=g.tiles.find(t=>t.x+t.w>=g.x)
      const trap=g.traps.find(t=>t.x>g.x-65)
      const gap=g.tiles[g.tiles.indexOf(edge)+1]?.x-(edge.x+edge.w)
      const jump=g.ground && (edge.x+edge.w-g.x<(gap>240?42:65) ||
        (trap && !trap.hanging && trap.x>g.x && trap.x-g.x<106))
      const second=g.extra && g.vy>15 && edge.x-g.x>115
      step(g,{press:jump||second,hold:true,down:trap?.hanging && trap.x-g.x<100})
    }
    assert.equal(g.end,'win','x='+g.x+' '+g.end)
    assert.ok(g.collected>0)
  })
  test(title+' - brak sterowania kończy próbę',()=>{
    const g=create(i)
    for(let n=0;n<1200;n++)step(g,{})
    assert.ok(g.end && g.end!=='win')
  })
})

test('Krótki skok, pełny skok i dodatkowe wybicie',()=>{
  function height(level,hold,second){
    const g=create(level)
    let top=g.y
    for(let i=0;i<120;i++){
      step(g,{hold,press:i===0 || (second && i===49)})
      top=Math.min(top,g.y)
    }
    return 400-top
  }
  assert.ok(height(0,false,false)>70)
  assert.ok(height(0,true,false)>height(0,false,false))
  assert.equal(height(1,true,true),height(1,true,false))
  assert.ok(height(2,true,true)>250)
})
