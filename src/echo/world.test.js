import test from 'node:test'
import assert from 'node:assert/strict'
import {renderScale} from './world.js'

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
