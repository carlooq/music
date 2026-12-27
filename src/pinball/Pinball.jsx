import React,{useEffect,useRef,useState} from "react";
import {Maximize,Minimize,ChevronLeft,Pause,Trophy,Volume2,VolumeX} from "lucide-react";
import {auth} from "../firebase-config.js";
import {create,step,HZ,LIMIT,missions,rank,ranks} from "./physics.js";
import {table} from "./table.js";
import "./pinball.css";

const fmt=n=>n.toLocaleString("pl-PL");
async function request(action,inputs){
  const token=await auth.currentUser.getIdToken();
  const response=await fetch("/api/stars",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},
    body:JSON.stringify({game:"pinball",action,inputs}),signal:AbortSignal.timeout?.(20000)});
  if(!response.ok)throw Error();
  return response.json();
}
export function Poster(){
  const ref=useRef();
  useEffect(()=>{table(ref.current).draw(create())},[]);
  return <div className="pbPoster"><canvas ref={ref} aria-hidden="true"/></div>;
}
function info(g){
  return {score:g.points,balls:g.balls.length+g.reserve,m:g.mission,val:g.progress,level:rank(g),ready:!g.balls.length,
    tilt:g.tilt>g.tick,heat:g.heat,seconds:Math.ceil((LIMIT-g.tick)/HZ),count:g.deadline?Math.ceil((g.deadline-g.tick)/HZ):0};
}
function sound(ctx,freq){
  if(!ctx)return;
  const tone=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime;
  tone.type="triangle";tone.frequency.value=freq;tone.frequency.exponentialRampToValueAtTime(freq*.35,now+.095);
  gain.gain.value=.15;gain.gain.exponentialRampToValueAtTime(.001,now+.12);
  tone.connect(gain);gain.connect(ctx.destination);tone.start();tone.stop(now+.13);
}
function Round({finish,leave,pause,paused}){
  const canvas=useRef(),press=useRef(new Map()),audio=useRef(),muted=useRef(false);
  const [quiet,setQuiet]=useState(false),[hud,setHud]=useState(()=>info(create()));
  const root=useRef();
  const [full,setFull]=useState(false);
  useEffect(()=>{
    function changed(){setFull(document.fullscreenElement===root.current)}
    document.addEventListener("fullscreenchange",changed);
    return ()=>document.removeEventListener("fullscreenchange",changed);
  },[]);
  const stopped=useRef(paused),tapped=useRef(0);
  stopped.current=paused;
  function down(id,bit){
    if(stopped.current)return;
    press.current.set(id,bit);tapped.current|=bit;
    if(!muted.current){
      try{
        const Audio=window.AudioContext||window.webkitAudioContext;
        if(!audio.current&&Audio)audio.current=new Audio();
        if(audio.current?.state==="suspended")audio.current.resume().catch(()=>{});
      }catch{}
    }
  }
  function controls(bit){
    return {onPointerDown:e=>{
      e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
      down(e.pointerId,bit|| (e.clientX<window.innerWidth/2?1:2));
    },onPointerUp:e=>press.current.delete(e.pointerId),onLostPointerCapture:e=>press.current.delete(e.pointerId),
    onPointerCancel:e=>press.current.delete(e.pointerId)};
  }
  useEffect(()=>{
    const g=create(),inputs=[];
    let screen;
    function fit(){
      const node=canvas.current;
      screen=table(node,(node.clientWidth/360)/(node.clientHeight/620)||1);
      screen.draw(g);
    }
    fit();
    const observer=new ResizeObserver(fit);
    observer.observe(canvas.current);
    let frame,last=performance.now(),lag=0;
    const keys={ArrowLeft:1,ArrowRight:2,KeyA:1,KeyD:2,Space:4,KeyN:8};
    function key(e){
      if(!keys[e.code]||stopped.current)return;
      e.preventDefault();
      if(e.type==="keyup")press.current.delete(e.code);
      else if(!e.repeat)down(e.code,keys[e.code]);
    }
    function blur(){press.current.clear();pause(true);}
    function update(now){
      if(stopped.current){tapped.current=0;press.current.clear();last=now;frame=requestAnimationFrame(update);return}
      lag+=Math.min(100,now-last)*HZ/1000;last=now;
      let mask=tapped.current;
      for(const v of press.current.values())mask|=v;
      while(lag>=1&&!g.over){
        tapped.current=0;
        const prev=g.mask;
        if(prev!==mask)inputs.push(g.tick*16+mask);
        step(g,mask);lag--;
        for(const e of g.events)screen.add(e,g.tick);
        if(!muted.current){
          if(g.events.length)sound(audio.current,g.events[0].text?690:210);
          else if(mask&~prev&3)sound(audio.current,145);
          else if(prev&4&&!(mask&4))sound(audio.current,320);
        }
      }
      screen.draw(g);
      if(g.tick%6<3)setHud(info(g));
      if(g.over){
        if(!inputs.length||Math.floor(inputs.at(-1)/16)!==g.tick-1)inputs.push((g.tick-1)*16+g.mask);
        finish(info(g),inputs);
      }else frame=requestAnimationFrame(update);
    }
    window.addEventListener("keydown",key);window.addEventListener("keyup",key);
    window.addEventListener("blur",blur);document.addEventListener("visibilitychange",blur);
    frame=requestAnimationFrame(update);
    return ()=>{
      observer.disconnect();cancelAnimationFrame(frame);audio.current?.close();audio.current=null;
      window.removeEventListener("keydown",key);window.removeEventListener("keyup",key);
      window.removeEventListener("blur",blur);document.removeEventListener("visibilitychange",blur);
    };
  },[]);
  const [name,goal,target]=missions[hud.m%6];
  return <div ref={root} className="pbRound" onContextMenu={e=>e.preventDefault()}>
    <div className="pbHead">
      <button aria-label="Pauza" onClick={()=>pause(true)}><Pause size={18}/></button>
      <div><small>{ranks[hud.level]}</small><b>{fmt(hud.score)} pkt</b></div>
      <strong>● {hud.balls}</strong>
      {document.fullscreenEnabled&&<button aria-label={full?"Wyjdź z pełnego ekranu":"Pełny ekran"} onClick={()=>{
        const toggle=full?document.exitFullscreen():root.current.requestFullscreen();
        toggle.catch(()=>{});
      }}>{full?<Minimize size={17}/>:<Maximize size={17}/>}</button>}
      <button aria-label={quiet?"Włącz dźwięk":"Wycisz"} onClick={()=>{muted.current=!quiet;setQuiet(!quiet)}}>{quiet?<VolumeX size={18}/>:<Volume2 size={18}/>}</button>
    </div>
    <div className="pbGoal"><b>{name} · {hud.val}/{target}{hud.count?" · "+hud.count+" s":""}</b><span>{goal}</span></div>
    <div className="pbSurface" {...controls(0)}><canvas ref={canvas} aria-label="Stół pinball. Dotknij lewej lub prawej połowy, aby odbić kulkę."/></div>
    <div className="pbFeet">
      <button {...controls(1)} aria-label="Lewa łapka">‹ LEWA</button>
      {hud.ready?<button key="start" {...controls(4)}>START<small>Przytrzymaj</small></button>:
        <button key="nudge" {...controls(8)} style={{color:hud.heat>180?"#ff688a":"#ffd365"}}>{hud.tilt?"TILT":"WSTRZĄS"}<small>{Math.floor(hud.seconds/60)}:{String(hud.seconds%60).padStart(2,"0")}</small></button>}
      <button {...controls(2)} aria-label="Prawa łapka">PRAWA ›</button>
    </div>
    {paused&&<div className="pbPause"><section className="msCard"><h2>Pauza</h2>
      <p>Przytrzymaj i puść START, żeby wystrzelić kulkę. Dotykaj lewej i prawej połowy ekranu. Trzy szybkie wstrząsy blokują łapki na 2,5 s.</p>
      <button className="cta" onClick={()=>pause(false)}>Wznów grę</button>
      <button className="secondary" onClick={leave}>Zakończ bez zapisu</button>
    </section></div>}
  </div>
}

export default function Pinball({close,dialog}){
  const [page,setPage]=useState("intro"),[paused,pause]=useState(false),[rows,setRows]=useState(null);
  const [end,setEnd]=useState(null),[status,setStatus]=useState(""),[best,setBest]=useState(null);
  const run=useRef(),saving=useRef(false);
  function back(){
    if(page==="round")pause(true);
    else if(page==="intro")close();
    else setPage("intro");
  }
  useEffect(()=>{
    const node=dialog.current;
    function cancel(e){e.preventDefault();back()}
    node.addEventListener("cancel",cancel);
    return ()=>node.removeEventListener("cancel",cancel);
  },[page]);
  useEffect(()=>{
    let current=true;
    request("load").then(d=>{if(current)setBest(d.best)}).catch(()=>{});
    return ()=>{current=false};
  },[]);
  const [archive,setArchive]=useState(false);
  const latest=useRef(0);
  async function top(old=false){
    const id=++latest.current;
    setArchive(old);
    setPage("top");setRows(null);setStatus("");
    try{const d=await request(old?"archive":"top");if(id===latest.current)setRows(d.rows)}
    catch{if(id===latest.current)setStatus("Nie udało się pobrać rankingu.")}
  }
  async function save(){
    if(saving.current)return;
    saving.current=true;setStatus("Sprawdzam wynik…");
    try{
      const data=await request("finish",run.current);
      setBest(data.best);setEnd(e=>({...e,score:data.record.points,level:data.record.rank,m:data.record.missions}));
      setStatus(data.ranked?"Wynik potwierdzony":"Trening poza rankingiem");
    }catch{setStatus("Nie udało się zapisać wyniku.")}
    finally{saving.current=false}
  }
  function finish(state,inputs){
    run.current=inputs;setEnd(state);setPage("end");save();
  }
  if(page==="round")return <Round paused={paused} pause={pause} leave={()=>setPage("intro")} finish={finish}/>;
  return <main>
    <header><button aria-label="Wróć" onClick={back}><ChevronLeft/></button><h1>Rockstar Pinball</h1><Trophy color="#ffd04f"/></header>
    <section className="msCard">
      {page==="top"?<>
        <h2>TOP 10</h2>
        <div className="msTools">
          <button aria-pressed={!archive} onClick={()=>top()}>Aktualny</button>
          <button aria-pressed={archive} onClick={()=>top(true)}>Archiwum</button>
        </div>
        {archive&&<p>Rekordy sprzed zmiany fizyki i punktacji.</p>}
        {!rows?<p>{status||"Pobieram wyniki…"}</p>:!rows.length?<p>Jeszcze nie ma wyników.</p>:rows.map((r,i)=>
          <div className="msRank" key={i}><strong>#{i+1}</strong><div><b>{r.name}</b><p>{ranks[r.rank]} · {new Date(r.date).toLocaleDateString("pl-PL")}</p></div><b>{fmt(r.points)} pkt</b></div>)}
        {status&&<button className="secondary" onClick={()=>top(archive)}>Ponów</button>}
      </>:<>
        {page==="intro"?<>
          <Poster/><small>3 KULKI · 6 MISJI · 10 MIN</small>
          <h2>Rockstar Pinball</h2>
          <p>Przytrzymaj <b>START</b> i puść. Dotykaj lewej lub prawej połowy stołu, żeby odbijać kulkę. Możesz używać obu łapek naraz.</p>
          <p>Rozświetl trzy winyle, żeby uruchomić multiball. Pokonaj obie rampy, żeby zdobyć dodatkową kulkę.</p>
        </>:<>
          <small>{end.seconds?"KONIEC GRY":"KONIEC KONCERTU"}</small><h2>{fmt(end.score)} pkt</h2>
          <b>{ranks[end.level]}</b><p>Ukończone misje · {end.m}</p><p role="status">{status}</p>
          {status.startsWith("Nie udało")&&<button className="secondary" onClick={save}>Ponów zapis</button>}
        </>}
        {best&&<p>Twój rekord · <b>{fmt(best.points)} pkt</b></p>}
        <button className="cta" disabled={saving.current} onClick={()=>{pause(false);setPage("round")}}>{page==="end"?"Zagraj ponownie":"Graj"}</button>
        <button className="secondary" disabled={saving.current} onClick={()=>top()}><Trophy size={18}/> Ranking TOP 10</button>
      </>}
    </section>
    {page==="intro"&&<details className="msCard"><summary>Sterowanie i misje</summary>
      <p>Strzałki lub A i D sterują łapkami. Spacja napina wyrzutnię, N potrząsa stołem. Trzy szybkie wstrząsy powodują TILT.</p>
      <p>Łącz trafienia w odstępach poniżej 1,5 s. Ten sam cel punktuje najwyżej raz na sekundę. Przy 5, 9 i 14 trafieniach mnożnik rośnie do ×2, ×3 i ×5. Każda misja daje 750 pkt. Po szóstej zaczynasz kolejną trasę.</p>
      {missions.map(([name,goal,target])=><p key={name}><b>{name}</b> · {goal} ({target})</p>)}
    </details>}
  </main>
}
