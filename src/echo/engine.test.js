import test from 'node:test'
import assert from 'node:assert/strict'
import {create,routes,step} from './engine.js'

routes.forEach(({title},i)=>{
  test(title+' - przejście bez modyfikowania fizyki',()=>{
    const g=create(i)
    for(let n=0;n<18000 && !g.end;n++){
      const edge=g.tiles.find(t=>t.x+t.w>=g.x)
      const trap=g.traps.find(t=>t.x>g.x-65)
      const gap=g.tiles[g.tiles.indexOf(edge)+1]?.x-(edge.x+edge.w)
      const jump=g.ground && (edge.x+edge.w-g.x<(gap>240?42:65) ||
        (trap && !trap.hanging && trap.x>g.x && trap.x-g.x<106))
      const second=g.extra && g.vy>15 && edge.x-g.x>115
      step(g,{fire:g.crystals.some(c=>!c.broken && c.x-g.x<360),press:jump||second,hold:true,down:trap?.hanging && trap.x-g.x<100})
    }
    assert.equal(g.end,'win','x='+g.x+' '+g.end)
    assert.ok(g.collected>=Math.ceil(g.notes.length*.7))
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
  assert.ok(height(0,false,false)>24 && height(0,false,false)<30)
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

for(const [level,skin] of [[1,'bat'],[1,'hedgehog'],[1,'cap'],[0,'plant'],[2,'hornet']]){
  test('Trafienie usuwa kolizję i zużywa jeden pocisk - '+skin,()=>{
    const g=create(level)
    const target=g.traps.find(t=>t.skin===skin)
    g.x=target.x-180
    g.y=target.y
    g.support=target.tile
    let hits=0
    for(let i=0;i<94;i++){
      step(g,{fire:i===0})
      if(g.events.includes('hit'))hits++
    }
    assert.ok(target.hit)
    assert.equal(hits,1)
    assert.equal(g.shots.length,0)
    assert.equal(g.end,null)
    assert.ok(g.x>target.x)
  })
}
test('Jeden strzał zatrzymuje się na pierwszym celu',()=>{
  const g=create(1)
  g.x=1130
  g.y=360
  g.support=1
  for(let i=0;i<75;i++)step(g,{fire:i===0})
  assert.deepEqual(g.traps.filter(t=>t.hit).map(t=>t.skin),['hedgehog'])
})
test('Strzał nie zastępuje wślizgu pod pnączem',()=>{
  const g=create(1)
  g.x=420
  for(let i=0;i<90;i++)step(g,{fire:i===0})
  assert.equal(g.end,'Wykonaj wślizg')
})

test('Czas przytrzymania reguluje wysokość pierwszego skoku',()=>{
  let last=0
  for(const duration of [0,6,12,24,36,50]){
    const g=create(0)
    let apex=400
    for(let i=0;i<100;i++){
      step(g,{press:i===0,hold:i<duration})
      apex=Math.min(apex,g.y)
    }
    assert.ok(400-apex>last)
    last=400-apex
  }
})

test('Strzał z bliska dosięga szerszenia przed kontaktem',()=>{
  const g=create(2)
  const foe=g.traps.find(t=>t.skin==='hornet')
  g.support=foe.tile
  g.x=foe.origin-50
  g.y=foe.y
  for(let i=0;i<5;i++)step(g,{fire:i===0})
  assert.ok(foe.hit)
  assert.equal(g.end,null)
})

test('Ostatnie 100 ms ładowania zapamiętuje tylko jeden strzał',()=>{
  const g=create(0)
  const fired=[]
  for(let i=0;i<80;i++){
    step(g,{fire:[0,26,28,44].includes(i)})
    if(g.events.includes('fire'))fired.push(i)
  }
  assert.deepEqual(fired,[0,36])
})

test('Ślady zostają w miejscu wybicia i wygasają',()=>{
  const g=create(0)
  for(let i=0;i<120;i++)step(g,{press:i===0,hold:true})
  assert.ok(!g.contacts.some(c=>c.kind==='jump'))
  const land=g.contacts.find(c=>c.kind==='land')
  assert.ok(land.x<g.x && land.y===400 && land.surface===0)
})
