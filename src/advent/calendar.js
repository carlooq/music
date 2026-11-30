const clock = new Intl.DateTimeFormat("en-CA", {timeZone:"Europe/Warsaw", year:"numeric", month:"2-digit", day:"2-digit"});
function unlocked(now) {
  const parts = Object.fromEntries(clock.formatToParts(now).map(p => [p.type,p.value]));
  const date = Number(parts.year + parts.month + parts.day);
  return Math.max(0, Math.min(24,date - 20261200));
}
// Add each day's content here as it is supplied.
const days = {};
const palettes = [["#12384a","#63d9df"],["#352542","#dd97d6"],["#23324e","#97b9ff"],["#32403f","#ecd195"]];
export function mountCalendar(root, {css,art,preview=false}) {
  root.innerHTML = '<style></style><button class="banner" type="button"><small class="tag">HITSTERIADA · BETA</small><b>Kalendarz adwentowy</b><span>Otwórz kalendarz →</span></button><dialog class="sheet"><main class="page"><div class="wrap"><nav class="nav"><b class="logo">HITSTERIADA</b><button type="button" class="back">← Panel admina</button></nav><header class="hero"><small class="tag">ŚWIĄTECZNA EDYCJA</small><h1>Kalendarz<span>adwentowy</span></h1><span class="date">01 - 24 XII 2026</span></header><p class="status"></p><div class="grid"></div></div></main></dialog><dialog class="detail"><h2></h2><p></p><button class="close" type="button">Wróć do kalendarza</button></dialog>';
  root.querySelector("style").textContent=css;
  root.host.style.setProperty("--art", 'url("'+art+'")');
  const get = selector => root.querySelector(selector);
  const sheet=get(".sheet"), detail=get(".detail");
  const buttons=Array.from({length:24},(_,i)=>{
    const day=i+1, button=document.createElement("button");
    button.type="button"; button.className="door";
    button.style.setProperty("--sleeve",palettes[i%4][0]);
    button.style.setProperty("--ink",palettes[i%4][1]);
    button.innerHTML='<strong>'+String(day).padStart(2,"0")+'</strong><i class="lock" aria-hidden="true"></i>';
    button.onclick=()=>{
      if(day>unlocked(new Date())) return refresh();
      get(".detail h2").textContent=day+" grudnia";
      get(".detail p").textContent=days[day] ?? "To okienko czeka na swoją niespodziankę.";
      detail.showModal();
    };
    get(".grid").append(button);
    return button;
  });
  function refresh(){
    const count=unlocked(new Date());
    get(".status").textContent=count ? "Dostępne okienka: "+count+" z 24" : "Pierwsze okienko otworzy się 1 grudnia o północy.";
    buttons.forEach((b,i)=>{
      b.disabled=i>=count;
      b.querySelector("i").hidden=!b.disabled;
      b.setAttribute("aria-label",(i+1)+" grudnia"+(b.disabled?", zamknięte":", otwórz"));
    });
  }
  function open(){refresh();sheet.showModal();}
  get(".banner").onclick=open;
  get(".back").onclick=()=>sheet.close();
  get(".close").onclick=()=>detail.close();
  refresh();
  if(preview) open();
  const timer=setInterval(refresh,1000);
  return ()=>{clearInterval(timer);root.replaceChildren();};
}
