import React,{useState,useRef} from 'react'
import {Search,X} from 'lucide-react'
import {roster,findPlayers} from './roster.js'

export default function Roster({back}){
  const [query,search]=useState('')
  const [poland,filter]=useState(false)
  const list=useRef()
  const players=findPlayers(query,poland)
  return <div className="dtCurtain">
    <section className="dtRoster" role="dialog" aria-modal="true" aria-label="Zawodnicy">
      <header><button aria-label="Wróć do menu" onClick={back}><X/></button>
        <small>1 gracz · Podgląd kariery</small>
        <h2>Zawodnicy</h2>
        <p>TOP 128 PDC z 29.11.2026 i 16 dodatkowych Polaków. Mecze z komputerem są w przygotowaniu.</p>
      </header>
      <label><Search size={18}/><input type="search" aria-label="Szukaj zawodnika" placeholder="Imię lub nazwisko" value={query} onChange={e=>{search(e.target.value);list.current.scrollTop=0}}/></label>
      <div>{['Wszyscy','Polska'].map((name,i)=><button key={name} aria-pressed={poland===!!i} onClick={()=>{filter(!!i);list.current.scrollTop=0}}>{name} · {i?roster.filter(p=>p.polish).length:roster.length}</button>)}</div>
      <ul ref={list}>
        {players.map(p=><li key={p.id}><b>{p.name}{p.polish&&' 🇵🇱'}</b><span>{p.rank?'PDC #'+p.rank:'Polska'}</span></li>)}
        {!players.length&&<li>Brak wyników</li>}
      </ul>
    </section>
  </div>
}
