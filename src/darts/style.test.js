import test from 'node:test'
import assert from 'node:assert/strict'
import {parts,shop,inventory,equipped,standard} from './style.js'
import {players} from './season.js'
import {countries,flag} from './countries.js'
import {applyTour,initial} from '../../server/darts/tour.js'

test('One free starter per category and no unowned or invalid parts after reload',()=>{
  const data=initial()
  assert.equal(inventory(data).length,6)
  assert.equal(shop.length,45)
  assert.equal(new Set(parts.map(p=>p.id)).size,parts.length)
  assert.deepEqual(equipped(data),standard)
  assert.deepEqual(equipped({...data,look:{color:0,pattern:0,metal:0,shaft:1,grip:-1,shape:2}}),standard)
  assert.ok(shop.every(p=>Number.isInteger(p.price)&&p.price>0))
})

test('All accessories require a server-priced purchase and persist on the account',()=>{
  const act=(data,body)=>applyTour(data,{version:data.version,...body},Date.now())?.data
  let data={...initial(),wallet:200000,total:200000}
  for(const p of shop){
    const outfit={...equipped(data),[p.field]:p.index}
    const equip={action:'equip',look:outfit,country:'PL'}
    const buy={action:'buy',item:p.id,price:0}
    assert.equal(act(data,equip),undefined)
    assert.equal(act({...data,wallet:p.price-1},buy),undefined)
    const balance=data.wallet
    data=act(data,buy)
    assert.equal(data.wallet,balance-p.price)
    assert.equal(data.total,200000)
    assert.equal(act(data,buy),undefined)
    data=JSON.parse(JSON.stringify(act(data,equip)))
    assert.deepEqual(equipped(data),outfit)
  }
  assert.equal(act(data,{action:'buy',item:'color-12'}),undefined)
  assert.equal(act(data,{action:'equip',look:standard,country:'invalid'}),undefined)
  const legacy={...initial(),owned:[3,4,5,8,9,10]}
  assert.equal(inventory(legacy).length,12)
  assert.equal(act(legacy,{action:'equip',country:'NL',look:{...standard,pattern:4}}).look.pattern,4)
})

test('Every real and synthetic opponent represents a country',()=>{
  for(const p of players.slice(1)){
    assert.ok(countries[p.country],p.name)
    assert.ok(flag(p.country),p.name)
  }
  assert.deepEqual(players.slice(1,6).map(p=>p.country),['ENG','NL','WLS','ENG','WLS'])
})
