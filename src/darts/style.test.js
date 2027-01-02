import test from 'node:test'
import assert from 'node:assert/strict'
import {colors,metals,patterns,standard,saveStyle,restoreStyle} from './style.js'

test('Dart combinations survive a reload, invalid preferences fall back safely',t=>{
  let stored
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  t.after(()=>{
    if(previous)Object.defineProperty(globalThis,'localStorage',previous)
    else delete globalThis.localStorage
  })
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    setItem(key,value){stored={key,value}},
    getItem(key){return stored?.key===key?stored.value:null}
  }})
  assert.deepEqual(restoreStyle(),standard)
  for(const color of colors.keys())for(const metal of metals.keys())for(const pattern of patterns.keys()){
    const style={color,metal,pattern}
    assert.ok(saveStyle(style))
    assert.deepEqual(restoreStyle(),style)
  }
  const custom={color:11,metal:4,pattern:10,grip:2,shape:2,shaft:9}
  assert.ok(saveStyle(custom))
  assert.deepEqual(restoreStyle(),custom)
  assert.ok(saveStyle({...standard,grip:4,shape:-1,shaft:99}))
  assert.deepEqual(restoreStyle(),standard)
  for(const value of ['{','null','{"metal":2,"pattern":0,"color":-1}','{"color":1,"metal":1,"pattern":100}']){
    stored.value=value
    assert.deepEqual(restoreStyle(),standard)
  }
  Object.defineProperty(globalThis,'localStorage',{get(){throw Error('disabled')}})
  assert.equal(saveStyle(standard),false)
  assert.deepEqual(restoreStyle(),standard)
})
