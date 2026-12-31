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
