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
      step(g,{fire:g.crystals.some(c=>!c.broken && c.x-g.x<360),press:jump||second,hold:true,down:trap?.hanging && trap.x-g.x<100})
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

test('Wślizg z jednego dotknięcia chroni pod całą przeszkodą',()=>{
  const g=create(1)
  for(let i=0;i<250 && !g.end;i++)step(g,{duck:i===150})
  assert.ok(g.x>g.traps[0].x+54)
  assert.equal(g.end,null)
  assert.equal(g.slide,false)
})
test('Wślizg działa w pierwszej klatce lądowania',()=>{
  const g=create(1)
  Object.assign(g,{x:540,y:399,vy:130,ground:false})
  step(g,{down:true})
  assert.ok(g.ground && g.slide && !g.end)
})
test('Pocisk rozbija kryształ i znika',()=>{
  const g=create(3)
  for(let i=0;i<280;i++)step(g,{fire:i===95})
  assert.ok(g.crystals[0].broken && !g.crystals[1].broken)
  assert.equal(g.shots.length,0)
  assert.equal(g.end,null)
})

test('Nietoperz pozwala przejść dołem i górą, ale łapie biegnącego Echo',()=>{
  for(const action of ['jump','slide','run']){
    const g=create(1)
    const bat=g.traps.find(t=>t.kind==='bat')
    g.x=bat.origin-108
    g.y=bat.y
    for(let i=0;i<80;i++)step(g,{press:i===0 && action==='jump',hold:true,down:action==='slide'})
    assert.equal(g.end,action==='run'?'Omiń nietoperza':null)
  }
})
