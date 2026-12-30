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
