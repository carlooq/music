import test from 'node:test'
import assert from 'node:assert/strict'
import {roster,findPlayers} from './roster.js'

test('128 ranked players plus 16 extra Polish players with unique ids',()=>{
  assert.equal(roster.length,144)
  assert.equal(new Set(roster.map(p=>p.id)).size,144)
  assert.equal(roster.filter(p=>p.rank!==null).length,128)
  assert.equal(roster.filter(p=>p.rank===null&&p.polish).length,16)
  assert.equal(findPlayers('',true).length,18)
  assert.equal(findPlayers('Ratajski',true)[0].rank,21)
  assert.equal(findPlayers('BIALECKI',true)[0].rank,41)
})
test('Search is accent insensitive and respects the country filter',()=>{
  assert.equal(findPlayers('szaganski radek',true)[0].name,'Radek Szagański')
  assert.equal(findPlayers('Littler',false)[0].rank,1)
  assert.equal(findPlayers('Littler',true).length,0)
  assert.equal(findPlayers('Lukasz',true)[0].name,'Łukasz Wacławski')
})
