import React from 'react'
import {ChevronRight} from 'lucide-react'
import {cash} from './season.js'
import {flag} from './countries.js'

const number=(n,decimals)=>n.toFixed(decimals).replace('.',',')
const fields=[
  ['Średnia na 3',a=>number(a.points*3/a.darts,2)],
  ['Double',a=>a.attempts?number(a.outs*100/a.attempts,1)+'%':'–'],
  ['100–139',a=>a.hundreds],['140–179',a=>a.big],['180',a=>a.max],['Najwyższy finisz',a=>a.high||'–']
]
export default function MatchIntro({match,country,start}){
  const {sides,round,target,set,prize,qualifiers,group}=match.preview
  const recorded=sides.some(p=>p.stats)
  const played=sides.some(p=>p.games.length)
  return <section className="dpIntro" role="dialog" aria-modal="true" aria-label="Przed meczem">
    <div className="diBody">
      <header><small>{match.name}</small><h2>{round}</h2></header>
      <div className="dpVersus">{sides.map(({rank,games},i)=><div key={i}>
        <strong>{flag(i?match.player.country:country)}</strong>
        <b>{i?match.player.name:'Ty'}</b>
        <span>{rank?'#'+rank+' na świecie':'Kwalifikant'}</span>
        <span>{games.length?'Bilans '+games.filter(g=>g.us>g.them).length+'–'+games.filter(g=>g.us<g.them).length:'Pierwszy mecz'}</span>
      </div>)}<em>VS</em></div>
      <div className="diStats">
        <h3>{played?'W tym turnieju':'Przed pierwszym rzutem'}</h3>
        {recorded?fields.map(([title,value])=><div className="diLine" key={title}>
          <b>{sides[0].stats?value(sides[0].stats):'–'}</b><span>{title}</span>
          <b>{sides[1].stats?value(sides[1].stats):'–'}</b>
        </div>):<div className="diLine"><b>{cash(sides[0].money)}</b><span>Order of Merit</span><b>{cash(sides[1].money)}</b></div>}
        {played&&<div className="diLast">{sides.map(({games},i)=>{
          const g=games.at(-1)
          return <div key={i}>{g?<><span>{g.against}</span> <b>{g.us}–{g.them}</b></>:'Debiut w turnieju'}</div>
        })}</div>}
        {played&&<p>Ostatni mecz · statystyki obejmują też eliminacje</p>}
        {sides.some(p=>p.games.length&&!p.stats)&&<p>Brak pełnego zapisu rzutów dla wcześniejszych spotkań.</p>}
      </div>
      <footer>
        <span>501 · {set?'Do '+target+' setów · '+set+' wygrane legi w secie':'Do '+target+' wygranych legów'}</span>
        <b>{qualifiers?'Gra o awans do turnieju':group?'Awansuje zwycięzca grupy':(target&&round==='Finał'?'Za tytuł · ':'Po wygranej minimum · ')+cash(prize)}</b>
        <button autoFocus onClick={start}>Rozpocznij mecz <ChevronRight size={20}/></button>
      </footer>
    </div>
  </section>
}
