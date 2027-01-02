import {turnSum} from './game.js'

export function scoreboard(g){
  const limited=g.mode==='high'
  const x01=!!Number(g.mode)
  const left=limited?15-g.count:g.remaining
  const visit=g.bust?0:turnSum(g)
  const label=limited?'Lotki do końca':x01?'Pozostało':'Wynik'
  const value=limited||x01?left:g.total
  const ended=g.bust||g.over||g.turn.length===3
  const checkout=x01&&g.over
  const kind=g.bust?'bust':checkout?'checkout':visit===180?'maximum':'visit'
  const headline={bust:'Spalona seria',checkout:'Zwycięstwo',maximum:'Maksimum',visit:'Wynik serii'}[kind]
  return {label,value,visit,ended,kind,headline}
}
