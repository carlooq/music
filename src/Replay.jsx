import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, Download, Pause, Play, RotateCcw, Volume2, VolumeX, X } from "lucide-react";
import { auth } from "./firebase-config.js";
import { getReplayPlaylist } from "./dailyPlaylist.js";
import { getStats, getReplayRanks } from "./stats.js";
import { annualCards } from "./advent/annual.js";
import "./replay.css";

const format = n => Number(n || 0).toLocaleString("pl-PL");
const pct = (n,total) => total ? Math.round((n||0)*100/total)+"%" : "—";
const colors = [
  ["#cfff49","#17102c","#ff609d"], ["#b195ff","#140e2e","#baff47"],
  ["#ff7151","#210e21","#fff1ac"], ["#3be5ce","#0c1839","#ffe04c"],
  ["#ffd65a","#1b1031","#ff6683"], ["#fa88cc","#230e31","#afffed"],
  ["#b8edff","#111235","#f77fa9"], ["#cfff49","#19102f","#ff73b6"]
];
function recap(s,name){
  const artists=Object.values(s.artists||{}).filter(a=>a?.name && a.correct>0)
    .sort((a,b)=>b.correct-a.correct || a.total-b.total).slice(0,5);
  const decades=Object.entries(s.decades||{}).filter(([,d])=>d?.total>0)
    .sort(([,a],[,b])=>b.correct-a.correct || a.total-b.total);
  const [era,best]=decades[0]||[];
  const decade=best?.correct ? era.replace(/^(\d{4})s$/,(_,n)=>n+"–"+(+n+9)) : "";
  const heard=new Set(s.heardSongs||[]).size, guessed=new Set(s.guessedSongs||[]).size;
  const collection=Object.values(s.cardCollection||{}).filter(n=>n>0).length;
  const mins=Math.floor((s.activePlaySeconds||0)/60);
  const duration=mins?format(mins):"< 1";
  const summary=[
    ["Rozegrane gry", format(s.gamesPlayed)],["Wygrane",format(s.gamesWon)],
    ["Rozpoznane utwory",format(guessed)],["Rekord serii",format(s.longestStreak)],
    ["Skuteczność kart",pct(s.cardsCorrect,s.cardsTotal)],["Różne karty",format(collection)]
  ];
  const cards=[
    {tag:"Cała historia konta",title:"Twój rytm.\nTwoja gra.",hero:name,art:"vinyl",
      note:"Przewińmy Twoją historię w Hitsteriadzie."},
    s.activePlaySeconds>0 && {tag:"Czas w grze",title:"Tyle minut\nw akcji.",hero:duration,art:"wave",
      note:mins>=60 ? "To "+format(Math.floor(mins/60))+" godz. i "+mins%60+" min aktywnej gry według licznika." : "Liczymy zarejestrowany czas aktywnej gry."},
    s.gamesPlayed>0 && {tag:"Przy stole",title:"Rozegrane\npartie",hero:format(s.gamesPlayed),art:"rings",
      note:"Wygrane: "+format(s.gamesWon)+" z "+format(s.gamesPlayed)+". To "+pct(s.gamesWon,s.gamesPlayed)+" rozegranych partii."},
    (heard||guessed)>0 && {tag:"Muzyczna pamięć",title:"Rozpoznane\nutwory",hero:format(guessed),art:"vinyl",
      note:"Tyle różnych piosenek udało Ci się rozpoznać. W historii odsłuchów masz "+format(heard)+" różnych utworów."},
    artists.length>0 && {tag:"Wykonawcy · top "+artists.length,title:"Tu najczęściej\ntrafiasz.",artists,
      note:"Liczba poprawnie ułożonych kart przy utworach danego wykonawcy."},
    decade && {tag:"Najwięcej trafień",title:"Twoja dekada",hero:decade,art:"rings",
      note:"Karty z tego okresu: "+best.correct+" trafień na "+best.total+" kart. Skuteczność: "+pct(best.correct,best.total)+"."},
    s.cardsTotal>0 && {tag:"Oś czasu",title:"Karta za kartą.",hero:pct(s.cardsCorrect,s.cardsTotal),art:"wave",
      note:"Poprawnie ułożone karty: "+format(s.cardsCorrect)+" z "+format(s.cardsTotal)+". Najdłuższa seria bez błędu: "+format(s.longestStreak)+"."},
    collection>0 && {tag:"Kolekcja",title:"Różne karty\nw Twoim zbiorze",hero:format(collection),art:"stack",
      note:"Karty diamentowe: "+format(s.cardsByRarity?.diamentowa)+". Duplikaty liczymy tylko raz."},
    {tag:"Cała historia konta",title:name,summary,star:artists[0]?.name,decade}
  ];
  return cards.map((c,i)=>c && {...c,palette:colors[i%colors.length]}).filter(Boolean);
}

function Art({type}){
  if(type==="wave")return <div aria-hidden className="rp-wave">{Array.from({length:35},(_,i)=>
    <i key={i} style={{height:(14+76*Math.abs(Math.sin(i*.39)*Math.cos(i*.11)))+"%",animationDelay:-i*.12+"s"}}/>)}</div>;
  if(type==="rings")return <div aria-hidden className="rp-rings">{Array.from({length:11},(_,i)=>
    <i key={i} style={{transform:"rotate("+i*14+"deg) translateX(17%)"}}/>)}</div>;
  if(type==="stack")return <div aria-hidden className="rp-stack">{[-2,-1,0,1,2].map(n=>
    <i key={n} style={{transform:"rotate("+n*14+"deg) translateX("+n*12+"%)"}}>✦</i>)}</div>;
  return <div aria-hidden className="rp-vinyl"><i>✦</i></div>;
}

// Draw locally so the player can save a poster without sending stats to a service.
function download(card){
  const canvas=document.createElement("canvas");
  canvas.width=1080;canvas.height=1920;
  const ctx=canvas.getContext("2d"),ink="#19102f",lime="#cfff49",pink="#ff73b6";
  function text(value,x,y,size,color,width=920){
    ctx.fillStyle=color;ctx.font="900 "+size+"px Arial,sans-serif";ctx.fillText(value,x,y,width);
  }
  ctx.fillStyle=lime;ctx.fillRect(0,0,1080,1920);
  for(let i=0;i<20;i++){
    ctx.strokeStyle=i===19?pink:ink;ctx.lineWidth=i===19?85:12;
    ctx.beginPath();ctx.arc(925,40,52+i*16,0,Math.PI*2);ctx.stroke();
  }
  text("HITSTERIADA",70,115,55,ink);text("REPLAY",62,268,146,ink,490);
  text(card.title,70,570,118,ink);
  ctx.fillStyle=ink;ctx.fillRect(0,670,1080,1250);
  card.summary.forEach(([key,value],i)=>{
    const x=70+(i%2)*484,y=842+Math.floor(i/2)*216;
    text(value,x,y,102,lime,435);text(key,x,y+59,38,"white",440);
  });
  if(card.star){text("NAJWIĘCEJ TRAFIEŃ",70,1475,34,pink);text(card.star,70,1560,78,"white");}
  if(card.decade)text("Moja dekada   "+card.decade,70,1700,58,lime);
  text(card.annual?card.tag.toUpperCase()+" · WESOŁYCH ŚWIĄT":"CAŁA HISTORIA KONTA",70,1850,34,"white");
  const link=document.createElement("a");
  link.download=card.annual?"Hitsteriada-Replay-2026.png":"Hitsteriada-Replay.png";link.href=canvas.toDataURL();link.click();
}

function music(){
  const ctx=new (window.AudioContext||window.webkitAudioContext)();
  ctx.resume().catch(()=>{});
  let beat=0,next=ctx.currentTime;
  const tune=[64,71,76,0,74,0,71,67,62,69,74,0,71,69,0,66];
  function schedule(){
    while(next<ctx.currentTime+.18){
      const notes=[tune[beat%16],beat%2===0?[40,36,43,38][Math.floor(beat/4)%4]:0];
      notes.forEach((note,i)=>{
        if(!note)return;
        const osc=ctx.createOscillator(),gain=ctx.createGain();
        osc.type=i?"sine":"triangle";
        osc.frequency.value=440*2**((note-69)/12);
        gain.gain.setValueAtTime(.0001,next);
        gain.gain.exponentialRampToValueAtTime(i ? .11 : .045,next+.016);
        gain.gain.exponentialRampToValueAtTime(.0001,next+.49);
        osc.connect(gain).connect(ctx.destination);osc.start(next);osc.stop(next+.5);
      });
      next+=.258;beat++;
    }
  }
  schedule();
  const id=setInterval(schedule,90);
  return {ctx,stop(){clearInterval(id);ctx.close().catch(()=>{});}};
}

export default function Replay(){
  const [open,setOpen]=useState(false);
  return <>
    <div><button type="button" className="rp-launch" onClick={()=>setOpen(true)}>
      <span><small>HITSTERIADA · PODGLĄD ADMINA</small><strong>Twój Replay</strong></span><i aria-hidden>✦</i><ArrowRight/>
    </button></div>
    {open && createPortal(<Story close={()=>setOpen(false)}/>,document.body)}
  </>;
}

export function ChristmasReplay({close}){
  return createPortal(<Story annual close={close}/>, document.body);
}

function Story({close,annual=false}){
  const dialog=useRef(null),touch=useRef(),audio=useRef(),progress=useRef();
  const [cards,setCards]=useState([]),[index,setIndex]=useState(0),[paused,setPaused]=useState(false);
  const [sound,setSound]=useState(false),[error,setError]=useState("");
  const card=cards[index],last=index===cards.length-1;
  useEffect(()=>{
    const modal=dialog.current;
    modal.showModal();
    let active=true;
    const user=auth.currentUser;
    if(!user || user.isAnonymous)setError("Zaloguj się na konto gracza, żeby zobaczyć podsumowanie.");
    else getStats(user.uid).then(async data=>{
      if(!active || user.uid!==auth.currentUser?.uid)return;
      if(!data)throw Error();
      const items=recap(data,data.username||user.displayName||"Gracz");
      if(annual) {
        const [ranks,playlist]=await Promise.all([
          getReplayRanks(user.uid,data).catch(()=>null),
          getReplayPlaylist(user.uid).catch(()=>null)
        ]);
        if(!active || user.uid!==auth.currentUser?.uid)return;
        setCards(annualCards(data,user,{ranks,playlist},items));
      }
      else if(items.length<=2)setError("Po pierwszej rozgrywce pojawi się tu Twoje podsumowanie.");
      else setCards(items);
    }).catch(()=>{if(active)setError("Nie udało się pobrać statystyk. Zamknij podgląd i spróbuj ponownie.");});
    const unsubscribe=auth.onAuthStateChanged(u=>{if(active && u?.uid!==user?.uid)close();});
    const visibility=()=>{if(document.hidden)setPaused(true);};
    document.addEventListener("visibilitychange",visibility);
    return ()=>{active=false;unsubscribe();modal.close();audio.current?.stop();document.removeEventListener("visibilitychange",visibility);};
  },[]);
  useEffect(()=>{
    if(!card||last||paused)return;
    const bar=progress.current, duration=card.artists||card.records?10500:7900;
    let frame,start=performance.now()-Number(bar.dataset.elapsed||0);
    function tick(now){
      const elapsed=Math.max(0,now-start);
      bar.dataset.elapsed=elapsed;
      bar.style.transform="scaleX("+Math.min(1,elapsed/duration)+")";
      if(elapsed>=duration)setIndex(i=>Math.min(i+1,cards.length-1));
      else frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[index,paused,cards]);
  useEffect(()=>{
    const ctx=audio.current?.ctx;
    if(ctx)(paused?ctx.suspend():ctx.resume()).catch(()=>{});
  },[paused]);
  function toggle(){
    if(audio.current){audio.current.stop();audio.current=null;setSound(false);}
    else try{audio.current=music();setSound(true);if(paused)setPaused(false);}catch{setSound(false);}
  }
  function move(dir){setIndex(i=>Math.max(0,Math.min(cards.length-1,i+dir)));}
  function key(e){
    e.stopPropagation();
    if(e.key==="ArrowRight")move(1);
    if(e.key==="ArrowLeft")move(-1);
  }
  const [bg,ink,accent]=card?.palette||colors[0];
  return <dialog ref={dialog} className={annual?"rp-dialog rp-annual":"rp-dialog"} aria-label="Hitsteriada Replay" onCancel={close} onKeyDown={key}
    style={{"--paper":bg,"--ink":ink,"--pop":accent}}>
    <div className="rp-frame">
      <div className="rp-progress">{cards.map((item,i)=><i key={i}>{index===i&&!last?<b ref={progress}/>:i<=index?<span/>:null}</i>)}</div>
      <header><strong>HITSTERIADA <em>REPLAY</em></strong>
        <button aria-label="Muzyka" aria-pressed={sound} onClick={toggle}>{sound?<Volume2/>:<VolumeX/>}</button>
        {!last&&card&&<button aria-label={paused?"Wznów":"Pauza"} onClick={()=>setPaused(!paused)}>{paused?<Play/>:<Pause/>}</button>}
        <button aria-label="Zamknij" onClick={close}><X/></button>
      </header>
      {!card?<p role="status">{error||"Pobieram Twoje statystyki…"}</p>:
      <div className="rp-body" aria-live="polite" onPointerDown={e=>{touch.current=e.clientX;e.currentTarget.setPointerCapture(e.pointerId);}}
        onPointerUp={e=>{
          if(touch.current==null)return;
          const dx=e.clientX-touch.current;touch.current=null;
          const box=e.currentTarget.getBoundingClientRect();
          if(Math.abs(dx)>30)move(dx<0?1:-1);
          else move(e.clientX-box.left<box.width*.35?-1:1);
        }}>
        <article key={index} className={last?"rp-summary":""}>
          <small>{card.tag}</small>
          <h2>{card.title}</h2>
          {card.art&&<><div className="rp-art"><Art type={card.art}/></div>
            <strong className="rp-hero" style={{fontSize:(index===0?"clamp(24px, 8cqw, 44px)":card.hero.length>6?"13cqw":"20cqw")}}>{card.hero}</strong></>}
          {card.records&&<ol className="rp-records">{card.records.map(([name,value,place],i)=>
            <li key={name} style={{animationDelay:i*.09+"s"}}>
              {place!==undefined&&<b className="rp-place" aria-label={place ? "Miejsce "+place : "Brak pozycji"}>{place ? "#"+place : "—"}</b>}
              <span>{name}</span><strong>{value}</strong>
            </li>)}</ol>}
          {card.artists&&<ol>{card.artists.map((a,i)=><li key={i} style={{animationDelay:i*.09+"s"}}>
            <b>0{i+1}</b><span>{a.name}</span><strong>{format(a.correct)}</strong></li>)}</ol>}
          {card.summary&&<><div className="rp-grid">{card.summary.map(([k,v])=><div key={k}><b>{v}</b>{k}</div>)}</div>
            {card.star&&<p>Najwięcej trafień <b>{card.star}</b></p>}
            {card.decade&&<p>Twoja dekada <b>{card.decade}</b></p>}</>}
          {card.note&&<p>{card.note}</p>}
        </article>
      </div>}
      {card&&<footer>
        <button disabled={!index} aria-label="Wstecz" onClick={()=>move(-1)}><ArrowLeft/></button>
        {last?<button className="rp-save" onClick={()=>download(card)}><Download size={18}/> Zapisz kartę</button>:
        <span>{index===0?"Przesuń lub stuknij":(index+1)+" / "+cards.length}</span>}
        {last?<button aria-label="Od początku" onClick={()=>{setIndex(0);setPaused(false);}}><RotateCcw/></button>:
          <button aria-label="Dalej" onClick={()=>move(1)}><ArrowRight/></button>}
      </footer>}
    </div>
  </dialog>;
}
