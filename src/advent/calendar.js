import { mountLanguages } from "./languages.js";
import { mountCinema } from "./cinema.js";
import { mountOrnaments } from "./ornaments.js";
import { mountBells } from "./bells.js";
import { mountRicochet } from "./ricochet.js";
import { mountWorkshop } from "./workshop.js";
import { mountPiano } from "./piano.js";
import { mountCarolLetter } from "./carolLetter.js";
import { mountCrossword } from "./crossword.js";
import { mountFlightLetter } from "./flightLetter.js";
import { mountWordGame } from "./wordGame.js";
import { mountNinja } from "./ninja.js";
import { mount2048 } from "./winter2048.js";
import { mountJump } from "./jump.js";
import { auth } from "../firebase-config.js";
import { mountSnake } from "./snake.js";
import { mountInvaders } from "./invaders.js";
import { mountSantaGifts, mountApology } from "./santaGifts.js";
import { mountLetter } from "./letter.js";
import { mountPuzzle } from "./puzzle.js";
import { mountPresentDay } from "./presentQuiz.js";
import { mountFlight } from "./flight.js";
import { mountTree } from "./tree.jsx";
import { mountDuetsDay } from "./duets.js";
const clock = new Intl.DateTimeFormat("en-CA", {timeZone:"Europe/Warsaw", year:"numeric", month:"2-digit", day:"2-digit"});
function unlocked(now) {
  const parts = Object.fromEntries(clock.formatToParts(now).map(p => [p.type,p.value]));
  const date = Number(parts.year + parts.month + parts.day);
  return Math.max(0, Math.min(24,date - 20261200));
}
// Add each day's content here as it is supplied.
const days = {};
// Both views use the same schedule. Only the door checks the release date.
const schedule = {
  16: { title: "Przeprosiny od Mikołaja", mount: mountApology },
  17: { title: "Zagraj kolędę", mount: mountPiano, ownMusic: true },
  18: { title: "Pakownia Mikołaja", mount: mountWorkshop },
  19: { title: "Śnieżny rykoszet", mount: mountRicochet, ownMusic: true },
  20: { title: "Dzwonnica elfów", mount: mountBells },
  21: { title: "Bombkowa symfonia", mount: mountOrnaments, ownMusic: true },
  22: { title: "Święta na wielkim ekranie", mount: mountCinema, ownMusic: true },
  23: { title: "Świąteczna lekcja językowa", mount: mountLanguages }
};
const titles = {
  "24": "Twój Replay 2026",
  "1": "List od Mikołaja",
  "2": "Flappy Mikołaj",
  "3": "Świąteczne pary i duety",
  "4": "Wspólna choinka",
  "5": "Świąteczny Snake",
  "6": "Prezenty od Mikołaja",
  "7": "Piernikowi Najeźdźcy",
  "8": "Wieża prezentów i quiz",
  "9": "Świąteczne puzzle",
  "10": "Świąteczna skocznia",
  "11": "Świąteczne 2048",
  "12": "Piernikowe Ninja",
  "13": "Tajemnicza przesyłka",
  "14": "Krzyżówka panoramiczna",
  "15": "Skrzypi wóz",
  ...Object.fromEntries(Object.entries(schedule).map(([day,game]) => [day,game.title]))
};
const musicId = "pnm_0ECed-M";
export function mountCalendar(root, {css,art,logo,preview=false,testJump=false,onReplay,onOpen=()=>{},getSongs=()=>[]}) {
  root.innerHTML = '<style></style><button class="banner" type="button"><small class="tag">SANTAZIA · GRUDZIEŃ 2026</small><b>Kalendarz adwentowy</b><span>Otwórz kalendarz →</span></button><dialog class="sheet"><main class="page"><div class="wrap"><nav class="nav"><img class="logo" alt="Hitsteriada"><button type="button" class="back">← Ekran główny</button></nav><header class="hero"><div class="fairy-lights" aria-hidden="true"></div><div class="hero-copy"><small class="tag">ŚWIĄTECZNA EDYCJA</small><h1>Kalendarz<span>adwentowy</span></h1><span class="date">01 - 24 XII 2026</span></div><button class="music-toggle" type="button" aria-label="Muzyka w tle" aria-pressed="true">♫ Muzyka</button><div class="music" aria-hidden="true"></div></header><p class="status" role="status"></p><div class="grid"></div></div></main></dialog><dialog class="detail"><h2></h2><p class="day-message"></p><div class="day-game"></div><button class="close" type="button">Wróć do kalendarza</button></dialog>';
  root.querySelector("style").textContent=css;
  root.host.style.setProperty("--art", 'url("'+art+'")');
  const get = selector => root.querySelector(selector);
  const sheet=get(".sheet"), detail=get(".detail");
  if(testJump){
    get(".banner b").textContent="Santazia · Podgląd wszystkich dni";
    get(".back").textContent="← Panel admina";
  }
  get(".logo").src = logo;
  const lights = get(".fairy-lights");
  for (let i = 0; i < 13; i++) {
    const bulb = document.createElement("i");
    lights.append(bulb);
  }
  let disposeGame;
  function clearGame() {
    disposeGame?.();
    disposeGame = undefined;
    detail.classList.remove("with-game");
  }
  const visited = new Set();
  const viewerKey = () => "hitsteriada:advent:2026:" + (auth.currentUser?.uid || "guest") + ":";
  function wasOpened(key) {
    if (visited.has(key)) return true;
    try { return localStorage.getItem(key) === "1"; } catch { return false; }
  }
  let opening = null;
  let revealTimer;
  function resetReveal() {
    clearTimeout(revealTimer);
    if (!opening) return;
    opening.classList.remove("opening");
    opening.querySelector(".sparkles")?.remove();
    opening = null;
  }
  function reveal(button, day) {
    if (opening || detail.open) return;
    opening = button;
    function showDay() {
      if (!sheet.open) return;
      get(".detail h2").textContent = titles[day] || day + " grudnia";
      get(".day-message").hidden = day >= 1 && day <= 15;
      if (day === 1) {
        detail.classList.add("with-game");
        disposeGame = mountLetter(get(".day-game"));
      } else if (day === 2) {
        detail.classList.add("with-game");
        disposeGame = mountFlightLetter(get(".day-game"), mountFlight);
      } else if (day === 3) {
        detail.classList.add("with-game");
        disposeGame = mountDuetsDay(get(".day-game"));
      } else if (day === 4) {
        detail.classList.add("with-game");
        disposeGame = mountTree(get(".day-game"), getSongs);
      } else if (day === 5) {
        detail.classList.add("with-game");
        disposeGame = mountSnake(get(".day-game"));
      } else if (day === 6) {
        detail.classList.add("with-game");
        disposeGame = mountSantaGifts(get(".day-game"), {preview: testJump, getSongs});
      } else if (day === 7) {
        detail.classList.add("with-game");
        disposeGame = mountInvaders(get(".day-game"), testJump);
      } else if (day === 8) {
        detail.classList.add("with-game");
        disposeGame = mountPresentDay(get(".day-game"));
      } else if (day === 9) {
        detail.classList.add("with-game");
        disposeGame = mountPuzzle(get(".day-game"));
      } else if (day === 10) {
        detail.classList.add("with-game");
        disposeGame = mountJump(get(".day-game"),testJump);
      } else if (day === 11) {
        detail.classList.add("with-game");
        disposeGame = mount2048(get(".day-game"),testJump);
      } else if (day === 12) {
        detail.classList.add("with-game");
        disposeGame = mountNinja(get(".day-game"),testJump);
      } else if (day === 13) {
        detail.classList.add("with-game");
        disposeGame = mountWordGame(get(".day-game"), viewerKey() + "word13:v2:" + (testJump ? "preview" : "play"));
      } else if (day === 14) {
        detail.classList.add("with-game");
        disposeGame = mountCrossword(get(".day-game"), viewerKey() + "cross14:" + (testJump ? "preview" : "play"));
      } else if (day === 15) {
        detail.classList.add("with-game");
        const host = get(".day-game");
        const resume = soundtrack.active();
        soundtrack.stop();
        const closeLetter = mountCarolLetter(host);
        const carol = musicPlayer(host,"64TNwPY37rw");
        if (resume) carol.start();
        disposeGame = () => {
          carol.stop();
          closeLetter();
          if (resume && sheet.open && !disposed) soundtrack.start();
        };
      } else if (day === 24) {
        get(".day-message").hidden = true;
        const resume = soundtrack.active();
        soundtrack.stop();
        const key = viewerKey();
        const opened = Array.from({length:24}, (_,i) =>
          wasOpened(key + (i+1)) || (!testJump && i===23));
        onReplay({opened, close:()=>detail.close()});
        disposeGame = () => {
          onReplay(null);
          if (resume && sheet.open && !disposed) soundtrack.start();
        };
      } else if (schedule[day]) {
        const game = schedule[day];
        detail.classList.add("with-game");
        get(".day-message").hidden = true;
        const resume = game.ownMusic && soundtrack.active();
        if (game.ownMusic) soundtrack.stop();
        const closeGame = game.mount(get(".day-game"), testJump);
        disposeGame = () => {
          closeGame();
          if (resume && sheet.open && !disposed) soundtrack.start();
        };
      }
      get(".day-message").textContent = days[day] ?? "To okienko czeka na swoją niespodziankę.";
      detail.showModal();
      if(testJump) return;
      const key = viewerKey() + day;
      visited.add(key);
      try { localStorage.setItem(key,"1"); } catch { /* Still remembered for this visit. */ }
      lastCount=-1;
      refresh();
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      showDay();
      return;
    }
    const burst = document.createElement("span");
    burst.className = "sparkles";
    burst.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 12; i++) {
      const spark = document.createElement("span");
      const angle = Math.PI * 2 * i / 12;
      spark.textContent = i % 2 ? "✦" : "❄";
      spark.style.setProperty("--dx", Math.round(54 * Math.cos(angle)) + "px");
      spark.style.setProperty("--dy", Math.round(40 * Math.sin(angle) - 12) + "px");
      spark.style.setProperty("--delay", (140 + (i % 3) * 55) + "ms");
      burst.append(spark);
    }
    button.append(burst);
    button.classList.add("opening");
    revealTimer = setTimeout(showDay, 980);
  }
  let lockedDay = null;
  let lastCount = -1;
  let lastViewer;
  const buttons=Array.from({length:24},(_,i)=>{
    const day=i+1, button=document.createElement("button");
    button.type="button"; button.className="door";
    button.innerHTML='<span class="door-face"><strong>'+day+'</strong><i class="lock" aria-hidden="true"></i></span>';
    if(testJump){
      const caption=document.createElement("span");
      caption.className="advent-caption";
      caption.textContent=titles[day] || days[day] || "Do zaplanowania";
      button.append(caption);
    }
    button.onclick=()=>{
      if(!testJump && day>unlocked(new Date())) {
        lockedDay=day;
        lastCount=-1;
        refresh();
        return;
      }
      lockedDay=null;
      lastCount=-1;
      refresh();
      reveal(button, day);
    };
    get(".grid").append(button);
    return button;
  });
  function refresh(){
    const count=unlocked(new Date());
    const viewer=viewerKey();
    if(count===lastCount && lastViewer===viewer)return;
    lastViewer=viewer;
    lastCount=count;
    if(lockedDay<=count)lockedDay=null;
    get(".status").textContent=testJump && !lockedDay ? "Podgląd administratora · Wszystkie 24 dni są dostępne." : lockedDay ? "Okienko "+lockedDay+" otworzy się "+lockedDay+" grudnia o 00:00 czasu polskiego." : count ? "Dostępne okienka: "+count+" z 24" : "Pierwsze okienko otworzy się 1 grudnia o północy.";
    buttons.forEach((b,i)=>{
      const locked=!testJump && i>=count;
      const opened=!locked && wasOpened(viewer+(i+1));
      b.dataset.opened=String(opened);
      b.dataset.locked=String(locked);
      b.querySelector("i").hidden=!locked;
      b.setAttribute("aria-label",(i+1)+" grudnia"+(testJump?", "+(titles[i+1] || days[i+1] || "Do zaplanowania"):"")+(locked?", zamknięte":opened?", już otwarte, odwiedź ponownie":", otwórz"));
    });
  }
  let disposed = false;
  const soundtrack = musicPlayer(sheet,musicId);
  function open() {
    onOpen();
    lockedDay=null;
    lastCount=-1;
    refresh();
    sheet.showModal();
    soundtrack.start();
  }
  function leave() {
    soundtrack.stop();
    resetReveal();
    if (detail.open) detail.close();
  }
  sheet.addEventListener("close", leave);
  detail.addEventListener("close", () => { clearGame(); resetReveal(); });
  get(".banner").onclick=open;
  get(".back").onclick=()=>sheet.close();
  get(".close").onclick=()=>detail.close();
  refresh();
  if(preview) open();
  const timer=setInterval(refresh,1000);
  return ()=>{disposed=true;clearInterval(timer);clearGame();leave();root.replaceChildren();};
}

function musicPlayer(container, musicId) {
  const music = container.querySelector(".music");
  const toggle = container.querySelector(".music-toggle");
  let frame, player, ready=false, playing=false, poll, deadline;
  function label(text, active=false) {
    toggle.textContent=text;
    toggle.setAttribute("aria-label",text);
    toggle.setAttribute("aria-pressed",String(active));
  }
  function manual(show) {
    music.classList.toggle("manual-start",show);
    music.setAttribute("aria-hidden",String(!show));
    if(frame) frame.tabIndex=show ? 0 : -1;
  }
  function stopMusic() {
    clearInterval(poll);clearTimeout(deadline);
    frame=null;ready=false;playing=false;
    player?.destroy();player=null;
    music.replaceChildren();manual(false);label("♫ Włącz muzykę");
  }
  function startMusic() {
    stopMusic();
    const iframe=document.createElement("iframe");
    frame=iframe;
    iframe.title="Świąteczna muzyka kalendarza";
    iframe.tabIndex=-1;
    iframe.allow="autoplay; encrypted-media";
    iframe.referrerPolicy="strict-origin-when-cross-origin";
    const params=new URLSearchParams({enablejsapi:"1",origin:location.origin,autoplay:"1",playsinline:"1",controls:"1",loop:"1",playlist:musicId});
    iframe.src="https://www.youtube.com/embed/"+musicId+"?"+params;
    music.append(iframe);
    label("♫ Uruchamianie…");
    function blocked() {
      if(frame===iframe && !playing) label(music.classList.contains("manual-start") ? "Stuknij ▶ na odtwarzaczu" : "♫ Włącz muzykę");
    }
    function attach(){
      if(frame!==iframe || !window.YT?.Player)return;
      clearInterval(poll);
      player=new window.YT.Player(iframe,{events:{
        onReady(e){
          if(frame!==iframe)return;
          ready=true;
          if(e.target.getPlayerState()===1) state(1);
        },
        onStateChange(e){if(frame===iframe)state(e.data);},
        onAutoplayBlocked:blocked,
        onError(){if(frame===iframe){stopMusic();label("♫ Spróbuj ponownie");}}
      }});
    }
    function state(value){
      if(value===1){playing=true;clearTimeout(deadline);manual(false);label("♫ Wyłącz muzykę",true);}
      if(value===2 || value===0){playing=false;blocked();}
    }
    poll=setInterval(attach,150);attach();
    deadline=setTimeout(blocked,3000);
  }
  toggle.onclick=()=>{
    if(playing){stopMusic();return;}
    if(!frame)startMusic();
    // Keep the initialized player for a direct tap, including Safari's native play control.
    manual(true);
    label("Stuknij ▶ na odtwarzaczu");
    if(ready){player.unMute();player.playVideo();}
  };
  return {start:startMusic,stop:stopMusic,active:()=>!!frame};
}
