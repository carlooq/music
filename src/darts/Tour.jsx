import React,{useEffect,useState} from 'react'
import {X,Trophy,ChevronRight} from 'lucide-react'
import {shop,patterns} from './style.js'
import {dart} from './dart.js'
import {auth} from '../firebase-config.js'

const stages=['Półfinał kwalifikacji','Finał kwalifikacji','Ćwierćfinał','Półfinał','Finał','Mistrz']
const cash=n=>n.toLocaleString('pl-PL')+' H£'

export async function tourRequest(action,body={}){
  if(!auth.currentUser?.email)throw Error('login')
  const token=await auth.currentUser.getIdToken()
  const res=await fetch('/api/stars',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
    body:JSON.stringify({game:'darts',action,...body}),signal:AbortSignal.timeout?.(20000)})
  if(!res.ok)throw Error(res.status===409?'conflict':'connection')
  return res.json()
}

export default function Tour({back,renderMatch,look,equip}){
  const [state,set]=useState(null),[pending,wait]=useState(true),[error,fail]=useState('')
  const [tab,select]=useState('Turnieje'),[leaders,rank]=useState(null),[all,history]=useState(false)
  const [session,play]=useState(null)
  const [confirm,ask]=useState(false)
  async function send(action,body){
    wait(true);fail('')
    try{
      const payload=await tourRequest(action,{version:state?.data.version,...body})
      if(action==='top')rank(payload)
      else set(payload)
      ask(false)
    }catch(e){
      fail(e.message==='login'?'Zaloguj się na konto Hitsteriady, aby grać w turniejach.':'Nie udało się odczytać danych. Odśwież stan turnieju.')
    }finally{wait(false)}
  }
  useEffect(()=>{send('load')},[])
  if(session)return renderMatch({
    ...session,
    async submit(darts){
      const response=await tourRequest('visit',{version:state.data.version,darts})
      set(response)
      return response.rolls
    },
    leave(){play(null);send('load')}
  })
  const data=state?.data,run=data?.run
  const name=id=>state.events.find(e=>e.id===id)?.name
  const rows=(leaders?.rows||[]).filter(r=>all||r.season).sort((a,b)=>all?b.total-a.total:b.season-a.season)
  return <div className="dtCurtain">
    <section className="dtTour" role="dialog" aria-modal="true" aria-label="Turnieje">
      <header><Trophy color="#ffdb75"/><b>{state?cash(data.wallet):'HitPounds'}</b><button aria-label="Wróć" onClick={back}><X/></button></header>
      <nav>{['Turnieje','Ranking','Sklep','Historia'].map(t=><button key={t} aria-pressed={tab===t} disabled={pending} onClick={()=>{select(t);if(t==='Ranking')send('top')}}>{t}</button>)}</nav>
      <article key={tab}>
      {pending?<p>Ładowanie…</p>:error?<><p>{error}</p><button onClick={()=>{select('Turnieje');send('load')}}>Odśwież</button></>:state&&<>
        {tab==='Turnieje'&&<>
          {run&&<section className="dtTree">
            <small>{name(run.event)} · {run.week}</small>
            <h2>{run.match?stages[run.stage]:run.withdrawn?'Rezygnacja':run.stage===5?'Puchar zdobyty!':'Koniec turnieju'}</h2>
            {run.match?<><p>Rywal · {run.rounds.at(-1).bracket[1].name} {run.stage<2?'(debiutant)':''}</p>
              <button className="dtEnter" onClick={()=>play({match:run.match,player:run.rounds.at(-1).bracket[1],stage:stages[run.stage]})}>
                {run.match.human.count?'Wznów':'Graj'} {run.match.human.mode} <ChevronRight/></button>
            </>:<b>Nagroda · {cash(data.history[0].prize)}</b>}
            {run.rounds.map(({bracket,winners},i)=><details key={i} open={i===run.rounds.length-1||i===run.stage}>
              <summary>{stages[i]}</summary>
              {bracket.map((p,j)=>j%2?null:<div className="dtPair" key={j}>{[p,bracket[j+1]].map((a,k)=><span key={k} className={winners[j/2]?.id===a?.id&&winners.length?'won':''}>{a?.name||'Ty'}</span>)}</div>)}
            </details>)}
            {!run.match&&!run.withdrawn&&run.stage>=2&&<p>Mistrz · {run.rounds.at(-1).winners[0]?.name||'Ty'}</p>}
            {run.match&&<button onClick={()=>confirm?send('withdraw'):ask(true)}>{confirm?'Potwierdź utratę podejścia i nagrody':'Wycofaj się'}</button>}
            {confirm&&<button onClick={()=>ask(false)}>Anuluj</button>}
          </section>}
          <small>{state.season} · Tydzień od {state.week}</small>
          <p>Jedno podejście na turniej w tygodniu. Nowe turnieje w poniedziałki. Dwie rundy kwalifikacji z fikcyjnymi rywalami w 301, potem trzy rundy w 501. Każdy mecz to jeden leg. Zapis po pełnej serii. Nagroda liczy się do sezonu rozpoczęcia turnieju.</p>
          {state.events.map(e=>{
            const done=data.history.some(h=>h.week===state.week&&h.event===e.id)
            return <section key={e.id}>
              <h2>{e.name}</h2>
              <p>{e.id==='open'?'Polscy zawodnicy':'TOP 48 PDC'} · za osiągnięty etap</p>
              {e.prizes.slice(2).map((n,i)=><div className="dtPay" key={i}>{stages[i+2]}<b>{cash(n)}</b></div>)}
              <button className="dtEnter" disabled={done||!!run?.match} onClick={()=>send('enter',{event:e.id})}>{done?'Podejście wykorzystane':run?.match?'Dokończ turniej':'Zagraj w kwalifikacjach'}</button>
            </section>
          })}
        </>}
        {tab==='Ranking'&&<>
          <small>Gracze Hitsteriady · wygrane turniejowe</small>
          <nav><button aria-pressed={!all} onClick={()=>history(false)}>Order of Merit · {leaders?.season}</button><button aria-pressed={all} onClick={()=>history(true)}>Hall of Fame</button></nav>
          {!rows.length&&<p>Brak nagród w tej klasyfikacji.</p>}
          {rows.map((r,i)=><div className="dtPay" key={i}>{i+1}. {r.name}{r.me?' (Ty)':''}<b>{cash(all?r.total:r.season)}</b></div>)}
        </>}
        {tab==='Sklep'&&<>
          <small>Wzory piórek · HitPounds</small>
          <p>Zakupy zmniejszają saldo portfela. Zarobki w rankingu zostają bez zmian.</p>
          {shop.map(({pattern,price})=><section key={pattern}>
            <div className="dtPay">{patterns[pattern]}<b>{cash(price)}</b></div>
            <canvas width="820" height="210" ref={canvas=>{
              if(!canvas)return
              const c=canvas.getContext('2d')
              c.clearRect(0,0,820,210)
              dart(c,25,130,4.9,-.055,.99,.54,false,{...look,pattern})
            }}/>
            {data.owned.includes(pattern)?<button className="dtEnter" disabled={look.pattern===pattern} onClick={()=>equip({...look,pattern})}>{look.pattern===pattern?'Założono':'Załóż'}</button>:
              <button className="dtEnter" disabled={data.wallet<price} onClick={()=>send('buy',{pattern})}>Kup za {cash(price)}</button>}
          </section>)}
        </>}
        {tab==='Historia'&&<>
          <h2>Wygrane · {cash(data.total)}</h2>
          {!data.history.length&&<p>Tu zobaczysz zakończone turnieje.</p>}
          {data.history.map((h,i)=><section key={i}><small>{h.week} · {name(h.event)}</small><div className="dtPay">{h.withdrawn?'Rezygnacja':stages[h.stage]}<b>{cash(h.prize)}</b></div></section>)}
        </>}
      </>}
      </article>
    </section>
  </div>
}
