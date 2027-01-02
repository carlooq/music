import React,{useEffect,useState} from 'react'
import {X,Trophy,ChevronRight} from 'lucide-react'
import {shop,patterns} from './style.js'
import {dart} from './dart.js'
import {career} from './career.js'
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
  const [tab,select]=useState('Kariera'),[leaders,rank]=useState(null),[all,history]=useState(false)
  const [community,toggle]=useState(false)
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
    ...session,champion:state.data.run.stage===5,prize:state.data.history[0]?.prize,
    async submit(darts){
      const response=await tourRequest('visit',{version:state.data.version,darts})
      set(response)
      return response.rolls
    },
    leave(){play(null);send('load')}
  })
  const data=state?.data,run=data?.run
  const solo=data&&career(data)
  const name=id=>state.events.find(e=>e.id===id)?.name
  const rows=(leaders?.rows||[]).filter(r=>all||r.season).sort((a,b)=>all?b.total-a.total:b.season-a.season)
  return <div className="dtCurtain dtCircuit">
    <section className="dtTour" role="dialog" aria-modal="true" aria-label="Kariera">
      <header><strong>Kariera <em>solo</em></strong><Trophy color="#ffdb75"/><b>{state?cash(data.wallet):'HitPounds'}</b><button aria-label="Wróć" onClick={back}><X/></button></header>
      <nav>{['Kariera','Ranking','Sklep','Historia'].map(t=><button key={t} aria-pressed={tab===t} disabled={pending} onClick={()=>{select(t);toggle(false)}}>{t}</button>)}</nav>
      <article key={tab}>
      {pending?<p>Ładowanie…</p>:error?<><p>{error}</p><button onClick={()=>{select('Kariera');send('load')}}>Odśwież</button></>:state&&<>
        {tab==='Kariera'&&<>
          <div className="dtRecord">
            <span>Pozycja<b>{solo.me.rank?'#'+solo.me.rank:'Debiut'}</b></span>
            <span>Wygrane<b>{cash(data.total)}</b></span>
            <span>Finały<b>{solo.finals}</b></span>
            <span>Tytuły<b>{solo.titles}</b></span>
          </div>
          {run&&<section className="dtTree" data-event={run.event}>
            <div className="dtVenue">
            <small>{name(run.event)} · {run.week}</small>
            <h2>{run.match?stages[run.stage]:run.withdrawn?'Rezygnacja':run.stage===5?'Puchar zdobyty!':'Koniec turnieju'}</h2>
            </div>
            <div className="dtSteps">{['Kwal. 1','Kwal. 2','1/4','1/2','Finał'].map((step,i)=><span key={step} className={run.stage>i?'cleared':run.stage===i?'current':''}>{run.stage>i?'✓ ':''}{step}</span>)}</div>
            {run.match?<><p>Rywal · {run.rounds.at(-1).bracket[1].name} {run.stage<2?'(debiutant)':''}</p>
              <button className="dtEnter" onClick={()=>play({event:run.event,name:name(run.event),match:run.match,player:run.rounds.at(-1).bracket[1],stage:stages[run.stage]})}>
                {run.match.human.count?'Wznów':'Graj'} {run.match.human.mode} <ChevronRight/></button>
            </>:<b>Nagroda · {cash(data.history[0].prize)}</b>}
            <details><summary>Drabinka turniejowa</summary>
            {run.rounds.map(({bracket,winners},i)=><details key={i} open={i===run.rounds.length-1||i===run.stage}>
              <summary>{stages[i]}</summary>
              {bracket.map((p,j)=>j%2?null:<div className="dtPair" key={j}>{[p,bracket[j+1]].map((a,k)=><span key={k} className={winners[j/2]?.id===a?.id&&winners.length?'won':''}>{a?.name||'Ty'}</span>)}</div>)}
            </details>)}
            {!run.match&&!run.withdrawn&&run.stage>=2&&<p>Mistrz · {run.rounds.at(-1).winners[0]?.name||'Ty'}</p>}
            </details>
            {run.match&&<button onClick={()=>confirm?send('withdraw'):ask(true)}>{confirm?'Potwierdź utratę podejścia i nagrody':'Wycofaj się'}</button>}
            {confirm&&<button onClick={()=>ask(false)}>Anuluj</button>}
          </section>}
          <details className="dtGuide"><summary>Droga do World Finals · zasady</summary>
            <p>Zagraj w lokalnym pubie lub spróbuj sił od razu na większej scenie. Do World Finals wejdziesz z TOP 16 rankingu kariery po co najmniej jednym finale.</p>
            <p>Każdy turniej to dwie kwalifikacje 301 z debiutantami i trzy mecze 501. Jeden leg decyduje o awansie. Zapis po pełnej serii. Jedna próba tygodniowo, od poniedziałku. Nagroda trafia do sezonu rozpoczęcia turnieju.</p>
            <small>{state.season} · Tydzień od {state.week}</small>
          </details>
          <div className="dtEvents">
          {state.events.map((e,i)=>{
            const done=data.history.some(h=>h.week===state.week&&h.event===e.id)
            const locked=e.id==='world'&&!solo.qualified
            const active=run?.match&&run.event===e.id
            return <section key={e.id} data-event={e.id} className="dtTicket">
              <div className="dtVenue">
                <small>0{i+1} / {['Lokalny','Krajowy','Masters','Mistrzostwa świata'][i]}</small>
                <h2>{e.name}</h2>
                <b>{cash(e.prizes[5])}</b>
                <span>{active?'W trakcie':done?'Zakończono':locked?'Blokada · TOP 16 + finał':'Za zwycięstwo'}</span>
              </div>
              <details><summary>{locked?'Jak awansować?':'Nagrody i rywale'}</summary>
                {locked&&<p>{solo.me.rank&&solo.me.rank<=16?'✓':'○'} TOP 16 kariery · {solo.finals?'✓':'○'} Jeden finał</p>}
                <p>{['Lokalna liga','Polscy zawodnicy','Zawodnicy z TOP 48','Zawodnicy z TOP 16'][i]} · wypłata za ostatni etap</p>
                {e.prizes.slice(2).map((n,j)=><div className="dtPay" key={j}>{stages[j+2]}<b>{cash(n)}</b></div>)}
              </details>
              {!locked&&!done&&!run?.match&&<button className="dtEnter" onClick={()=>send('enter',{event:e.id})}>Graj w kwalifikacjach <ChevronRight size={17}/></button>}
            </section>
          })}
          </div>
        </>}
        {tab==='Ranking'&&<>
          <nav><button aria-pressed={!community} onClick={()=>toggle(false)}>Kariera solo</button><button aria-pressed={community} onClick={()=>{toggle(true);send('top')}}>Gracze Hitsteriady</button></nav>
          {!community?<><h2>{solo.me.rank?'Twoje miejsce · #'+solo.me.rank:'Zdobądź pierwszą nagrodę'}</h2>
            <p>Liczą się wszystkie wygrane H£. Rywale komputerowi zarabiają od wprowadzenia kariery w rozegranych z Tobą turniejach. Zakupy nie zmieniają pozycji.</p>
            {solo.rows.filter(r=>r.rank||r.me).map(r=><div key={r.name} className="dtPay" style={r.me?{color:'#73fcff',background:'#243b60'}:undefined}>{r.rank||'–'}. {r.name}<b>{cash(r.points)}</b></div>)}
          </>:<>
          <small>Porównanie karier solo · wygrane turniejowe</small>
          <nav><button aria-pressed={!all} onClick={()=>history(false)}>Order of Merit · {leaders?.season}</button><button aria-pressed={all} onClick={()=>history(true)}>Hall of Fame</button></nav>
          {!rows.length&&<p>Brak nagród w tej klasyfikacji.</p>}
          {rows.map((r,i)=><div className="dtPay" key={i}>{i+1}. {r.name}{r.me?' (Ty)':''}<b>{cash(all?r.total:r.season)}</b></div>)}
          </>}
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
