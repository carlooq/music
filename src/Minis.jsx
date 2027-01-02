import Pinball,{Poster} from "./pinball/Pinball.jsx";
import {conflict,deduce,timeBonus,timeTiers} from "../server/stars/logic.js";
import React,{useEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {Star,Heart,ChevronLeft,Trophy,X} from "lucide-react";
import {auth} from "./firebase-config.js";
import "./minis.css";

const DartsProfiles=React.lazy(()=>import('./darts/Darts.jsx').then(m=>({default:m.GuestProfiles})))
const GuestDarts=React.lazy(()=>import('./darts/Darts.jsx').then(m=>({default:m.GuestDarts})))
const colors=["#69daf2","#ff9bb7","#b694ff","#ffe284","#70dfaa","#ffab72","#92afff","#e77fd7","#c3e879","#6fb5ab","#ef8580","#d2c2af"];
const tiers=["Łatwy","Średni","Trudny","Ekspert"];
const clock=ms=>Math.floor(ms/60000)+":"+String(Math.floor(ms/1000)%60).padStart(2,"0");
// Round down until the first exclusive cutoff, then up for inclusive cutoffs.
const boardClock=(ms,level)=>clock(ms<timeTiers(level)[0].limit?ms:Math.ceil(ms/1000)*1000);
function Timer({game,offset,board=false}){
  const [now,set]=useState(Date.now);
  useEffect(()=>{const id=setInterval(()=>set(Date.now()),500);return ()=>clearInterval(id)},[]);
  const elapsed=Math.max(0,now+offset-game.since);
  if(board)return <div className="msSpeed">Plansza {boardClock(elapsed,game.level)}<br/><strong>+{timeBonus(elapsed,game.level)} pkt</strong></div>;
  return clock(game.elapsed+elapsed);
}
function TimeRules({level}){
  return <section className="msTimeRules">
    <strong>Premia za czas na jednej planszy</strong>
    {(level===undefined?[0,10]:[level]).map(i=><React.Fragment key={i}>
      <p>Plansze {i<10?"1–10":"11–20"}</p>
      {timeTiers(i).map(t=><div key={t.points}><span>{t.label}</span><b>+{t.points} pkt</b></div>)}
    </React.Fragment>)}
    <p>Każda plansza ma własny licznik. Czas biegnie też po wyjściu z gry.</p>
  </section>;
}
function Rules(){
  return <section className="msRules">
    <h3>Zasady gry</h3>
    <p>Umieść gwiazdki na planszy zgodnie z czterema zasadami.</p>
    <ol>
      <li>W każdym <b>kolorowym obszarze</b> musi być dokładnie jedna gwiazdka.</li>
      <li>W każdym <b>wierszu</b> i każdej <b>kolumnie</b> musi być dokładnie jedna gwiazdka.</li>
      <li>Gwiazdki <b>nie mogą się stykać</b> ani bokami, ani po skosie.</li>
      <li>Wybierz <b>Pola X</b>, żeby zaznaczyć miejsca, które wykluczasz. Za X nie tracisz życia.</li>
    </ol>
    <p>Znajdź wszystkie gwiazdki i rozwiąż planszę! ⭐</p>
  </section>;
}
function Grid({game:g,mark,send,busy,miss,children}){
  const rules=useRef(null);
  const n=Math.sqrt(g.grid.length);
  // Pencil marks are private scratch notes. They never affect a ranked move.
  const key="starNotes:"+auth.currentUser.uid;
  const [notes,setNotes]=useState(()=>{
    try{
      const cached=JSON.parse(localStorage.getItem(key));
      return (cached?.grid===g.grid || (!cached?.grid&&!g.replaced)) && cached?.since===g.since && Array.isArray(cached.notes)?cached.notes:[];
    }catch{return []}
  });
  function save(next){
    setNotes(next);
    try{localStorage.setItem(key,JSON.stringify({since:g.since,grid:g.grid,notes:next}))}catch{}
  }
  function tap(i){
    if(mark){
      if(!g.stars.includes(i))save(notes.includes(i)?notes.filter(j=>i!==j):[...notes,i]);
      return;
    }
    if(notes.includes(i))save(notes.filter(j=>i!==j));
    send("star",i);
  }
  const [message,setMessage]=useState("");
  const numbers=Array.from({length:n},(_,i)=>i);
  function indices(i){
    return [Math.floor(i/n),i%n,g.grid.charCodeAt(i)-65];
  }
  const counts=[0,1,2].map((_,k)=>numbers.map(j=>g.stars.filter(i=>indices(i)[k]===j).length));
  const names=["Wiersz","Kolumna","Region"];
  function counter(k,i){
    const value=counts[k][i],id=k===2?String.fromCharCode(65+i):i+1;
    return <span key={i} className={value?"done":""} aria-label={names[k]+" "+id+", "+value+"/1"}
      style={k===2?{background:colors[i]}:undefined}>{k===2&&<b>{id} </b>}{value}/1</span>
  }
  function check(){
    for(const a of g.stars)for(const b of g.stars){
      if(a!==b&&conflict(g.grid,a,b))return setMessage(conflict(g.grid,a,b));
    }
    const free=Array.from(g.grid,(_,i)=>i).filter(i=>!notes.includes(i)&&!g.stars.some(j=>conflict(g.grid,i,j)));
    for(let k=0;k<3;k++)for(const j of numbers){
      if(!counts[k][j]&&!free.some(i=>indices(i)[k]===j)){
        const id=k===2?String.fromCharCode(65+j):j+1;
        return setMessage(names[k]+" "+id+" nie ma wolnego pola. Sprawdź gwiazdki i znaki X.");
      }
    }
    const proof=deduce(g.grid);
    if(g.stars.some(i=>!proof.stars.includes(i)))return setMessage("Gwiazdki nie stykają się, ale ten układ uniemożliwia ukończenie planszy.");
    if(notes.some(i=>proof.stars.includes(i)))return setMessage("Znaki X wykluczają potrzebne pole. Sprawdź swoje oznaczenia.");
    setMessage("Brak sprzeczności. Możesz grać dalej.");
  }
  return <>
    <div className="msBoard" style={{"--n":n}}>
      <div className="msCols">{numbers.map(i=>counter(1,i))}</div>
      <div className="msRows">{numbers.map(i=>counter(0,i))}</div>
      <div className="msGrid">
        {[...g.grid].map((c,i)=>{
          const star=g.stars.includes(i),cross=notes.includes(i);
          const r=Math.floor(i/n),col=i%n;
          return <button key={i} style={{background:colors[c.charCodeAt(0)-65],borderTopWidth:r&&g.grid[i-n]!==c?3:1,borderLeftWidth:col&&g.grid[i-1]!==c?3:1}}
            aria-label={`Rząd ${r+1}, kolumna ${col+1}, obszar ${c} ${star?"gwiazda":cross?"X":""}`}
            className={miss===i?"miss":""} disabled={busy}
            onClick={()=>{setMessage("");tap(i)}}>
            {g.grid.indexOf(c)===i&&<i aria-hidden="true">{c}</i>}
            {star?<Star fill="currentColor"/>:cross?<X/>:null}
          </button>
        })}
      </div>
    </div>
    <div className="msRegions" style={{"--cols":n===6?6:n/2}}>{numbers.map(i=>counter(2,i))}</div>
    {children}
    <div className="msActions">
      <button className="msCheck" disabled={busy} onClick={check}>Sprawdź planszę</button>
      <button aria-haspopup="dialog" onClick={()=>rules.current.showModal()}>Zasady</button>
    </div>
    <dialog className="msCard msHelp" ref={rules} aria-label="Zasady gry" onCancel={e=>e.stopPropagation()}>
      <Rules/>
      <TimeRules level={g.level}/>
      <button className="cta" onClick={()=>rules.current.close()}>Wróć do planszy</button>
    </dialog>
    {message&&<p role="status" className="msNote msFeedback" onClick={()=>setMessage("")}>{message}</p>}
  </>;
}
function Ranking({rows}){
  return <section className="msCard"><h2>Konstelacje · TOP 10</h2>
    <p>Liczy się rekord, przy remisie krótszy czas. Suma obejmuje wszystkie zakończone gry.</p>
    {!rows.length && <p>Jeszcze nikt nie zakończył gry.</p>}
    {rows.map((r,i)=><div className="msRank" key={i}><strong>#{i+1}</strong><div><b>{r.name}</b>
      <p>{r.completed}/20 · {clock(r.time)} · {new Date(r.date).toLocaleDateString("pl-PL",{timeZone:"Europe/Warsaw"})}</p></div>
      <div><b>{r.points} pkt</b><p>Σ {r.total} pkt</p></div></div>)}
  </section>
}

export default function Minis({legacy,user,onClose}){
  const [open,setOpen]=useState(!legacy);
  const [choice,choose]=useState(null);
  const [page,setPage]=useState("home"),[data,setData]=useState(null),[rows,setRows]=useState([]);
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[mark,setMark]=useState(false),[miss,setMiss]=useState(null);
  const lock=useRef(false),dialog=useRef(),timer=useRef();
  const g=data?.game,active=g&&!g.end;
  async function send(action,cell){
    if(lock.current)return;
    lock.current=true;setBusy(true);setError("");setMiss(null);
    try{
      const token=await auth.currentUser.getIdToken();
      const res=await fetch("/api/stars",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},
        body:JSON.stringify({action,cell,version:g?.version??0}),signal:AbortSignal.timeout?.(16000)});
      if(!res.ok&&res.status!==409)throw Error();
      const next=await res.json();
      if(action==="top"){setRows(next.rows);setPage("top");return}
      setData({...next,offset:next.now-Date.now()});
      if(action!=="load")setPage("play");
      if(["start","next","load"].includes(action))setMark(false);
      if(action==="star" && res.ok && next.game?.wrong!=null){
        clearTimeout(timer.current);setMiss(next.game.wrong);
        timer.current=setTimeout(()=>setMiss(null),2000);
      }
    }catch{setError("Nie udało się potwierdzić stanu gry. Wczytaj zapis przed kolejnym ruchem.")}
    finally{lock.current=false;setBusy(false)}
  }
  useEffect(()=>{
    if(!open)return;
    const d=dialog.current;
    d.showModal();
    const old=document.body.style.overflow;
    document.body.style.overflow="hidden";
    choose(null);
    return ()=>{clearTimeout(timer.current);d.close();document.body.style.overflow=old};
  },[open]);
  function back(){
    if(busy)return;
    if(page!=="home"){setPage("home");return}
    if(choice){choose(null);return}
    if(legacy)setOpen(false);else onClose();
  }
  if(!open)return <button className="msLaunch" disabled={!user} onClick={()=>setOpen(true)}>★ MINIGRY</button>;
  const playing=page==="play"&&g?.phase==="playing";
  return createPortal(<dialog ref={dialog} className="ms" onCancel={e=>{e.preventDefault();if(choice!=="pin")back()}}>
    {choice==="profiles"?<React.Suspense fallback={<p>Ładowanie profili…</p>}><DartsProfiles close={()=>choose(null)}/></React.Suspense>:choice==="darts"?<React.Suspense fallback={<p>Ładowanie tarczy…</p>}><GuestDarts close={()=>choose(null)}/></React.Suspense>:choice==="pin"?<Pinball dialog={dialog} close={()=>choose(null)}/>:!choice?<main>
      <header><button aria-label="Wróć" onClick={back}><ChevronLeft/></button><h1>Minigry</h1><Trophy color="#ffd04f"/></header>
      <button className="pbSelect" onClick={()=>choose("pin")}>
        <Poster/><div><small>NOWOŚĆ · ARCADE</small><h2>Rockstar Pinball</h2><p>3 kulki · 6 misji · TOP 10</p></div><b>→</b>
      </button>
      <button className="pbSelect" onClick={()=>{choose("stars");send("load")}}>
        <div className="msArt" aria-hidden="true">{[0,0,4,4,0,0,0,4,1,1,4,4,1,3,3,4].map((c,i)=><i key={i} style={{background:colors[c]}}>{[1,7,8,14].includes(i)&&<Star fill="currentColor"/>}</i>)}</div>
        <div><small>LOGICZNE</small><h2>Konstelacje</h2><p>20 plansz · 5 żyć · TOP 10</p></div><b>→</b>
      </button>
      <button className="pbSelect" onClick={()=>choose("darts")}>
        <span style={{fontSize:42}}>🎯</span><div><small>POJEDYNEK ONLINE</small><h2>Darts</h2><p>Dołącz kodem · 501</p></div><b>→</b>
      </button>
      <button className="pbSelect" onClick={()=>choose("profiles")}><Trophy color="#ffdb75" size={38}/><div><small>HITSTERIADA DARTS</small><h2>Profile graczy</h2><p>Rekordy · Odznaki · Puchary</p></div><b>→</b></button>
    </main>:
    <main className={playing?"msPlaying":""}>
      <header><button aria-label="Wróć" onClick={back}><ChevronLeft/></button>
        <h1>{page==="home"?"Minigry":page==="top"?"Ranking":"Konstelacje"}</h1>
        {page==="play"&&g?<div className="msLives" key={g.lives} aria-label={g.lives+" żyć"}>{[1,2,3,4,5].map(i=><Heart key={i} size={19} fill={i<=g.lives?"#ff3859":"none"} color={i<=g.lives?"#ff3859":"#656681"}/>)}</div>:<Trophy color="#ffd04f"/>}
      </header>
      {error?<section className="msCard" role="alert">{error}<button className="cta" disabled={busy} onClick={()=>send("load")}>Wczytaj zapis</button></section>:
      !data?<p>Wczytuję zapis…</p>:page==="top"?<Ranking rows={rows}/>:page==="home"?<>
        <section className="msCard">
          <div className="msArt" aria-hidden="true">{[0,0,4,4,0,0,0,4,1,1,4,4,1,3,3,4].map((c,i)=><i key={i} style={{background:colors[c]}}>{[1,7,8,14].includes(i)&&<Star fill="currentColor"/>}</i>)}</div>
          <small>LOGICZNE · 20 PLANSZ</small>
          <h2>Konstelacje</h2>
          <Rules/>
          <p>Masz <b>5 żyć na całą grę</b>. Życie tracisz tylko za konflikt z inną gwiazdką. Możesz usunąć gwiazdkę, dotykając jej ponownie.</p>
          {!data.ranked&&<p className="msNote">Trening · postęp zapisujemy poza rankingiem.</p>}
          {data.best&&<p>Twój rekord · <b>{data.best.points} pkt</b> · {data.best.completed}/20 · {clock(data.best.time)}</p>}
          <button className="cta" disabled={busy} onClick={()=>active?setPage("play"):send("start")}>{active?"Kontynuuj · "+(g.level+1)+"/20":"Rozpocznij grę"}</button>
          {data.ranked&&<button className="secondary" disabled={busy} onClick={()=>send("top")}><Trophy size={18}/> Ranking TOP 10</button>}
        </section>
        <details className="msCard"><summary>Poziomy i punktacja</summary>
          {tiers.map((t,i)=><p key={t}>{5*i+1}-{5*i+5} · {t} · {6+i*2} × {6+i*2} · {[100,150,200,300][i]} pkt</p>)}
          <TimeRules/>
          <p>Za planszę bez błędu +50 pkt. Za ukończenie całości +500 pkt oraz 100 pkt za każde zachowane życie.</p>
        </details>
      </>:playing?<>
        <div className="msBar"><strong>{tiers[Math.floor(g.level/5)]} · {g.level+1}/20</strong><span><Timer game={g} offset={data.offset}/></span><b>{g.points} pkt</b></div>
        <div className="msProgress">{Array.from({length:20},(_,i)=><i key={i} className={i<=g.level?"on":""}/>)}</div>
        <Grid key={g.since} game={g} mark={mark} busy={busy} send={send} miss={miss}>
        <div className="msTools">
          <button aria-pressed={!mark} onClick={()=>setMark(false)}><Star size={18} fill="currentColor"/> Gwiazda</button>
          <button aria-pressed={mark} onClick={()=>setMark(true)}><X size={21}/> Pola X</button>
          <Timer game={g} offset={data.offset} board/>
        </div>
        </Grid>
        <p role="status" className={miss!==null?"msBad msFeedback":""}>{busy?"Sprawdzam ruch…":miss!==null?g.error+" −1 życie":g.replaced?"Układ planszy został zmieniony. Zachowujesz wynik i ukończone etapy.":mark?"Zaznaczaj lub usuwaj X bez utraty życia.":g.stars.length+"/"+Math.sqrt(g.grid.length)+" gwiazdek · po jednej na rząd, kolumnę i kolor. Bez stykania po skosie."}</p>
      </>:g&&<section className="msCard">
        <small>{g.phase==="lost"?"Ostatnie życie stracone":g.phase==="won"?"20/20 · Komplet gwiazd!":"Plansza "+(g.level+1)+" z 20"}</small>
        <h2>{g.phase==="lost"?"Koniec gry":g.phase==="won"?"Brawo!":"Ułożone!"}</h2>
        {g.error&&<p className="msBad">{g.error}</p>}
        <strong>{g.points} pkt · {clock(g.elapsed)}</strong>
        {g.phase==="lost"?<p>Ukończone plansze · {g.level}/20</p>:<p>Plansza +{g.bonus.base} · czas {g.bonus.duration!=null?boardClock(g.bonus.duration,g.level)+" ":""}+{g.bonus.speed} · bez błędów +{g.bonus.clean}</p>}
        {g.phase==="won"&&<p>Finał +500 · zachowane życia +{g.bonus.life}</p>}
        <button className="cta" disabled={busy} onClick={()=>send(active?"next":"start")}>{active?"Następna plansza":"Nowa gra"}</button>
        {data.ranked&&g.end&&<button className="secondary" disabled={busy} onClick={()=>send("top")}>Ranking TOP 10</button>}
      </section>}
    </main>}
  </dialog>,document.body)
}
