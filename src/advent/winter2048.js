import {currentPlayer, saveTiles, watchTiles} from "./scores.js";

const directions=["left","up","down","right"];
function slide(board,dir){
  const next=board.slice();
  const joins=[];
  let gain=0;
  for(let line=0;line<4;line++){
    const indices=Array.from({length:4},(_,i)=>{
      const pos=dir==="right" || dir==="down" ? 3-i : i;
      return dir==="up" || dir==="down" ? 4*pos+line : 4*line+pos;
    });
    const values=indices.map(i=>board[i]).filter(Boolean), merged=[];
    for(let i=0;i<values.length;i++){
      let v=values[i];
      if(v===values[i+1]){joins.push(indices[merged.length]);v*=2;i++;gain+=v;}
      merged.push(v);
    }
    indices.forEach((slot,i)=>{next[slot]=merged[i]||0;});
  }
  return {next,gain,joins,changed:next.some((v,i)=>v!==board[i])};
}
function spawn(board){
  const empty=board.map((v,i)=>v?-1:i).filter(i=>i>=0);
  const slot=empty[Math.floor(Math.random()*empty.length)];
  board[slot]=Math.random()<.9?2:4;
  return slot;
}
export function mount2048(host,test){
  host.innerHTML=`<section class="winter-tiles"><p>Przesuń wszystkie kafelki w jednym kierunku. Łącz równe liczby, aż pojawi się 2048.</p>
    <div class="tiles-score"></div><div class="tiles-grid" role="group" tabindex="0" aria-label="Plansza 2048. Użyj strzałek lub przeciągnij palcem."></div>
    <div class="tiles-arrows"></div><p class="tiles-msg" role="status"></p><button class="back tiles-finish">Zakończ i zapisz wynik</button>
    <button class="back tiles-retry" hidden>Ponów zapis</button><details class="pair-ranking"><summary>Najlepsze wyniki · Top 20</summary><ol></ol></details></section>`;
  const get=s=>host.querySelector(s), grid=get(".tiles-grid"), msg=get(".tiles-msg"), finish=get(".tiles-finish"), retry=get(".tiles-retry");
  const cells=Array.from({length:16},()=>{const el=document.createElement("span");grid.append(el);return el;});
  let board,score,uid,ended,saving,disposed=false,pointer=null;
  function paint(fresh,joins=[]){
    cells.forEach((c,i)=>{
      const v=board[i];c.textContent=v||"";c.dataset.level=v?Math.min(11,Math.log2(v)):0;
      c.classList.toggle("new-tile",i===fresh);
      c.setAttribute("aria-label",v ? String(v) : "Puste pole");
      if(joins.includes(i) && !window.matchMedia("(prefers-reduced-motion: reduce)").matches){
        c.animate([{transform:"scale(.90)"},{transform:"scale(1.05)",filter:"brightness(1.35)"},{transform:"scale(1)"}],{duration:280});
      }
    });
    get(".tiles-score").textContent="Punkty: "+score;
  }
  function start(){
    board=Array(16).fill(0);spawn(board);spawn(board);uid=currentPlayer();score=0;ended=false;saving=false;
    retry.hidden=true;msg.textContent="";finish.textContent="Zakończ i zapisz wynik";finish.disabled=true;paint();grid.focus({preventScroll:true});
  }
  async function end(){
    if(saving)return;
    ended=true;saving=true;retry.hidden=true;finish.disabled=true;
    msg.textContent="Wynik: "+score+" pkt.";
    try{
      if(uid && score>0){
        const best=await saveTiles(uid,score,test);
        if(!disposed)msg.textContent+=" Twój rekord: "+best+" pkt.";
      }else if(!uid)msg.textContent+=" Zaloguj się, aby zapisywać rekordy.";
    }catch{if(!disposed){msg.textContent+=" Nie udało się zapisać wyniku.";retry.hidden=false;}}
    finally{saving=false;if(!disposed){finish.disabled=false;finish.textContent="Zagraj ponownie";}}
  }
  function move(dir){
    if(ended)return;
    const {next,gain,joins,changed}=slide(board,dir);
    if(!changed)return;
    const won=!board.includes(2048)&&next.includes(2048)&&Math.max(...board)<2048;
    board=next;score+=gain;paint(spawn(board),joins);finish.disabled=score===0;
    if(won)msg.textContent="Masz 2048! Możesz grać dalej.";
    if(!directions.some(d=>slide(board,d).changed))end();
  }
  const names=["Lewo","Góra","Dół","Prawo"];
  directions.forEach((dir,i)=>{const b=document.createElement("button");b.className="back";b.textContent=["←","↑","↓","→"][i];b.setAttribute("aria-label",names[i]);b.onclick=()=>move(dir);get(".tiles-arrows").append(b);});
  grid.onpointerdown=e=>{if(!e.isPrimary || e.button!==0)return;pointer=[e.clientX,e.clientY];grid.setPointerCapture(e.pointerId);grid.focus({preventScroll:true});};
  grid.onpointercancel=()=>{pointer=null;};
  grid.onpointerup=e=>{if(!pointer || !e.isPrimary)return;const dx=e.clientX-pointer[0],dy=e.clientY-pointer[1];pointer=null;
    if(Math.max(Math.abs(dx),Math.abs(dy))>=16)move(Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy>0?"down":"up"));};
  host.onkeydown=e=>{const dir=e.key.replace("Arrow","").toLowerCase();if(directions.includes(dir)){e.preventDefault();move(dir);}};
  finish.onclick=()=>ended?start():end();retry.onclick=end;
  start();const list=get("ol");list.textContent="Ładowanie wyników…";
  const stop=watchTiles(test,rows=>{list.replaceChildren();let rank=0;rows.forEach((row,i)=>{
    if(!i || row.score!==rows[i-1].score)rank=i+1;
    const li=document.createElement("li");li.value=rank;li.textContent=row.name+" · "+row.score+" pkt";list.append(li);
  });if(!rows.length)list.textContent="Pierwszy rekord czeka na Ciebie.";},()=>{list.textContent="Nie udało się pobrać rankingu.";});
  return ()=>{disposed=true;host.onkeydown=null;stop();host.replaceChildren();};
}
