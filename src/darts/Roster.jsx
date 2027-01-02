import {named} from './countries.js'
import React,{useState,useRef} from 'react'
import {levels,opponentProfile} from './opponent.js'
import {Search,X,ChevronRight} from 'lucide-react'
import {roster,findPlayers} from './roster.js'

export default function Roster({level="real",back,start,ongoing}){
  const [query,search]=useState('')
  const [poland,filter]=useState(false)
  const list=useRef()
  const [picked,pick]=useState(null)
  if(picked){
    const stats=opponentProfile(picked,level)
    return <div className="dtCurtain">
      <section role="dialog" aria-modal="true" aria-label="Sparing" className="dtRoster dtOpponent">
        <header><button aria-label="Wróć do listy" onClick={()=>pick(null)}><X/></button>
          <small>Sparing · {levels[level].label} · 1 leg</small>
          <h2>{named(picked)}</h2>
          <p>Średnia docelowa · {stats.avg.toFixed(1).replace('.',',')} na 3 lotki</p>
        </header>
        {[[Math.max(1,Math.round(stats.accuracy*(1-(stats.reduction||0)))),'Celność'],[Math.max(1,Math.round(stats.doubles)),'Pola podwójne'],[stats.nerve,'Odporność na presję']].map(([value,label])=>
          <section key={label}><b>{value}</b>{label}<progress max="99" value={value}/></section>)}
        <p>Forma rywala jest losowana na każdy mecz. Ty zaczynasz. Zejdź do zera, kończąc na podwójnym polu lub na bullu (50 pkt).</p>
        {ongoing&&<p>Rozpoczęcie sparingu zakończy obecną grę.</p>}
        <div>{['301','501'].map(mode=><button key={mode} onClick={()=>start(mode,picked)}>Graj {mode}</button>)}</div>
      </section>
    </div>
  }
  const players=findPlayers(query,poland)
  return <div className="dtCurtain">
    <section className="dtRoster" role="dialog" aria-modal="true" aria-label="Zawodnicy">
      <header><button aria-label="Wróć do menu" onClick={back}><X/></button>
        <small>1 gracz · Sparing</small>
        <h2>Wybierz rywala</h2>
        <p>TOP 128 PDC z 29.11.2026 i 16 dodatkowych Polaków.</p>
      </header>
      <label><Search size={18}/><input type="search" aria-label="Szukaj zawodnika" placeholder="Imię lub nazwisko" value={query} onChange={e=>{search(e.target.value);list.current.scrollTop=0}}/></label>
      <div>{['Wszyscy','Polska'].map((name,i)=><button key={name} aria-pressed={poland===!!i} onClick={()=>{filter(!!i);list.current.scrollTop=0}}>{name} · {i?roster.filter(p=>p.polish).length:roster.length}</button>)}</div>
      <ul ref={list}>
        {players.map(p=><li key={p.id}><button onClick={()=>pick(p)}><b>{named(p)}</b><span>{p.rank?'PDC #'+p.rank:'Polska'}</span><ChevronRight size={15}/></button></li>)}
        {!players.length&&<li>Brak wyników</li>}
      </ul>
    </section>
  </div>
}
