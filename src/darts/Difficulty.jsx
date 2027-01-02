import {voiceEnabled} from './caller.js'
import React,{useEffect,useState} from 'react'
import {Check,X} from 'lucide-react'
import {levels} from './opponent.js'
import {tourRequest} from './Tour.jsx'

const percent=n=>n?'−'+n+'%':'100%'
export default function Difficulty({close,update}){
  const [selected,pick]=useState(null)
  const [data,set]=useState(null)
  const [error,fail]=useState('')
  const [saving,wait]=useState(false)
  const [attempt,retry]=useState(0)
  const [voice,toggle]=useState(voiceEnabled)
  useEffect(()=>{
    let active=true
    tourRequest('load').then(({data})=>{
      if(!active)return
      set(data)
      pick(data.level||'real')
      update(data)
    }).catch(()=>{if(active)fail('Nie udało się pobrać ustawień.')})
    return ()=>{active=false}
  },[attempt])
  async function save(){
    wait(true)
    try{
      const response=await tourRequest('difficulty',{level:selected,version:data.version})
      update(response.data)
      close()
    }catch{
      fail('Nie zapisano poziomu. Odśwież ustawienia i spróbuj ponownie.')
      wait(false)
    }
  }
  return <div className="dtCurtain"><section className="dtMenu dtDifficulty" role="dialog" aria-modal="true" aria-label="Opcje darta">
    <button disabled={saving} aria-label="Wróć" onClick={close}><X/></button>
    <small>Opcje · Kariera i sparing</small>
    <button className="dtVoice" role="switch" aria-checked={voice} onClick={()=>{
      try{localStorage.setItem("hit.darts.caller",voice?"off":"on");toggle(!voice)}catch{fail("Nie można zapisać ustawień dźwięku.")}
    }}>Głos sędziego <b>{voice?"Włączony":"Wyłączony"}</b></button>
    <h2>Poziom trudności</h2>
    <p>Wybierz, o ile obniżyć średnią rywali na trzy lotki. Forma zawodnika może się zmieniać z meczu na mecz.</p>
    <header><span>Poziom</span><span>Poza TOP 15</span><span>TOP 15</span></header>
    {Object.entries(levels).map(([id,l])=><button className="dtLevel" key={id} disabled={!data||saving||!!error} onClick={()=>pick(id)} aria-pressed={selected===id}>
      <strong><i>{selected===id&&<Check size={14}/>}</i>{l.label}</strong><span>{percent(l.regular)}</span><span>{percent(l.elite)}</span>
    </button>)}
    <p>Zmiana obowiązuje od następnego meczu. W karierze TOP 15 wyznacza ranking świata przed turniejem. Gra online pozostaje bez zmian.</p>
    {error?<><p role="alert">{error}</p><button className="dtSaveLevel" onClick={()=>{fail('');set(null);retry(n=>n+1)}}>Odśwież</button></>:
      <button className="dtSaveLevel" disabled={!data||saving} onClick={selected===(data?.level||'real')?close:save}>{saving?'Zapisywanie…':!data?'Ładowanie…':'Gotowe'}</button>}
  </section></div>
}
