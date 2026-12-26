import React,{useEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {Star,Heart,Lightbulb,ChevronLeft,Trophy,X} from "lucide-react";
import {auth} from "./firebase-config.js";
import "./minis.css";

const colors=["#69daf2","#ff9bb7","#b694ff","#ffe284","#70dfaa","#ffab72","#92afff","#e77fd7","#c3e879","#6fb5ab","#ef8580","#d2c2af"];
const tiers=["Łatwy","Średni","Trudny","Ekspert"];
const clock=ms=>Math.floor(ms/60000)+":"+String(Math.floor(ms/1000)%60).padStart(2,"0");
function Timer({game,offset}){
  const [now,set]=useState(Date.now);
  useEffect(()=>{const id=setInterval(()=>set(Date.now()),500);return ()=>clearInterval(id)},[]);
  return clock(game.elapsed+Math.max(0,now+offset-game.since));
}
function Grid({game:g,mark,send,busy,miss}){
  const n=Math.sqrt(g.grid.length);
  // Pencil marks are private scratch notes. They never affect a ranked move.
  const key="starNotes:"+auth.currentUser.uid;
  const [notes,setNotes]=useState(()=>{
    try{
      const cached=JSON.parse(localStorage.getItem(key));
      return cached?.since===g.since && Array.isArray(cached.notes)?cached.notes:[];
    }catch{return []}
  });
  function save(next){
    setNotes(next);
    try{localStorage.setItem(key,JSON.stringify({since:g.since,notes:next}))}catch{}
  }
  useEffect(()=>{
    if(notes.includes(g.hint))save(notes.filter(i=>i!==g.hint));
  },[g.hint]);
  function tap(i){
    if(mark){
      if(!g.stars.includes(i))save(notes.includes(i)?notes.filter(j=>i!==j):[...notes,i]);
      return;
    }
    if(notes.includes(i))save(notes.filter(j=>i!==j));
    send("star",i);
  }
  return <div className="msGrid" style={{"--n":n}}>
    {[...g.grid].map((c,i)=>{
      const star=g.stars.includes(i),cross=notes.includes(i),hint=g.hint===i&&!star;
      const r=Math.floor(i/n),col=i%n;
      return <button key={i} style={{background:colors[c.charCodeAt(0)-65],borderTopWidth:r&&g.grid[i-n]!==c?3:1,borderLeftWidth:col&&g.grid[i-1]!==c?3:1}}
        aria-label={`Rząd ${r+1}, kolumna ${col+1}, obszar ${c} ${star?"gwiazda":cross?"X":hint?"podpowiedź":""}`}
        className={miss===i?"miss":hint?"hint":""} disabled={busy}
        onClick={()=>tap(i)}>
        {star?<Star fill="currentColor"/>:cross?<X/>:hint?<Star/>:null}
      </button>
    })}
  </div>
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
      if(["start","next","hint","load"].includes(action))setMark(false);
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
    send("load");
    return ()=>{clearTimeout(timer.current);d.close();document.body.style.overflow=old};
  },[open]);
  function back(){
    if(busy)return;
    if(page!=="home"){setPage("home");return}
    if(legacy)setOpen(false);else onClose();
  }
  if(!open)return <button className="msLaunch" disabled={!user} onClick={()=>setOpen(true)}>★ MINIGRY</button>;
  const playing=page==="play"&&g?.phase==="playing";
  return createPortal(<dialog ref={dialog} className="ms" onCancel={e=>{e.preventDefault();back()}}>
    <main>
      <header><button aria-label="Wróć" onClick={back}><ChevronLeft/></button>
        <h1>{page==="home"?"Minigry":page==="top"?"Ranking":"Konstelacje"}</h1>
        {page==="play"&&g?<div className="msLives" key={g.lives} aria-label={g.lives+" żyć"}>{[1,2,3].map(i=><Heart key={i} size={19} fill={i<=g.lives?"#ff3859":"none"} color={i<=g.lives?"#ff3859":"#656681"}/>)}</div>:<Trophy color="#ffd04f"/>}
      </header>
      {error?<section className="msCard" role="alert">{error}<button className="cta" disabled={busy} onClick={()=>send("load")}>Wczytaj zapis</button></section>:
      !data?<p>Wczytuję zapis…</p>:page==="top"?<Ranking rows={rows}/>:page==="home"?<>
        <section className="msCard">
          <div className="msArt" aria-hidden="true">{[0,0,2,4,0,2,2,4,1,1,4,4,1,3,3,4].map((c,i)=><i key={i} style={{background:colors[c]}}>{[1,7,8,14].includes(i)&&<Star fill="currentColor"/>}</i>)}</div>
          <small>LOGICZNE · 20 PLANSZ</small>
          <h2>Konstelacje</h2>
          <p>Umieść po jednej gwiazdce w każdym rzędzie, kolumnie i kolorowym obszarze. Gwiazdki nie mogą się stykać, nawet po skosie.</p>
          <p>Masz <b>3 życia na całą grę</b>. Każda gwiazdka poza rozwiązaniem kosztuje życie. Zaznaczaj wykluczone pola znakiem X bez ryzyka.</p>
          {!data.ranked&&<p className="msNote">Trening · postęp zapisujemy poza rankingiem.</p>}
          {data.best&&<p>Twój rekord · <b>{data.best.points} pkt</b> · {data.best.completed}/20 · {clock(data.best.time)}</p>}
          <button className="cta" disabled={busy} onClick={()=>active?setPage("play"):send("start")}>{active?"Kontynuuj · "+(g.level+1)+"/20":"Rozpocznij grę"}</button>
          {data.ranked&&<button className="secondary" disabled={busy} onClick={()=>send("top")}><Trophy size={18}/> Ranking TOP 10</button>}
        </section>
        <details className="msCard"><summary>Poziomy i punktacja</summary>
          {tiers.map((t,i)=><p key={t}>{5*i+1}-{5*i+5} · {t} · {6+i*2} × {6+i*2} · {[100,150,200,300][i]} pkt</p>)}
          <p>Bez błędu +50 pkt. Za szybkość do 50 pkt, o punkt mniej co 1, 2, 3 lub 4 sekundy zależnie od poziomu. Czas na rozpoczętej planszy biegnie również po wyjściu.</p>
          <p>Podpowiedź kosztuje 50 pkt, również na pierwszej planszy. Za ukończenie całości +500 pkt oraz 100, 300 lub 500 pkt za 1, 2 lub 3 życia.</p>
        </details>
      </>:playing?<>
        <div className="msBar"><strong>{tiers[Math.floor(g.level/5)]} · {g.level+1}/20</strong><span><Timer game={g} offset={data.offset}/></span><b>{g.points} pkt</b></div>
        <div className="msProgress">{Array.from({length:20},(_,i)=><i key={i} className={i<=g.level?"on":""}/>)}</div>
        <Grid key={g.since} game={g} mark={mark} busy={busy} send={send} miss={miss}/>
        <div className="msTools">
          <button aria-pressed={!mark} onClick={()=>setMark(false)}><Star size={18} fill="currentColor"/> Gwiazda</button>
          <button aria-pressed={mark} onClick={()=>setMark(true)}><X size={21}/> Pola X</button>
          <button disabled={busy||g.hint!==null} onClick={()=>{if(window.confirm("Czy na pewno chcesz użyć podpowiedzi? Koszt: 50 punktów"))send("hint")}}><Lightbulb size={18}/>{g.hint!==null?"Użyta":"−50 pkt"}</button>
        </div>
        <p role="status" className={miss!==null?"msBad":""}>{busy?"Sprawdzam ruch…":miss!==null?"Błędne pole! Tracisz jedno życie.":mark?"Zaznaczaj lub usuwaj X bez utraty życia.":g.hint!==null&&!g.stars.includes(g.hint)?"−50 pkt · Obrys wskazuje właściwe pole.":"Dotknij pola, aby dodać lub usunąć gwiazdkę."}</p>
        <p>{g.stars.length}/{Math.sqrt(g.grid.length)} gwiazdek · po jednej na rząd, kolumnę i kolor. Bez stykania po skosie.</p>
      </>:g&&<section className="msCard">
        <small>{g.phase==="lost"?"Ostatnie życie stracone":g.phase==="won"?"20/20 · Komplet gwiazd!":"Plansza "+(g.level+1)+" z 20"}</small>
        <h2>{g.phase==="lost"?"Koniec gry":g.phase==="won"?"Brawo!":"Ułożone!"}</h2>
        <strong>{g.points} pkt · {clock(g.elapsed)}</strong>
        {g.phase==="lost"?<p>Ukończone plansze · {g.level}/20</p>:<p>Plansza +{g.bonus.base} · czas +{g.bonus.speed} · bez błędów +{g.bonus.clean}{g.hint!==null?" · podpowiedź −50":""}</p>}
        {g.phase==="won"&&<p>Finał +500 · zachowane życia +{g.bonus.life}</p>}
        <button className="cta" disabled={busy} onClick={()=>send(active?"next":"start")}>{active?"Następna plansza":"Nowa gra"}</button>
        {data.ranked&&g.end&&<button className="secondary" disabled={busy} onClick={()=>send("top")}>Ranking TOP 10</button>}
      </section>}
    </main>
  </dialog>,document.body)
}
