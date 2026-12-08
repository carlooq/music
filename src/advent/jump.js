import {currentPlayer, saveJump, watchJumps} from "./scores.js";
import {JumpSimulation, FIXED_DT, trunkAngle} from "./skiJumpWeb/physics.js";
import {SkiRenderer} from "./skiJumpWeb/renderer.js";
import {HillProfile} from "./skiJumpWeb/hills.js";
import notice from "./skiJumpWeb/LICENSE.txt?raw";

export function mountJump(host,test=false){
  host.innerHTML=`<section class="jump"><div class="jump-stage" tabindex="0" aria-label="Skocznia K110">
    <div class="jump-hud"></div></div><p class="jump-info" role="status"></p>
    <div class="jump-controls"><button class="back left" aria-label="Odchyl się">Odchyl się</button><button class="back action">Start</button><button class="back right" aria-label="Pochyl się">Pochyl się</button></div>
    <p class="jump-save" role="status"></p><button class="back jump-retry" hidden>Ponów zapis</button>
    <details class="jump-help"><summary>Sterowanie</summary><p>Wybij się tuż przed końcem rozbiegu. W locie przeciągnij palec w dół, żeby pochylić się nad nartami. Kiedy zbliżysz się do śniegu, naciśnij „Ląduj”. Na klawiaturze użyj strzałek i spacji.</p></details>
    <details class="pair-ranking"><summary>Najdłuższe skoki · Top 20</summary><ol></ol></details>
    <details class="jump-help"><summary>Silnik gry · SkiJumpWeb</summary><pre></pre></details></section>`;
  const get=selector=>host.querySelector(selector);
  get("pre").textContent=notice;
  const stage=get(".jump-stage"), action=get(".action"), info=get(".jump-info"), hud=get(".jump-hud");
  const profile=new HillProfile("svk");
  const newJump=()=>new JumpSimulation(profile,{rules:"dsj210",seed:Math.floor(Math.random()*1e8),windStrength:.65});
  const renderer=new SkiRenderer(stage,{presentation:"classic",resolution:"sharp",camera:"close",weather:"snow",renderer:"webgl"});
  renderer.setHill(profile);
  const suit={suit:"#bf3440",helmet:"#fbf1db",skis:"#d5a755"};
  let sim=newJump(),frame=0,last=null,remainder=0,steer=0,drag=null,queuedLanding=false;
  const halfMetres=()=>Math.round(sim.result.distance*2);
  let uid,attempt=0,disposed=false;
  const message=get(".jump-save"),retry=get(".jump-retry"),list=get("ol");
  async function submit(){
    const token=attempt;
    retry.hidden=true;
    if(!uid){message.textContent="Zaloguj się, aby zapisywać rekordy.";return;}
    message.textContent="Zapisywanie…";
    try{
      const best=await saveJump(uid,halfMetres(),test);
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
  function render(dt=0){
    const s=sim.state;
    renderer.render(s,suit,dt);
    const kmh=Math.round(3.6*s.speed);
    const metric=s.phase==="inrun"?Math.ceil(-s.x)+" m do progu":s.phase==="flight"?Math.max(0,s.height).toFixed(1)+" m nad śniegiem":"K110";
    const posture=s.phase==="flight" && s.landing==="none"?" · Tułów "+Math.round(trunkAngle(s.lean)*180/Math.PI)+"°":"";
    hud.textContent=kmh+" km/h · "+metric+posture;
    let label="Start",hint="Świąteczna skocznia · K110",disabled=false;
    if(s.phase==="inrun"){
      label=s.takeoff?"Wybicie":"Wybij się";disabled=s.takeoff;
      hint=s.takeoff?(s.quality>.55?"Dobre wybicie":"Za wczesne wybicie"):"Wybij się przy końcu progu.";
    }else if(s.phase==="flight"){
      disabled=queuedLanding || s.landing!=="none";
      label=disabled?"Lądowanie":"Ląduj";
      const ground=profile.atX(s.x);
      const closing=-s.vy-s.vx*Math.tan(ground.angle);
      const approach=closing>0 && s.height/closing<.85 && s.flightTime>.5;
      hint=disabled?"Telemark przygotowany.":approach?"Teraz ląduj!":s.takeoff?"Lot · kontroluj pochylenie":"Zjazd z progu bez wybicia";
    }else if(sim.result){
      label="Jeszcze raz";
      hint=(sim.result.crashed?"Upadek":"Ustany telemark")+" · "+halfMetres()/2+" m";
    }
    if(action.textContent!==label)action.textContent=label;
    action.disabled=disabled;
    if(info.textContent!==hint)info.textContent=hint;
  }
  function tick(now){
    const dt=last===null?0:Math.min(.12,(now-last)/1000);
    last=now;remainder+=dt;
    while(remainder>=FIXED_DT){
      const alreadyScored=!!sim.result;
      if(queuedLanding && sim.land("telemark"))queuedLanding=false;
      sim.step(FIXED_DT,steer);
      if(!alreadyScored && sim.result && !sim.result.crashed)submit();
      remainder-=FIXED_DT;
    }
    render(dt);
    if(sim.state.phase!=="finished")frame=requestAnimationFrame(tick);
  }
  function press(){
    const s=sim.state;
    if(s.phase==="inrun")sim.takeoff();
    else if(s.phase==="flight"){
      if(s.landing==="none")queuedLanding=!sim.land("telemark");
    }else{
      cancelAnimationFrame(frame);attempt++;uid=currentPlayer();retry.hidden=true;message.textContent="";
      sim=newJump();sim.start();renderer.cameraReady=false;
      last=null;remainder=0;steer=0;drag=null;queuedLanding=false;frame=requestAnimationFrame(tick);
    }
    render();stage.focus({preventScroll:true});
  }
  // Accept the press immediately, including the first tap after a steering drag.
  action.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0 || action.disabled)return;
    e.preventDefault();press();
  };
  action.onclick=e=>{if(e.detail===0 && !action.disabled)press();};
  stage.onpointerdown=e=>{
    if(drag)return;
    stage.setPointerCapture(e.pointerId);drag={id:e.pointerId,y:e.clientY};
  };
  stage.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    sim.control((drag.y-e.clientY)/130);drag.y=e.clientY;
  };
  stage.onlostpointercapture=()=>{drag=null;};
  for(const [selector,dir] of [[".left",1],[".right",-1]]){
    const button=get(selector);
    button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);sim.control(dir*.14);steer=dir;};
    button.onlostpointercapture=()=>{if(steer===dir)steer=0;};
  }
  function key(e){
    if(!e.target.closest(".jump-stage,.jump-controls") || !["Space","ArrowLeft","ArrowRight"].includes(e.code))return;
    e.preventDefault();
    if(e.code==="Space"){if(e.type==="keydown"&&!e.repeat&&!action.disabled)press();}
    else {
      steer=e.type==="keyup"?0:e.code==="ArrowLeft"?1:-1;
      if(e.type==="keydown"&&!e.repeat)sim.control(steer*.14);
    }
  }
  host.addEventListener("keydown",key);host.addEventListener("keyup",key);
  const resize=new ResizeObserver(()=>render());resize.observe(stage);
  renderer.ready.then(()=>{if(!disposed)render();});
  return ()=>{disposed=true;resize.disconnect();unsubscribe();cancelAnimationFrame(frame);renderer.dispose();
    host.removeEventListener("keydown",key);host.removeEventListener("keyup",key);host.replaceChildren();};
}
