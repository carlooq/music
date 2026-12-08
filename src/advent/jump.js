import {currentPlayer, saveJump, watchJumps} from "./scores.js";
import {advance, clamp, fresh, prepareLanding, push, stepTime} from "./jumpPhysics.js";
import {createScene} from "./jumpScene.js";

export function mountJump(host,test=false){
  host.innerHTML='<section class="jump"><canvas style="touch-action:none" aria-label="Skocznia widziana z boku" tabindex="0"></canvas><p class="jump-info" role="status"></p><div class="jump-controls"><button class="back left" aria-label="Pochyl do tyłu">←</button><button class="back action">Start</button><button class="back right" aria-label="Pochyl do przodu">→</button></div><p class="jump-save" role="status"></p><button class="back jump-retry" hidden>Ponów zapis</button><details class="jump-help"><summary>Sterowanie</summary><p>Wybij się na złotym progu. W locie przeciągnij palcem lub myszą w dół, żeby pochylić się nad nartami, albo w górę, żeby się wyprostować. Tuż nad śniegiem wciśnij „Telemark”. Możesz też użyć strzałek i spacji.</p></details><details class="pair-ranking"><summary>Najdłuższe skoki · Top 20</summary><ol></ol></details></section>';
  const get=s=>host.querySelector(s),canvas=get("canvas"),action=get(".action"),info=get(".jump-info");
  let draw=createScene(canvas);
  let r=fresh(),steer=0,frame=0,last=null,remainder=0,drag=null;
  let uid,attempt=0,disposed=false;
  const message=get(".jump-save"),retry=get(".jump-retry"),list=get("ol");
  async function submit(){
    const token=attempt;
    retry.hidden=true;
    if(!uid){message.textContent="Zaloguj się, aby zapisywać rekordy.";return;}
    message.textContent="Zapisywanie…";
    try{
      const best=await saveJump(uid,r.distance,test);
      if(!disposed && token===attempt)message.textContent="Twój rekord: "+best/2+" m";
    }catch{
      if(!disposed && token===attempt){message.textContent="Nie udało się zapisać skoku.";retry.hidden=false;}
    }
  }
  retry.onclick=submit;
  list.textContent="Ładowanie wyników…";
  const unsubscribe=watchJumps(test,rows=>{
    list.replaceChildren();let rank=0;
    rows.forEach((row,i)=>{
      if(!i || row.score!==rows[i-1].score)rank=i+1;
      const item=document.createElement("li");item.value=rank;item.textContent=row.name+" · "+row.score/2+" m";list.append(item);
    });
    if(!rows.length)list.textContent="Czekamy na pierwszy ustany skok.";
  },()=>{list.textContent="Nie udało się pobrać rankingu.";});
  function ui(){
    const labels={ready:"Start",ramp:r.pushed?"Wybicie":"Wybij się",air:r.landing?"Lądowanie":"Telemark",landed:"Jeszcze raz",fall:"Jeszcze raz"};
    action.textContent=labels[r.phase];
    action.disabled=(r.phase==="ramp" && r.pushed) || (r.phase==="air" && !!r.landing);
    const wind="Wiatr "+Math.abs(r.wind).toFixed(1)+" m/s "+(r.wind>=0?"pod narty":"w plecy");
    const result=r.phase==="landed"?"Telemark!":!r.landing?"Upadek bez telemarku.":r.landing<.09?"Spóźniony telemark.":"Utrata równowagi.";
    const timing=r.quality>.75?"Dobre wybicie":r.pushed?(r.extension<.19?"Spóźnione wybicie":"Wczesne wybicie"):"Bez wybicia";
    info.textContent=r.phase==="landed" || r.phase==="fall"?result+" · "+r.distance/2+" m":r.phase==="air"?timing+" · "+wind:wind;
  }
  function tick(now){
    if(last!==null)remainder+=Math.min(.1,(now-last)/1000);
    last=now;
    while(remainder>=stepTime){
      const before=r.phase;
      advance(r,stepTime,steer);
      remainder-=stepTime;
      if(r.phase!==before){
        ui();
        if(r.phase==="landed")submit();
      }
    }
    draw(r);
    if(r.phase==="air" || r.phase==="ramp" || r.v>0)frame=requestAnimationFrame(tick);
  }
  function press(){
    if(r.phase==="ramp")push(r);
    else if(r.phase==="air")prepareLanding(r);
    else{
      cancelAnimationFrame(frame);attempt++;uid=currentPlayer();message.textContent="";retry.hidden=true;
      r=fresh();r.phase="ramp";last=null;remainder=0;steer=0;frame=requestAnimationFrame(tick);
    }
    ui();
    canvas.focus({preventScroll:true});
  }
  canvas.onpointerdown=e=>{
    if(r.phase!=="air" || drag)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,y:e.clientY};
  };
  canvas.onpointermove=e=>{
    if(drag?.id===e.pointerId){
      r.lean=clamp(r.lean+(e.clientY-drag.y)/95,-.9,.9);
      drag.y=e.clientY;
    }
  };
  canvas.onlostpointercapture=()=>{drag=null;steer=0;};
  action.onclick=press;
  for(const [name,dir] of [[".left",-1],[".right",1]]){
    const b=get(name);b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);steer=dir;};b.onlostpointercapture=()=>{if(steer===dir)steer=0;};
  }
  function key(e){if(!e.target.closest(".jump-controls,canvas"))return;if(!["Space","ArrowLeft","ArrowRight"].includes(e.code))return;e.preventDefault();
    if(e.code==="Space"){if(e.type==="keydown"&&!e.repeat && !action.disabled)press();}
    else steer=e.type==="keyup"?0:e.code==="ArrowLeft"?-1:1;
  }
  host.addEventListener("keydown",key);host.addEventListener("keyup",key);
  const resize=new ResizeObserver(()=>{draw=createScene(canvas);draw(r);});
  resize.observe(canvas);
  draw(r);ui();
  return ()=>{disposed=true;resize.disconnect();unsubscribe();cancelAnimationFrame(frame);host.removeEventListener("keydown",key);host.removeEventListener("keyup",key);host.replaceChildren();};
}
