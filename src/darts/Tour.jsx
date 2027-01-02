import {finishCall} from './caller.js'
import {levels} from './opponent.js'
import {preview} from './preview.js'
import {Reports,Stats} from './Stats.jsx'
import React,{useEffect,useState} from 'react'
import {X,Trophy,ChevronRight} from 'lucide-react'
import {flag,named} from './countries.js'
import {MyCountry} from './MyCountry.jsx'
import {players,schedule,entry,day,standings,roundName} from "./season.js"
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

function MyName(){return <>{flag(React.useContext(MyCountry))} Ty</>}
const player=id=>id===0?<MyName/>:named(players[id])
const score=r=>r.set?'Sety '+r.score.join('–')+' · Legi '+r.legs.join('–'):'Legi '+r.score.join('–')
const tabs={tour:'Sezon',calendar:'Kalendarz',ranking:'Ranking',history:'Historia'}
const kinds={world:'Świat',pro:'ProTour',pc:'Players Championship',et:'European Tour'}
function Draw({rounds}){
  if(!rounds?.length)return null
  return <details><summary>Drabinka i wyniki</summary>
    {rounds.map(({title,games},i)=><details key={i}>
      <summary>{title}</summary>
      {!games.length&&<p>Trwa pierwszy mecz rundy.</p>}
      {games.map(([a,b,x,y],j)=><div className={'dtLine '+(!a||!b?'dtMine':'')} key={j}>
        <span>{player(a)}</span><b>{x} – {y}</b><span>{player(b)}</span>
      </div>)}
    </details>)}
  </details>
}
function Board({s}){
  const [kind,pick]=useState('world')
  const rows=standings(s,kind)
  const me=rows.find(p=>!p.id)
  return <>
    <nav className="dtKinds">{Object.entries(kinds).map(([id,title])=><button key={id} aria-pressed={kind===id} onClick={()=>pick(id)}>{title}</button>)}</nav>
    <p>{{world:'Order of Merit · dwa ostatnie sezony krocząco. Wcześniejsze wyniki rywali są symulowane.',pro:'Ostatnie 12 miesięcy · Players Championship i European Tour.',pc:'Liczą się wyłącznie nagrody z 34 turniejów Players Championship w tym sezonie. TOP 64 awansuje do Players Championship Finals.',et:'Liczą się wyłącznie nagrody z 15 turniejów European Tour w tym sezonie. TOP 32 awansuje do European Championship w Dortmundzie.'}[kind]}</p>
    <div className="dtPay dtMine">Twoja pozycja {me.money?'#'+me.rank:'· bez nagród'}<b>{cash(me.money)}</b></div>
    {rows.filter(p=>p.money||!p.id).map(({id,rank,money},i)=>{
      const move=kind==='world'&&s.moves[i]
      return <div key={id} className={'dtPay '+(id?'':'dtMine')}><span>{money?'#'+rank:'–'}　{player(id)} {!!move&&<em className={move>0?'up':'down'}>{move>0?'▲':'▼'}{Math.abs(move)}</em>}</span><b>{cash(money)}</b></div>
    })}
  </>
}
function Calendar({s,home,advance}){
  const [target,pick]=useState(null)
  return <>{schedule.map((e,i)=>{
    const row=i<s.index?s.results.at(i-s.index):null
    return <details className={'dtDate '+(i===s.index?'dtMine':'')} key={i}>
      <summary><small>{day(e)}</small> {e.name}
        <span>{row?<>🏆 {player(row.winner)} · {row.place}</>:i===s.index?'Teraz · '+entry(s):e.size+' zawodników'}</span>
      </summary>
      <p>{e.rule}</p>
      <div className="dtPay">Zwycięzca<b>{cash(e.prizes.at(-1))}</b></div>
      {row?<><p>Finał · {player(row.winner)} – {player(row.second)}</p>
        <div className="dtPay">Twoja nagroda · #{row.rank}<b>{cash(row.prize)}</b></div>
        <Reports reports={row.reports}/><details><summary>Wypłaty</summary>{row.pay.map((v,j)=>j%2?null:<div className="dtPay" key={j}>{player(v)}<b>{cash(row.pay[j+1])}</b></div>)}</details></>:i===s.index&&<button className="dtEnter" onClick={home}>Przejdź do zawodów</button>}
      {i>s.index&&!s.run&&(target!==i?<button onClick={()=>pick(i)}>Przewiń do tych zawodów ›</button>:<>
        <p>Symulacja obejmie {i-s.index} turniejów bez Twojego udziału, począwszy od {schedule[s.index].name}. Rywale zarobią H£, a ranking i kwalifikacja mogą się zmienić. Nie można tego cofnąć.</p>
        <button className="dtEnter" onClick={()=>advance(i)}>Pomiń i przejdź do {e.name}</button><button onClick={()=>pick(null)}>Anuluj</button>
      </>)}
    </details>
  })}</>
}
function game(s){
  const r=s.run,e=schedule[s.index]
  const decider=r.score.map((n,i)=>n===r.target-1&&(!r.set||r.legs[i]===r.set-1))
  const opener=!r.legCount&&!r.match.human.count
  return {opener,finishes:[finishCall(r,0),finishCall(r,1)],preview:opener?preview(s):null,
    tension:decider.every(Boolean)?'Decydujący leg':decider[0]?'Grasz o mecz':decider[1]?'Rywal gra o mecz':'',
    games:r.reports?.length||0,key:[s.year,s.index,r.rounds.length,r.opponent,r.legCount].join('-'),match:r.match,playerIndex:r.opponent,player:players[r.opponent],
    event:e.art,name:e.name,stage:score(r),index:s.index,leg:r.legCount}
}

export default function Tour({back,renderMatch,enterArena,initialTab='tour'}){
  const [state,set]=useState(null),[pending,wait]=useState(true),[error,fail]=useState('')
  const [tab,select]=useState(initialTab),[session,play]=useState(null)
  const [report,showReport]=useState(null)
  const [confirm,ask]=useState(false)
  const [leaders,rank]=useState(null),[all,history]=useState(false)
  const data=state?.data,s=data?.circuit,run=s?.run,e=s&&schedule[s.index]
  const last=s?.index?s.results.at(-1):null
  const year=s?.index?s.results.slice(-s.index):[]
  const me=s&&standings(s).find(p=>!p.id)
  const move=s?.moves[me.rank-1]
  const name=id=>state.events.find(e=>e.id===id)?.name
  const rows=(leaders?.rows||[]).filter(r=>all||r.season).sort((a,b)=>all?b.total-a.total:b.season-a.season)
  async function send(action,body){
    wait(true);fail('');ask(false)
    try{
      const payload=await tourRequest(action,{version:data?.version,index:s?.index,...body})
      if(action==='top')rank(payload)
      else set(payload)
      if(action==='advance')select('tour')
    }catch(err){
      fail(err.message==='login'?'Zaloguj się do Hitsteriady.':'Nie udało się potwierdzić zapisu. Odśwież stan kariery.')
    }finally{wait(false)}
  }
  useEffect(()=>{send('load')},[])
  if(session){
    const ended=s&&session.index!==s.index
    const more=run&&run.opponent===session.playerIndex&&run.legCount>session.leg
    return renderMatch({
      ...session,stage:more?score(run):session.stage,champion:s?ended&&last.winner===0:data.run.stage===5,
      prize:s?last?.prize:data.history[0]?.prize,victory:s?'Mistrzostwo':'5 zwycięstw',
      nextLeg:more?()=>play(game(s)):null,
      async submit(darts){
        const response=await tourRequest('visit',{version:data.version,darts})
        set(response)
        return response.rolls
      },
      leave(){
        const reports=ended?last?.reports:run?.reports
        if(reports?.length>session.games)showReport(reports.at(-1))
        play(null);send('load')
      }
    })
  }
  if(report)return <div className="dtCurtain dtCircuit"><section className="dtTour"><article>
    <section><div className="dpHero dpResult"><small>{report.title} · Wynik meczu</small><h2>{report.score[0]>report.score[1]?'Zwycięstwo':'Porażka'} · {report.score.join(' – ')}</h2></div>
    <Stats pair={report.pair} names={[player(0),player(report.id)]}/>
    <button className="dtEnter" onClick={()=>showReport(null)}>Dalej</button></section>
  </article></section></div>
  const previous=run?.rounds.flatMap(r=>r.games).filter(([a,b])=>!a||!b).at(-1)
  const access=e&&!run?entry(s):''
  const absent=access==='Bez kwalifikacji'
  const legacy=data?.run
  return <div className="dtCurtain dtCircuit">
    <section className="dtTour" role="dialog" aria-modal="true" aria-label="Darts">
      <header><strong>Kariera <em>solo</em></strong><Trophy color="#ffdb75"/><b>{data?cash(data.wallet):'HitPounds'}</b><button aria-label="Wróć" onClick={back}><X/></button></header>
      {<nav>{Object.entries(tabs).map(([id,label])=><button key={id} aria-pressed={tab===id} disabled={pending} onClick={()=>{ask(false);select(id)}}>{label}</button>)}</nav>}
      <article key={tab+'-'+s?.index+'-'+pending}>
      {pending?<p>Ładowanie…</p>:error?<><p>{error}</p><button onClick={()=>send('load')}>Odśwież</button></>:state&&<>
        {!s&&tab!=='history'&&(legacy?.match?<section>
          <h2>{name(legacy.event)}</h2><p>Dokończ rozpoczęty turniej przed debiutem w sezonie.</p>
          <button className="dtEnter" onClick={()=>play({match:legacy.match,player:legacy.rounds.at(-1).bracket[1],stage:stages[legacy.stage],event:legacy.event,name:name(legacy.event)})}>Wznów mecz</button>
          <button onClick={()=>confirm?send('withdraw'):ask(true)}>{confirm?'Potwierdź rezygnację':'Wycofaj się'}</button>
        </section>:<section data-event="world">
          <div className="dtVenue"><small>Tour Card · Debiut</small><h2>Droga na szczyt</h2><span>57 turniejów rankingowych</span></div>
          <p>Masz kartę zawodnika i 0 H£ w rankingu. Wygrywaj mecze, by dostać się na największe sceny. Twój portfel i zakupione lotki zostają.</p>
          <button className="dtEnter" onClick={()=>send('career')}>Rozpocznij karierę <ChevronRight/></button>
        </section>)}
        {tab==='ranking'&&s&&<Board s={s}/>}
        {tab==='calendar'&&s&&<Calendar s={s} advance={to=>send('advance',{to})} home={()=>select('tour')}/>}
        {tab==='tour'&&s&&<>
          <div className="dtRecord">
            <span>Sezon {s.year}<b>{s.index}/57</b></span>
            <span>Świat<b>#{me.rank} {!!move&&<em className={move>0?'up':'down'}>{move>0?'▲':'▼'}{Math.abs(move)}</em>}</b></span>
            <span>Order of Merit<b>{cash(me.money)}</b></span>
            <span>Tytuły<b>{year.filter(r=>!r.winner).length}</b></span>
          </div>
          <progress className="dtSeasonProgress" value={s.index} max={57}/>
          {e?<section data-event={e.art} className="dtNext">
            <div className="dtVenue">
              <small>{day(e)} · {e.size} zawodników</small>
              <h2>{e.name}</h2><b>{cash(e.prizes.at(-1))}</b><span>Za zwycięstwo</span>
            </div>
            <div className="dtPay">Poziom trudności<b>{levels[(run?run.match.level:data.level)||'real'].label}{run?.match.elite?' · TOP 15':''}</b></div>
            {run&&(run.match.level||'real')!==(data.level||'real')&&<p>Od kolejnego meczu · {levels[data.level||'real'].label}</p>}
            {run?<><div className="dtPay">{run.title}<b>{score(run)}</b></div>
              <h2>{player(0)} <em>vs</em> {player(run.opponent)}</h2>
              {!run.match.human.count&&<p>{run.match.opening?'Rywal rozpoczyna leg':run.match.computer.count?'Rywal rozpoczął leg serią za '+run.match.computer.total+' pkt.':'Rozpoczynasz leg'}</p>}
              <p>501 · {run.set?'Do '+run.target+' setów, set do '+run.set+' wygranych legów':'Do '+run.target+' wygranych legów'}{e.type==='gp'?' · Zacznij i zakończ dublem':''}</p>
            </>:<><h2>{access}</h2><p>{e.rule}</p></>}
            {!confirm?<><button className="dtEnter" onClick={()=>{if(!run)return send(absent?'skip':'start');const session=game(s);if(session.opener)enterArena?.();play(session)}}>
              {run?run.match.human.count?'Wznów leg':run.legCount?'Graj teraz':'Przed meczem':absent?'Symuluj turniej':'Losuj rywala'} <ChevronRight/></button>
              {!absent&&<button className="dtPass" onClick={()=>ask(true)}>{run?'Poddaj turniej':'Pomiń turniej'}</button>}</>:
              <><p>Rywalizacja potoczy się bez Ciebie. Nie można wrócić do tego turnieju.</p>
              <button onClick={()=>send(run?'concede':'skip')}>Potwierdź</button> <button onClick={()=>ask(false)}>Anuluj</button></>}
            {previous&&<div className="dtPay"><span>Ostatni mecz · {player(previous[0]||previous[1])}</span><b>{previous[0]?previous[3]:previous[2]} – {previous[0]?previous[2]:previous[3]}</b></div>}
            <Reports reports={run?.reports}/><Draw rounds={run?.rounds}/>
            <details><summary>Nagrody i format</summary><p>{e.rule}</p>
            {e.prizes.map((n,i)=><div className="dtPay" key={i}>{i===e.targets.length?'Mistrz':e.type==='uk'&&i<3?roundName(160-i*32):e.type==='slam'&&i===0?'3. w grupie':roundName(i===0?e.size:2**(e.targets.length-i))}<b>{cash(n)}</b></div>)}
            {e.type==='slam'&&<p>2. w grupie · 12 500 H£</p>}
            {e.type==='masters'&&<p>Eliminacje · TOP 64 / 32 / 16 · 750 / 1 000 / 2 500 H£</p>}
            </details>
          </section>:<section data-event="world"><div className="dtVenue"><small>Sezon {s.year}</small><h2>Meta sezonu</h2><b>{cash(year.reduce((a,r)=>a+r.prize,0))}</b></div>
            <p>Zaczynasz kolejny sezon z aktualnym rankingiem świata i ProTour.</p>
            <button className="dtEnter" onClick={()=>send('nextYear')}>Rozpocznij sezon {s.year+1}</button></section>}
          {s.index<56&&<button className="dtUpcoming" onClick={()=>select('calendar')}><span>Dalej · {day(schedule[s.index+1])}</span><b>{schedule[s.index+1].name}</b><ChevronRight size={16}/></button>}
          {last&&<section className="dtRecent"><small>Ostatni turniej · {schedule[last.i].name}</small>
            <h2>🏆 {player(last.winner)}</h2><div className="dtPay">{last.place}<b>+{cash(last.prize)}</b></div>
            <Reports reports={last.reports}/><Draw rounds={s.last}/></section>}
          {e&&!run&&<button className="dtPass" onClick={()=>select('calendar')}>Przewiń sezon w kalendarzu ›</button>}
          <p>Po każdym turnieju rywale otrzymują nagrody. Pominięcie zawodów też zmienia ranking. Postęp zapisuje się po pełnej serii lotek.</p>
        </>}
        {tab==='history'&&<>
          <h2>Wygrane łącznie · {cash(data.total)}</h2>
          {s?.archive.map(a=><details key={a.year}><summary>Sezon {a.year} · #{a.rank} · 🏆 {a.titles} · {cash(a.earned)}</summary>
            {a.year===s.year-1?s.results.slice(57-s.index,114-s.index).filter(r=>r.reports?.length).map(r=><section key={r.i}><small>{schedule[r.i].name}</small><Reports reports={r.reports}/></section>):<p>Starsze sezony zachowują tylko podsumowanie.</p>}
          </details>)}
          {year.slice().reverse().map(r=><section key={r.i}><small>{schedule[r.i].name} · #{r.rank}</small><div className="dtPay">{r.place}<b>{cash(r.prize)}</b></div><Reports reports={r.reports}/></section>)}
          {data.history.map((h,i)=><section key={i}><small>{h.week} · {name(h.event)}</small><div className="dtPay">{h.withdrawn?'Rezygnacja':stages[h.stage]}<b>{cash(h.prize)}</b></div></section>)}
          <button onClick={()=>send('top')}>Porównaj wygrane graczy Hitsteriady</button>
          {leaders&&<>
          <small>Porównanie karier solo · wygrane turniejowe</small>
          <nav><button aria-pressed={!all} onClick={()=>history(false)}>Order of Merit · {leaders?.season}</button><button aria-pressed={all} onClick={()=>history(true)}>Hall of Fame</button></nav>
          {!rows.length&&<p>Brak nagród w tej klasyfikacji.</p>}
          {rows.map((r,i)=><div className="dtPay" key={i}>{i+1}. {flag(r.country||'PL')} {r.name}{r.me?' (Ty)':''}<b>{cash(all?r.total:r.season)}</b></div>)}
          </>}</>}
      </>}
      </article>
    </section>
  </div>
}
