import test from 'node:test'
import assert from 'node:assert/strict'
import {cuts,tip} from './story.js'
import {lessons,practice,rehearsal} from './rehearsal.js'
import {create} from './engine.js'

test('Prolog ma własne etapy i trzy odpowiedzi na sygnał',()=>{
  assert.deepEqual(cuts.flatMap(c=>c.lesson?[c.lesson]:[]),Object.keys(lessons))
  assert.equal(cuts.flatMap(c=>c.lines||[]).filter(l=>l[2]==='signal').length,3)
})
for(const [id,actions] of Object.entries({river:['jump'],tunnel:['slide'],wind:['jump','again'],rescue:['fire'],pursuit:['slide','jump','again','fire','slide']})){
  test(id+' - scena czeka na każde wymagane polecenie',()=>{
    const pair=rehearsal(id),seen=[]
    pair.assisted=true
    for(let i=0;i<2000;i++){
      const a=pair.wait
      if(a){
        const x=pair.echo.x
        assert.equal(practice(pair,{}),'wait')
        assert.equal(pair.echo.x,x)
        seen.push(a)
      }
      const result=practice(pair,{press:a==='jump'||a==='again',duck:a==='slide',fire:a==='fire'})
      assert.notEqual(result,'retry',pair.echo.end)
      if(pair.nutka)assert.ok(!pair.nutka.end||pair.nutka.end==='win')
      if(result==='done'){
        assert.deepEqual(seen,actions)
        assert.equal(tip(pair.echo),'')
        return
      }
    }
    assert.fail('Nie ukończono sceny')
  })
}
test('Pościg w czasie rzeczywistym i porażka przy braku sterowania',()=>{
  for(const play of [false,true]){
    const p=rehearsal('pursuit'),g=p.echo
    let result
    for(let i=0;i<1700;i++){
      result=practice(p,play?{duck:[580,2690].some(x=>g.x>=x&&g.x<x+3),press:g.ground&&g.x>=1376&&g.x<1420||!g.ground&&g.extra&&g.vy>=-40,hold:true,fire:g.x>=2030&&g.x<2033}:{})
      if(result!=='running')break
    }
    assert.equal(result,play?'done':'retry',g.end+' '+g.x)
  }
})
test('Lumi uczy każdej umiejętności przy wejściu na odpowiednią trasę',()=>{
  for(const [i,word] of ['skoczyć','wślizg','drugi raz','kryształ'].entries()){
    const g=create(i)
    assert.ok(tip(g).includes(word))
    g.end='win'
    assert.equal(tip(g),'')
  }
})
for(const id of ['river','tunnel','wind']){
  test(id+' - Nutka kończy na pomoście, nawet kiedy Echo czeka',()=>{
    for(const delay of [0,600]){
      const p=rehearsal(id),n=p.nutka
      let wait=0,result
      for(let i=0;i<4000&&result!=='done';i++){
        const a=p.wait&&++wait>delay?p.wait:null
        if(a)wait=0
        result=practice(p,{press:a==='jump'||a==='again',duck:a==='slide'})
        assert.ok(n.x<=n.tiles.at(-1).x+n.tiles.at(-1).w-35)
        assert.ok(n.y<=400)
      }
      assert.equal(result,'done')
      assert.equal(n.end,'win')
      assert.ok(n.ground&&n.waiting)
    }
  })
}

import {direction,delayFor,speak} from './direction.js'
test('Każda kwestia ma ograniczony czas, również bez głosu i odpowiedzi gracza',()=>{
  for(const [i,c] of cuts.entries()){
    assert.ok([0,1,2].includes(direction(i)))
    if(c.lesson)continue
    for(const [name,text,fx] of c.lines){
      assert.ok(delayFor(text,fx)<=4150)
      assert.ok(!speak(name,text,()=>{}))
    }
  }
})

import {readFileSync} from 'node:fs'
import {spoken} from './direction.js'
test('Każda kwestia ma własny odcinek nagrania i nie wchodzi na następną',()=>{
  const dialogue=JSON.parse(readFileSync(new URL('./dialogue.json',import.meta.url)))
  const ends=new Map()
  for(const [name,text] of cuts.flatMap(c=>c.lines||[])){
    if(!spoken(name))continue
    const [bank,offset,duration]=dialogue[text]
    assert.equal(bank,name==='Głos'?'lumi':name.toLowerCase())
    assert.ok(offset>=(ends.get(bank)||0)&&duration>.4&&duration<5.5)
    ends.set(bank,offset+duration)
  }
  assert.equal(ends.size,4)
})
