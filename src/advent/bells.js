import { currentPlayer, saveBells, watchBells } from "./scores.js";
import { newRun, extend, tick } from "./bellRun.js";
import { paint } from "./bellArt.js";

export function mountBells(host,test){
  host.innerHTML = `<article class="santa-letter">
    <small>Biegun Północny, 20 grudnia 2026 r.</small>
    <h3>Ho, ho, ho! Kochani!</h3>
    <p>Znalazłem czapkę! Po wczorajszej bitwie na śnieżki wisi na samym szczycie dzwonnicy. Wiem, bo za każdym razem, kiedy bije zegar, pompon zagląda mi do okna. 😂</p>
    <p>Wysłałem po nią najzwinniejszego elfa. Po pięciu minutach wrócił z pytaniem, kto zabrał schody. No cóż… wczoraj potrzebowaliśmy drewna na nowe sanki.</p>
    <p>Pomożecie mu wskoczyć jak najwyżej? Rozbiegnijcie się porządnie i uważajcie na oblodzone belki. A jak zobaczycie pompon, łapcie za czapkę!</p>
    <p class="santa-sign">Licząc na ciepło w uszy,<br><b>Wasz Mikołaj 🎅</b></p>
  </article><button type="button" class="back">Wchodzę do dzwonnicy!</button>`;
  let dispose;
  host.querySelector("button").onclick=()=>{
    dispose=play(host,test);
    host.closest(".detail")?.scrollTo(0,0);
  };
  return ()=>{dispose?.();host.replaceChildren();};
}

function play(host,test){
  host.innerHTML=`<section class="ice bells">
    <header><span>PUNKTY<b>0</b></span><span>PIĘTRO<b>0</b></span><span>ROZBIEG<b>0%</b></span>
    <button aria-label="Pauza">II</button></header>
    <div class="ice-board">
      <canvas width="720" height="928" aria-label="Dzwonnica elfów"></canvas>
      <div class="ice-cover">
        <div class="ice-menu"><small>SANTAZIA ✦ 20 GRUDNIA</small>
          <h3>Dzwonnica elfów</h3>
          <span>Przytrzymaj kierunek i naciśnij skok. Im większy rozpęd, tym wyżej polecisz!</span>
          <span>Skacz po 2 lub 3 piętra, żeby nabić serię. Złota belka daje 100 pkt. Uciekaj przed kolcami!</span>
          <button class="ice-go">Zaczynam!</button>
          <button class="ranks">🏆 Ranking${test?" testowy":""}</button>
        </div>
        <div class="ice-more" hidden><strong>Najlepsi gracze</strong><div><ol></ol></div><button>Wróć</button></div>
      </div>
    </div>
    <div class="bell-pad"><button aria-label="W lewo">←</button><button aria-label="W prawo">→</button><button>SKOK ↑</button></div>
  </section>`;
  const q=selector=>host.querySelector(selector);
  const c=q("canvas").getContext("2d");
  c.scale(2,2);
  const [points,floor,speed]=host.querySelectorAll("header b");
  const [info,status]=host.querySelectorAll(".ice-menu span");
  const buttons=[...host.querySelectorAll(".bell-pad button")];
  const held=new Map();
  let s=newRun(),mode="ready",frame,last,acc=0,uid,stop;
  extend(s);
  function render(){
    paint(c,s);
    points.textContent=s.points;
    floor.textContent=s.best;
    speed.textContent=Math.round(Math.abs(s.vx)/3.4)+"%";
  }
  function toggle(key,index){
    if(index===undefined)held.delete(key);
    else if(mode==="run"){
      held.set(key,index);
      if(index===2)s.buffer=.16;
    }
    const down=new Set(held.values());
    buttons.forEach((b,i)=>b.classList.toggle("active",down.has(i)));
  }
  function menu(end){
    mode=end?"end":"paused";
    cancelAnimationFrame(frame);
    held.clear();toggle(null);s.buffer=0;
    q(".ice-cover").hidden=false;
    q(".ice-menu h3").textContent=end?"Koniec wspinaczki":"Przerwa";
    info.textContent="Piętro "+s.best+" • "+s.points+" pkt";
    status.textContent="";
    q(".ice-go").textContent=end?"Jeszcze raz":"Wracam do gry";
    if(end && s.points){
      if(!uid){status.textContent="Zaloguj się, by zapisywać wyniki.";return;}
      const run=s;
      status.textContent="Zapisuję wynik…";
      saveBells(uid,s.points,test).then(best=>{
        if(s===run)status.textContent="Twój rekord • "+best+" pkt";
      }).catch(()=>{if(s===run)status.textContent="Nie udało się zapisać wyniku.";});
    }
  }
  function pause(){if(mode==="run")menu(false);}
  q("header button").onclick=pause;
  function loop(now){
    acc+=Math.min(.1,(now-last)/1000);last=now;
    const keys=new Set(held.values());
    while(acc>=1/120 && !s.over){
      tick(s,Number(keys.has(1))-Number(keys.has(0)),1/120);
      acc-=1/120;
    }
    render();
    if(s.over)menu(true);
    else frame=requestAnimationFrame(loop);
  }
  q(".ice-go").onclick=()=>{
    if(mode!=="paused"){s=newRun();extend(s);uid=currentPlayer();acc=0;}
    q(".ice-cover").hidden=true;
    mode="run";last=performance.now();frame=requestAnimationFrame(loop);
  };
  q(".ranks").onclick=()=>{
    q(".ice-menu").hidden=true;q(".ice-more").hidden=false;
    const list=q("ol");
    list.textContent="Ładowanie…";
    stop=watchBells(test,rows=>{
      list.replaceChildren();
      if(!rows.length)list.textContent="Kto pierwszy zdobędzie punkty?";
      for(const row of rows){
        const li=document.createElement("li");
        li.textContent=row.name+" • "+row.score+" pkt";
        list.append(li);
      }
    },()=>list.textContent="Ranking chwilowo niedostępny.");
  };
  q(".ice-more button").onclick=()=>{
    stop?.();stop=null;
    q(".ice-menu").hidden=false;q(".ice-more").hidden=true;
  };
  buttons.forEach((b,i)=>{
    b.onpointerdown=e=>{
      e.preventDefault();b.setPointerCapture(e.pointerId);toggle(e.pointerId,i);
    };
    b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>toggle(e.pointerId);
    b.oncontextmenu=e=>e.preventDefault();
  });
  function keyboard(e){
    if(mode!=="run")return;
    if(e.code==="KeyP"){pause();return;}
    const i={ArrowLeft:0,ArrowRight:1,ArrowUp:2,Space:2}[e.code];
    if(i===undefined)return;
    e.preventDefault();
    if(!e.repeat)toggle(e.code,e.type==="keydown"?i:undefined);
  }
  function visibility(){if(document.hidden)pause();}
  document.addEventListener("keydown",keyboard);
  document.addEventListener("keyup",keyboard);
  document.addEventListener("visibilitychange",visibility);
  window.addEventListener("blur",pause);
  render();
  return ()=>{
    cancelAnimationFrame(frame);stop?.();
    document.removeEventListener("keydown",keyboard);
    document.removeEventListener("keyup",keyboard);
    document.removeEventListener("visibilitychange",visibility);
    window.removeEventListener("blur",pause);
  };
}
