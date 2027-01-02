import {flag} from './countries.js'
import React,{useEffect,useRef,useState} from 'react'
import {doc,onSnapshot} from 'firebase/firestore'
import {X} from 'lucide-react'
import {db,auth} from '../firebase-config.js'
import {tourRequest} from './Tour.jsx'
import {Stats} from './Stats.jsx'
import {line} from './stats.js'

const key=()=> 'hit.darts.room.'+auth.currentUser?.uid
function savedCode(){try{return localStorage.getItem(key())||''}catch{return ''}}
export default function Online({back,renderMatch,guest,country}){
  const [room,setRoom]=useState(null),[code,type]=useState(savedCode)
  const [error,warn]=useState(''),[busy,wait]=useState(false),[confirm,ask]=useState(false)
  const locked=useRef(false)
  const playing=room?.names.length===2&&room.winner==null&&room.turn===room.me
  function update(next){
    setRoom(prev=>prev?.code===next.code&&prev.version>next.version?prev:next)
    type(next.code)
    try{localStorage.setItem(key(),next.code)}catch{}
    warn('');ask(false)
  }
  async function send(action){
    if(locked.current)return
    locked.current=true;wait(true)
    try{update(await tourRequest(action,{country,code,online:true,version:room?.version}))}
    catch{warn('Nie udało się otworzyć pokoju. Sprawdź kod, połączenie i dostępność miejsca.')}
    finally{wait(false);locked.current=false}
  }
  useEffect(()=>{
    if(!room||room.winner!=null)return
    let stopped=false,loading=false
    async function refresh(){
      if(loading||stopped)return
      loading=true
      try{
        const next=await tourRequest('read',{online:true,code:room.code})
        if(!stopped)update(next)
      }catch{if(!stopped)warn('Brak synchronizacji. Spróbuj odświeżyć pokój.')}
      finally{loading=false}
    }
    let timer
    const off=onSnapshot(doc(db,'rooms','darts-'+room.code),snap=>{
      if(!snap.exists()||snap.data().version>room.version)refresh()
    },()=>{timer=setInterval(refresh,5000)})
    return ()=>{stopped=true;off();clearInterval(timer)}
  },[room?.code,room?.version])
  if(playing){
    const other=1-room.me
    return renderMatch({
      online:true,key:room.code+'-'+room.version,name:'501 · '+room.code,
      stage:room.last?'Rywal · '+room.last.points+' pkt':'Twój ruch',
      player:{name:room.names[other],country:room.countries?.[other]||'PL',id:'online'},
      match:{human:room.games[room.me],computer:room.games[other],form:0},
      async submit(darts){
        const next=await tourRequest('throw',{online:true,code,version:room.version,darts})
        update(next)
        return []
      },
      leave:back
    })
  }
  const names=room?.names.map((name,i)=>flag(room.countries?.[i]||"PL")+" "+name)
  return <div className="dtCurtain dtCircuit">
    <section className="dtTour dtRoom" role="dialog" aria-label="Pojedynek online">
      <header><strong>Darts <em>Online</em></strong><button onClick={back} aria-label="Wyjdź"><X/></button></header>
      <article>{!room?<section data-event="masters">
        <div className="dtVenue"><small>1 na 1 · online</small><h2>Pojedynek</h2><span>501 · jeden leg · double out</span></div>
        {!guest&&<button className="dtEnter" disabled={busy} onClick={()=>send('create')}>Utwórz pokój</button>}
        <p>Wpisz kod od znajomego lub wznów swój mecz. Pokój wygasa po 24 godzinach bez ruchu.</p>
        <input aria-label="Kod pokoju" placeholder="KOD GRY" autoComplete="off" maxLength={7} value={code} disabled={busy} onChange={e=>type(e.target.value.toUpperCase().replace(/[^A-Z2-9]/g,''))}/>
        <button className="dtEnter" disabled={busy||code.length!==7} onClick={()=>send('join')}>Dołącz / wznów</button>
      </section>:<>
        <section data-event="world">
          <small>Kod pokoju</small><h2>{code}</h2>
          {room.names.length<2?<><p>Przekaż znajomemu kod. W Hitsteriadzie wybiera Minigry → Darts → Dołącz. Ty zaczynasz po jego wejściu.</p>
            <button className="dtEnter" onClick={async()=>{try{await navigator.clipboard.writeText(code);warn('Skopiowano kod')}catch{warn('Przepisz kod widoczny powyżej.')}}}>Kopiuj kod</button>
          </>:<>
            <h2>{room.winner==null?'Rzuca '+names[room.turn]:room.winner===room.me?'Wygrywasz!':'Wygrywa '+names[room.winner]}</h2>
            {room.resigned&&<p>Mecz zakończony przez poddanie.</p>}
            {room.last&&<p>{names[room.last.player]} · {room.last.labels.join(' / ')} · {room.last.bust?'Spalona seria':room.last.points+' pkt'}</p>}
            <div className="dtPay">Pozostało<b>{room.games.map(g=>g.remaining).join(' – ')}</b></div>
            <Stats pair={room.games.map(line)} names={names}/>
          </>}
          {room.winner==null?<><button disabled={busy} onClick={()=>send('read')}>Odśwież</button>
            {room.names.length===2&&<button disabled={busy} onClick={()=>confirm?send('resign'):ask(true)}>{confirm?'Potwierdź poddanie':'Poddaj mecz'}</button>}</>:
            <button className="dtEnter" onClick={()=>{setRoom(null);type('')}}>Kolejny pojedynek</button>}
        </section>
      </>}
      <p role="status">{busy?'Łączenie…':error}</p></article>
    </section>
  </div>
}
