import { mountLetter } from "./letter.js";
import { mountPuzzle } from "./puzzle.js";
import { mountTower } from "./tower.js";
import { mountFlight } from "./flight.js";
import { mountTree } from "./tree.jsx";
import { mountPairs } from "./pairs.js";
const clock = new Intl.DateTimeFormat("en-CA", {timeZone:"Europe/Warsaw", year:"numeric", month:"2-digit", day:"2-digit"});
function unlocked(now) {
  const parts = Object.fromEntries(clock.formatToParts(now).map(p => [p.type,p.value]));
  const date = Number(parts.year + parts.month + parts.day);
  return Math.max(0, Math.min(24,date - 20261200));
}
// Add each day's content here as it is supplied.
const days = {};
const musicId = "pnm_0ECed-M";
export function mountCalendar(root, {css,art,logo,preview=false,adminPreview=false,getSongs=()=>[]}) {
  root.innerHTML = '<style></style><button class="banner" type="button"><small class="tag">HITSTERIADA · BETA</small><b>Kalendarz adwentowy</b><span>Otwórz kalendarz →</span></button><dialog class="sheet"><main class="page"><div class="wrap"><nav class="nav"><img class="logo" alt="Hitsteriada"><button type="button" class="back">← Panel admina</button></nav><header class="hero"><div class="fairy-lights" aria-hidden="true"></div><div class="hero-copy"><small class="tag">ŚWIĄTECZNA EDYCJA</small><h1>Kalendarz<span>adwentowy</span></h1><span class="date">01 - 24 XII 2026</span></div><button class="music-toggle" type="button" aria-label="Muzyka w tle" aria-pressed="true">♫ Muzyka</button><div class="music" aria-hidden="true"></div></header><p class="status"></p><div class="grid"></div></div></main></dialog><dialog class="detail"><h2></h2><p class="day-message"></p><div class="day-game"></div><button class="close" type="button">Wróć do kalendarza</button></dialog>';
  root.querySelector("style").textContent=css;
  root.host.style.setProperty("--art", 'url("'+art+'")');
  const get = selector => root.querySelector(selector);
  const sheet=get(".sheet"), detail=get(".detail");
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
      get(".detail h2").textContent = day === 1 ? "List od Mikołaja" : day === 2 ? "Flappy Mikołaj" : day === 3 ? "Świąteczne pary" : day === 4 ? "Wspólna choinka" : day === 8 ? "Wieża prezentów" : day === 9 ? "Świąteczne puzzle" : day + " grudnia";
      get(".day-message").hidden = (day >= 1 && day <= 4) || day === 8 || day === 9;
      if (day === 1) {
        detail.classList.add("with-game");
        disposeGame = mountLetter(get(".day-game"));
      } else if (day === 2) {
        detail.classList.add("with-game");
        disposeGame = mountFlight(get(".day-game"));
      } else if (day === 3) {
        detail.classList.add("with-game");
        disposeGame = mountPairs(get(".day-game"));
      } else if (day === 4) {
        detail.classList.add("with-game");
        disposeGame = mountTree(get(".day-game"), getSongs);
      } else if (day === 8) {
        detail.classList.add("with-game");
        disposeGame = mountTower(get(".day-game"));
      } else if (day === 9) {
        detail.classList.add("with-game");
        disposeGame = mountPuzzle(get(".day-game"));
      }
      get(".day-message").textContent = days[day] ?? "To okienko czeka na swoją niespodziankę.";
      detail.showModal();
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
  const buttons=Array.from({length:24},(_,i)=>{
    const day=i+1, button=document.createElement("button");
    button.type="button"; button.className="door";
    button.innerHTML='<span class="door-face"><strong>'+day+'</strong><i class="lock" aria-hidden="true"></i></span>';
    button.onclick=()=>{
      if(!adminPreview && day>unlocked(new Date())) return refresh();
      reveal(button, day);
    };
    get(".grid").append(button);
    return button;
  });
  function refresh(){
    const count=adminPreview ? 24 : unlocked(new Date());
    get(".status").textContent=adminPreview ? "Podgląd admina · Możesz otworzyć każde okienko." : count ? "Dostępne okienka: "+count+" z 24" : "Pierwsze okienko otworzy się 1 grudnia o północy.";
    buttons.forEach((b,i)=>{
      b.disabled=i>=count;
      b.querySelector("i").hidden=!b.disabled;
      b.setAttribute("aria-label",(i+1)+" grudnia"+(b.disabled?", zamknięte":", otwórz"));
    });
  }
  const music = get(".music");
  const toggle = get(".music-toggle");
  function setMusic(enabled) {
    toggle.setAttribute("aria-pressed", String(enabled));
    toggle.textContent = enabled ? "♫ Wyłącz muzykę" : "♫ Włącz muzykę";
    music.replaceChildren();
    if (!enabled) return;
    const player = document.createElement("iframe");
    player.tabIndex = -1;
    player.title = "Świąteczna muzyka kalendarza";
    player.allow = "autoplay; encrypted-media";
    player.referrerPolicy = "strict-origin-when-cross-origin";
    player.src = "https://www.youtube.com/embed/" + musicId + "?autoplay=1&playsinline=1&controls=0&loop=1&playlist=" + musicId;
    music.replaceChildren(player);
  }
  toggle.onclick = () => setMusic(!music.firstChild);
  function open() {
    refresh();
    sheet.showModal();
    setMusic(true);
  }
  function leave() {
    music.replaceChildren();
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
  return ()=>{clearInterval(timer);clearGame();leave();root.replaceChildren();};
}
