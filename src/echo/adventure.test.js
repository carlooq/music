import test from 'node:test'
import assert from 'node:assert/strict'
import {create,step,HZ} from './engine.js'
import {victory,recordKey} from './adventure.js'

function runTo(g,stop){
  while(g.ticks<18000&&!g.end&&!stop(g)){
    const tile=g.tiles.find(t=>t.x+t.w>=g.x)
    const threat=g.traps.some(t=>t.x>g.x&&t.x-g.x<106)
    step(g,{press:g.ground&&(tile.x+tile.w-g.x<65||threat),hold:true})
  }
}
test('Pierwszy szept można ukończyć od początku i od dębu z tym samym wynikiem',()=>{
  const g=create(0)
  runTo(g,state=>state.checkpoint)
  assert.ok(g.checkpoint?.length)
  const continued=create(0,JSON.parse(JSON.stringify(g.checkpoint)))
  assert.equal(continued.collected,g.collected)
  assert.equal(continued.x,g.marker)
  runTo(g,()=>false)
  runTo(continued,()=>false)
  assert.equal(g.end,'win')
  assert.equal(continued.end,'win')
  assert.equal(continued.collected,g.collected)
  assert.ok(g.ticks/HZ>100 && g.ticks/HZ<120)
  const data= victory({top:[],ticks:0,tries:1},g)
  assert.deepEqual(data.unlocked,[true,true,true])
  assert.equal(data.checkpoint,undefined)
})
test('Kolekcja zachowuje nagrody po słabszym wyniku, dawna trasa ma osobne rekordy',()=>{
  assert.notEqual(recordKey(0),0)
  const g=create(0)
  const first=victory({top:[],ticks:100,tries:2},{...g,collected:50,ticks:25})
  assert.deepEqual(first.unlocked,[true,true,false])
  assert.equal(first.last.ticks,125)
  const second=victory({...first,tries:1},{...g,collected:1})
  assert.deepEqual(second.unlocked,[true,true,true])
  assert.equal(second.top[0].points,500)
})
