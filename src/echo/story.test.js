import test from 'node:test'
import assert from 'node:assert/strict'
import {siblings,chaseStep,tip} from './story.js'
import {create} from './engine.js'

test('Nutka demonstruje oba skoki i czeka na gracza',()=>{
  const pair=siblings()
  for(let i=0;i<2000;i++){
    const state=chaseStep(pair,{})
    if(state==='wait'){
      const x=pair.echo.x
      assert.equal(chaseStep(pair,{}),'wait')
      assert.equal(pair.echo.x,x)
      assert.ok(pair.nutka.x>pair.echo.x)
      assert.equal(pair.nutka.end,null)
      return
    }
  }
  assert.fail('Brak zatrzymania przed skokiem')
})
test('Wyścig rodzeństwa kończy się po dwóch skokach',()=>{
  const pair=siblings()
  let state,jumps=0
  for(let i=0;i<1600&&state!=='done';i++){
    const press=state==='wait'
    if(press)jumps++
    state=chaseStep(pair,{hold:true,press})
    assert.notEqual(state,'retry')
    assert.notEqual(pair.nutka.end,'Przepaść')
  }
  assert.equal(state,'done')
  assert.equal(jumps,2)
  assert.equal(tip(pair.echo),'')
})
test('Lumi uczy każdej umiejętności przy wejściu na odpowiednią trasę',()=>{
  for(const [i,word] of ['skoczyć','wślizg','drugi raz','kryształ'].entries()){
    const g=create(i)
    assert.ok(tip(g).includes(word))
    g.end='win'
    assert.equal(tip(g),'')
  }
})
