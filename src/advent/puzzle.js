import artwork from "./record-shop-puzzle.webp";

const size = 5, count = size * size, unit = 100;
const ns = "http://www.w3.org/2000/svg";
function svg(tag, attrs = {}) {
  const node = document.createElementNS(ns, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}
// Adjacent pieces traverse each shared edge in opposite directions.
function outline(id) {
  const col = id % size, row = Math.floor(id / size);
  let x = col * unit, y = row * unit, d = "M " + x + " " + y;
  const polarity = (a,b) => ((a*5 + b*7 + a*b) % 3 ? 1 : -1);
  function edge(dx,dy,sign) {
    const point = (t,h=0) => (x + dx*t - dy*h*sign) + " " + (y + dy*t + dx*h*sign);
    if (sign) {
      d += " L " + point(.36) + " C " + point(.46,0) + " " + point(.31,.22) + " " + point(.50,.22)
        + " C " + point(.69,.22) + " " + point(.54,0) + " " + point(.64);
    }
    d += " L " + point(1); x += dx; y += dy;
  }
  edge(unit,0,row ? -polarity(col,row-1) : 0);
  edge(0,unit,col<size-1 ? polarity(row,col+1) : 0);
  edge(-unit,0,row<size-1 ? polarity(col,row) : 0);
  edge(0,-unit,col ? -polarity(row,col) : 0);
  return d + " Z";
}
function paintSource(canvas, id) {
  const defs = svg("defs"), pattern = svg("pattern",{id,patternUnits:"userSpaceOnUse",width:500,height:500});
  pattern.append(svg("image",{href:artwork,width:500,height:500}));
  defs.append(pattern);canvas.append(defs);
}

export function mountPuzzle(host) {
  host.innerHTML = `<article class="santa-letter">
    <h3>🎅 Ho, ho, ho!</h3>
    <p>Moi drodzy, elfowie donoszą mi, że niektóre z adwentowych wyzwań okazały się trudniejsze, niż początkowo zakładaliście… Podobno niektórzy zaczynają już podejrzewać, że moi pomocnicy specjalnie utrudniają Wam życie! XD</p>
    <p>Dlatego dziś zarządzam chwilę odpoczynku od łamigłówek i skomplikowanych zadań. Przygotowałem dla Was coś nieco spokojniejszego – świąteczne puzzle!</p>
    <p>Wasze zadanie? Ułożyć rozsypane elementy i odkryć, co kryje się na obrazku. Bez pośpiechu, bez presji… choć oczywiście liczę na to, że poradzicie sobie szybciej niż moje elfy podczas pakowania prezentów! 🎁</p>
    <p class="santa-sign">Powodzenia!<br><b>Wasz Mikołaj</b></p>
  </article><button type="button" class="back">Układam puzzle 🧩</button>`;
  let stopPuzzle;
  host.querySelector("button").onclick = () => {
    stopPuzzle = mountPuzzleBoard(host);
    host.querySelector(".puzzle-peek").focus();
  };
  return () => {
    if (stopPuzzle) stopPuzzle();
    else host.replaceChildren();
  };
}

function mountPuzzleBoard(host) {
  host.innerHTML = `<section class="shop-puzzle"><p>Przenieś puzzel na planszę lub stuknij go i wybierz pasujące miejsce.</p>
    <div class="puzzle-tools"><span class="puzzle-status" role="status"></span><button class="back puzzle-peek">Pokaż wzór</button></div>
    <div class="jigsaw-table"><div class="jigsaw-mat"></div><div class="jigsaw-rack"><div class="jigsaw-pieces"></div>
    <div class="jigsaw-pages"><button class="back prev" aria-label="Poprzednie elementy">‹</button><small></small><button class="back next" aria-label="Kolejne elementy">›</button></div></div></div>
    <button class="back puzzle-replay" hidden>Ułóż ponownie</button></section>`;
  const get = selector => host.querySelector(selector);
  const mat = get(".jigsaw-mat"), tray = get(".jigsaw-pieces"), rack=get(".jigsaw-rack");
  const board = svg("svg",{viewBox:"0 0 500 500",role:"group","aria-label":"Plansza na puzzle"});
  const prefix="hs-puzzle-"+Math.random().toString(36).slice(2);
  paintSource(board,prefix);
  const picture=document.createElement("img");picture.src=artwork;picture.alt="Wzór: świąteczny sklep z płytami";picture.hidden=true;
  mat.append(board,picture);
  const status=get(".puzzle-status"),peek=get(".puzzle-peek"),replay=get(".puzzle-replay");
  let remaining=[], selected=null, page=0, moves=0, drag=null;
  const slots=Array.from({length:count},(_,id)=>{
    const path=svg("path",{d:outline(id),role:"button",tabindex:0,"aria-label":"Rząd "+(Math.floor(id/size)+1)+", pole "+(id%size+1)});
    path.onclick=()=>place(id);
    path.onkeydown=e=>{if(e.key==="Enter" || e.key===" "){e.preventDefault();place(id);}};
    board.append(path);return path;
  });
  function report(message="") {status.textContent=(message ? message+" " : "")+"Ułożone: "+(count-remaining.length)+"/25 · Próby: "+moves;}
  function place(id) {
    if(selected===null || !picture.hidden || !remaining.includes(id))return;
    moves++;
    if(selected!==id){report("Spróbuj innego miejsca.");return;}
    slots[id].style.fill="url(#"+prefix+")";slots[id].classList.add("fitted");
    slots[id].setAttribute("tabindex","-1");slots[id].setAttribute("aria-disabled","true");
    remaining=remaining.filter(n=>n!==id);selected=null;
    renderTray();report();
    if(!remaining.length){picture.hidden=false;board.setAttribute("hidden","");rack.hidden=true;peek.hidden=true;replay.hidden=false;report("Obraz ułożony!");replay.focus();}
  }
  function choose(id) {
    selected=id;
    for(const b of tray.children)b.setAttribute("aria-pressed",Number(b.dataset.id)===id);
  }
  function endDrag() {
    if(!drag)return;
    const {button,pointerId}=drag;drag=null;
    button.classList.remove("dragging");button.style.removeProperty("--dx");button.style.removeProperty("--dy");
    if(button.hasPointerCapture(pointerId))button.releasePointerCapture(pointerId);
  }
  function renderTray() {
    endDrag();tray.replaceChildren();
    const pages=Math.max(1,Math.ceil(remaining.length/6));page=Math.min(page,pages-1);
    get(".prev").disabled=page===0;get(".next").disabled=page===pages-1;
    get(".jigsaw-pages small").textContent=(page+1)+" / "+pages;
    for(const id of remaining.slice(page*6,page*6+6)){
      const b=document.createElement("button");b.type="button";b.dataset.id=id;b.setAttribute("aria-label","Wybierz puzzel "+(id+1));b.setAttribute("aria-pressed",id===selected);
      const thumb=svg("svg",{viewBox:[id%size*100-24,Math.floor(id/size)*100-24,148,148].join(" "),"aria-hidden":"true"});
      const pattern=prefix+"-tile-"+id;paintSource(thumb,pattern);thumb.append(svg("path",{d:outline(id),fill:"url(#"+pattern+")",stroke:"#dfd7af","stroke-width":1.2}));
      b.append(thumb);tray.append(b);
      b.onclick=()=>choose(id);
      b.onpointerdown=e=>{
        if(!e.isPrimary || e.button!==0 || !picture.hidden)return;
        choose(id);drag={button:b,pointerId:e.pointerId,x:e.clientX,y:e.clientY,moved:false};b.setPointerCapture(e.pointerId);
      };
      b.onpointermove=e=>{
        if(drag?.button!==b || drag.pointerId!==e.pointerId)return;
        const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
        if(!drag.moved && Math.hypot(dx,dy)<5)return;
        drag.moved=true;b.classList.add("dragging");b.style.setProperty("--dx",dx+"px");b.style.setProperty("--dy",dy+"px");
      };
      b.onpointerup=e=>{
        if(drag?.button!==b || drag.pointerId!==e.pointerId)return;
        const moved=drag.moved;endDrag();if(!moved)return;
        const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(board.getScreenCTM().inverse());
        const target=slots.findIndex(path=>path.isPointInFill(point));
        if(target>=0)place(target);
      };
      b.onpointercancel=endDrag;b.onlostpointercapture=()=>{if(drag?.button===b)endDrag();};
    }
  }
  function start(){
    remaining=Array.from({length:count},(_,i)=>i);
    for(let i=count-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[remaining[i],remaining[j]]=[remaining[j],remaining[i]];}
    for(const p of slots){p.style.removeProperty("fill");p.classList.remove("fitted");p.setAttribute("tabindex","0");p.removeAttribute("aria-disabled");}
    page=0;moves=0;selected=null;picture.hidden=true;board.removeAttribute("hidden");rack.hidden=false;peek.hidden=false;replay.hidden=true;
    peek.textContent="Pokaż wzór";renderTray();report();
  }
  get(".prev").onclick=()=>{page--;selected=null;renderTray();};get(".next").onclick=()=>{page++;selected=null;renderTray();};
  peek.onclick=()=>{endDrag();picture.hidden=!picture.hidden;board.toggleAttribute("hidden",!picture.hidden);rack.hidden=!picture.hidden;peek.textContent=picture.hidden?"Pokaż wzór":"Wróć do puzzli";};
  replay.onclick=start;start();return ()=>{endDrag();host.replaceChildren();};
}
