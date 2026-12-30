import {pierLine,curves,falloff} from './artDirection.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {cameraFrame,renderScale} from './world.js'

test('Echo - stabilny obraz na ekranie telefonu i po obrocie',()=>{
  const canvas={clientWidth:844,clientHeight:390}
  const scale=renderScale(canvas,2)
  assert.ok(scale>1.5 && scale<=2)
  for(let i=0;i<600;i++)assert.equal(renderScale(canvas,2),scale)
  assert.equal(renderScale({clientWidth:390,clientHeight:844},2),scale)
  assert.equal(renderScale(canvas,1),1)
  assert.equal(renderScale({...canvas,dataset:{quality:'smooth'}},3),1)
  assert.equal(renderScale({clientWidth:1920,clientHeight:1080},2),1)
})

test('Echo - stała linia wody w biegu i miejsce nad głową w podwójnym skoku',()=>{
  for(let level=0;level<4;level++){
    for(const time of [0,1.5,4]){
      const run=cameraFrame(level,400,time)
      assert.ok(Math.abs((453-run.top)/run.height-.71)<1e-6)
      assert.equal(cameraFrame(level,275,time).top,run.top)
      for(const y of [180,90,20,0]){
        const jump=cameraFrame(level,y,time)
        assert.ok(y-jump.top>=129)
        assert.ok(415-jump.top<jump.height)
      }
    }
  }
})

test('Echo - tekstury platform trzymają się podłoża na wszystkich trasach',async()=>{
  const {create,step}=await import('./engine.js')
  const {surfaceBounds}=await import('./world.js')
  const tiles=Array.from({length:5},(_,i)=>({pier:i===1||i===2,w:i===4?544:441,h:120,top:i===4?318:24}))
  for(let i=0;i<4;i++){
    const g=create(i)
    for(let j=0;j<90;j++)step(g,{})
    for(const platform of g.tiles)for(const offset of [-platform.lift,0,platform.lift]){
      const t={...platform,y:platform.base+offset}
      const shape=surfaceBounds(tiles,t)
      const tile=tiles[t.x===0&&t.surface===0?4:t.surface]
      const contact=shape.y+shape.h*(tile.pier?tile.top/tile.h:(tile.top+12)/(tile.h+52))
      if(tile.pier)assert.ok(Math.abs(shape.y+shape.h-pierLine)<.001)
      assert.ok(Math.abs(contact-t.y)<.001)
      assert.ok(shape.x<t.x && shape.x+shape.w>t.x+t.w)
    }
  }
})

test('Poświata gaśnie bez domieszki czerni na krawędzi',()=>{
  for(const color of ['#ffda69a6','#34caff9a','#ff7200db','#d0ffff']){
    const hue=color.slice(0,7)
    let alpha=parseInt(color.slice(7)||'ff',16)
    for(const stop of falloff(color)){
      assert.equal(stop.slice(0,7),hue)
      const next=parseInt(stop.slice(7),16)
      assert.ok(next<alpha)
      alpha=next
    }
    assert.equal(alpha,0)
  }
})

test('Korekcja barw zachowuje kolejność tonów na każdej trasie',()=>{
  for(let level=0;level<4;level++){
    for(const channel of curves(level)){
      assert.equal(channel.length,256)
      for(let i=1;i<256;i++)assert.ok(channel[i]>=channel[i-1])
    }
  }
})
