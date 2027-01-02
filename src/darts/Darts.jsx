import {visitCall} from './caller.js'
import Difficulty from './Difficulty.jsx'
import MatchIntro from './MatchIntro.jsx'
import Profiles from './Profiles.jsx'
import {MyCountry} from './MyCountry.jsx'
import {named,flag} from './countries.js'
import Online from './Online.jsx'
import {Stats} from './Stats.jsx'
import {line} from './stats.js'
import React,{useLayoutEffect,useEffect,useRef,useState} from 'react'
import {ArrowUp,RotateCcw,Volume2,VolumeX,X,Home,Palette,ChevronDown,Target} from 'lucide-react'
import {collect,record,launch,modes,fresh,score,reaction} from './game.js'
import {startOpponent,passTurn,computerShot,matchBot,replayOpening} from './opponent.js'
import {scoreboard} from './scoreboard.js'
import {stroke,view,fineAim} from './flight.js'
import {board} from './board.js'
import {paintDarts,dart,loupe} from './dart.js'
import Tour,{tourRequest} from './Tour.jsx'
import Lobby from './Lobby.jsx'
import Roster from './Roster.jsx'
import Workshop from './Workshop.jsx'
import {colors,equipped,standard} from './style.js'
import './darts.css'
import './career.css'
import './profiles.css'

import {createFeedback} from './feedback.js'

function target(e){
  const r=e.currentTarget.getBoundingClientRect()
  const x=(e.clientX-r.left)*480/r.width-240,y=(e.clientY-r.top)*480/r.height-240
  return {x,y}
}
function sample(p,e){
  p.samples.push({x:(e.clientX-p.x)*p.scale,y:(e.clientY-p.y)*p.scale,t:e.timeStamp})
}
function correction({errorX:x,errorY:y}){
  if(Math.hypot(x,y)<4)return 'Powtórz ten gest'
  if(Math.abs(x)>Math.abs(y))return x>0?'Lekko w lewo':'Lekko w prawo'
  return y>0?'Trochę szybciej':'Trochę wolniej'
}
const center={x:0,y:0}
function useKit(inherited){
  const [kit,setKit]=useState(null)
  useEffect(()=>{
    if(inherited)return
    let cancelled=false
    tourRequest('kit').then(data=>{
      if(!cancelled)setKit(current=>current||{look:equipped(data),country:data.country,level:data.level})
    }).catch(()=>{})
    return ()=>{cancelled=true}
  },[inherited])
  return [inherited||kit||{look:standard,country:'PL'},setKit]
}
export function GuestProfiles({close}){
  return <div className="dartLab"><Profiles directory back={close}/></div>
}
export function GuestDarts({close}){
  const [kit]=useKit()
  return <div className="dartLab"><Online country={kit.country} guest back={close} renderMatch={session=><Darts key={session.key} competition={{...session,kit}} close={close}/>}/></div>
}

export default function Darts({close,competition=null}){
  const inputs=useRef([]),rolls=useRef([])
  const [intro,present]=useState(!!competition?.opener)
  const [sync,status]=useState('')
  const [home,setHome]=useState(!competition)
  const [kit,setKit]=useKit(competition?.kit)
  const {look,country}=kit
  const [bot,changeBot]=useState(()=>competition?matchBot(competition.player,competition.match):null)
  const [fast,speedUp]=useState(false)
  const [human,set]=useState(()=>competition?.match.human||fresh('training'))
  const cpu=!!bot?.active
  const g=cpu?bot.game:human
  const [aim,place]=useState(center),[busy,lock]=useState(false)
  const skin=cpu?bot.look:look
  const [focus,inspect]=useState(null),lens=useRef()
  const [impact,mark]=useState(false)
  const [menu,show]=useState(false),[mute,silence]=useState(competition?.muted||false),[warning,warn]=useState('')
  const face=useRef(),overlay=useRef(),grip=useRef(),camera=useRef(),gesture=useRef(),raf=useRef(),audio=useRef()
  useLayoutEffect(()=>{board(face.current.getContext("2d"))},[])
  const last=g.turn.at(-1)
  const {label,value,visit,ended:waiting,kind,headline}=scoreboard(g)
  const x01=!!Number(g.mode)
  async function submitVisit(){
    status('saving')
    try{
      rolls.current=await competition.submit(inputs.current)
      inputs.current=[]
      status('saved')
    }catch(e){status(e.message==='conflict'?'conflict':'error')}
  }
  useEffect(()=>{
    if(competition&&!cpu&&waiting&&!busy&&!sync)submitVisit()
  },[waiting,busy,cpu,sync])
  function advance(){
    status('')
    if(!bot){set(collect(g));return}
    const next=passTurn(human,bot)
    set(next.human);changeBot(next.bot)
  }
  function reset(mode,player=null){
    changeBot(player?startOpponent(player,mode,Math.random,kit.level):null)
    cancel();audio.current?.stop()
    cancelAnimationFrame(raf.current)
    camera.current.style.transform=''
    mark(false)
    setHome(false);set(fresh(mode));place(center);lock(false);warn('');show(false)
  }
  function returnHome(){
    if(competition){close();return}
    cancel();audio.current?.stop()
    setHome(true)
  }
  function stop(){
    cancel();audio.current?.stop()
    cancelAnimationFrame(raf.current)
    close()
  }
  useEffect(()=>{
    const prev=document.body.style.overflow
    document.body.style.overflow='hidden'
    audio.current=createFeedback()
    if(competition?.muted)audio.current.mute(true)
    else if(competition?.match.opening)audio.current.enable()
    return ()=>{
      document.body.style.overflow=prev
      cancelAnimationFrame(raf.current)
      audio.current?.close(!!competition?.online)
    }
  },[])
  useEffect(()=>{
    const key=e=>{
      if(e.key!=='Escape'||sync==='saving')return
      if(['tour','shop','ranking','online'].includes(menu)){if(!document.querySelector('.dartLab .dartLab'))show(false);return}
      e.stopPropagation()
      if(menu)show(false)
      else if(home)stop()
      else if(!busy)returnHome()
    }
    window.addEventListener('keydown',key,true)
    return ()=>window.removeEventListener('keydown',key,true)
  },[menu,home,busy,sync])
  useEffect(()=>{
    if(!busy)paintDarts(overlay.current,g.turn,waiting||cpu?null:aim,null,skin)
    if(focus)loupe(lens.current,face.current,aim)
  },[aim,g,busy,focus,skin,cpu])
  useEffect(()=>{
    const c=grip.current?.getContext('2d')
    if(c){
      c.clearRect(0,0,180,360)
      dart(c,90,8,2.1,Math.PI/2,.99,.6,false,look)
    }
  },[waiting,look,cpu])
  useEffect(()=>{
    if(!cpu||home||menu||intro||busy||g.over)return
    const timer=setTimeout(()=>{
      if(waiting)advance()
      else if(competition?.match.opening?.[g.count]&&!human.count){
        animate(replayOpening(competition.match.opening[g.count]))
      }else if(competition){
        const values=rolls.current.shift()
        if(!values){close();return}
        animate(computerShot(bot,human.remaining,()=>values.shift()))
      }else animate(computerShot(bot,human.remaining))
    },waiting?(fast?650:1800):(fast?160:720))
    return ()=>clearTimeout(timer)
  },[bot,human,busy,home,menu,intro,waiting,fast])
  function down(e,kind){
    if(cpu||home||busy||waiting||menu||gesture.current||e.button!==0||!e.isPrimary)return
    e.currentTarget.setPointerCapture(e.pointerId)
    gesture.current={kind,id:e.pointerId,x:e.clientX,y:e.clientY,scale:480/face.current.clientWidth,samples:[{x:0,y:0,t:e.timeStamp}]}
    warn('')
    audio.current?.enable()
    if(kind==='aim'){
      const a=target(e)
      gesture.current.anchor=a
      inspect(a.x>0?'left':'right')
      place(fineAim(a,a))
    }
  }
  function move(e){
    const p=gesture.current
    if(!p||p.id!==e.pointerId)return
    if(p.kind==='aim')place(fineAim(p.anchor,target(e)))
    else{
      const updates=e.nativeEvent.getCoalescedEvents?.()
      if(updates?.length)for(const point of updates)sample(p,point)
      else sample(p,e)
      const dx=e.clientX-p.x,up=p.y-e.clientY
      grip.current.style.transform='translate('+Math.max(-55,Math.min(55,dx))+'px,'+Math.max(-80,Math.min(30,-up))+'px) rotate('+Math.atan2(dx,Math.max(30,up))+'rad)'
    }
  }
  function cancel(){
    gesture.current=null;inspect(null)
    if(grip.current)grip.current.style.transform=''
  }
  function release(e){
    const p=gesture.current
    if(!p||p.id!==e.pointerId)return
    cancel()
    if(p.kind==='aim'){place(fineAim(p.anchor,target(e)));return}
    sample(p,e)
    const flick=stroke(p.samples)
    if(!flick){warn('Puść w ruchu ↑');return}
    if(competition&&p.samples.length>2048){warn('Skróć gest');return}
    if(competition)inputs.current.push({...aim,samples:p.samples})
    const shot=launch(aim,flick.pace,flick.slope)
    animate(shot)
  }
  function animate(shot){
    const next=record(g,shot)
    lock(true)
    audio.current?.launch(shot.speed)
    const kind=reaction(next)
    const start=performance.now()
    const reduce=(cpu&&fast)||window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let landed=false
    function frame(t){
      const v=view(shot,t-start,reduce)
      v.kind=kind
      v.training=g.mode==='training'
      camera.current.style.transform='translate('+v.panX/4.8+'%,'+v.panY/4.8+'%) scale('+v.zoom+')'
      if(v.f<1)paintDarts(overlay.current,g.turn,null,v,skin)
      else{
        if(!landed){
          landed=true
          if(cpu)changeBot({...bot,game:next})
          else set(next)
          mark(kind)
          audio.current?.land(cpu&&next.over?'single':kind,shot.speed)
          const call=visitCall(next,competition?.finishes?.[cpu?1:0])
          if(call!==null)audio.current?.announce(call)
        }
        paintDarts(overlay.current,next.turn,null,v,skin)
        if(v.done){
          camera.current.style.transform=''
          mark(false);lock(false);return
        }
      }
      raf.current=requestAnimationFrame(frame)
    }
    raf.current=requestAnimationFrame(frame)
  }
  const controls=kind=>({onPointerDown:e=>down(e,kind),onPointerMove:move,onPointerUp:release,onLostPointerCapture:e=>{if(gesture.current?.id===e.pointerId)cancel()},onPointerCancel:e=>{if(gesture.current?.id===e.pointerId)cancel()}})
  const goal=score(aim.x,aim.y)
  const finish=g.remaining===50?'BULL':g.remaining<=40&&g.remaining%2===0?'D'+g.remaining/2:null
  const champion=competition?.champion&&sync==='saved'&&!busy
  useEffect(()=>{if(champion)audio.current?.trophy()},[champion])
  const soundButton=<button aria-label={mute?'Włącz dźwięk':'Wycisz'} onClick={()=>{audio.current?.mute(!mute);silence(!mute)}}>{mute?<VolumeX/>:<Volume2/>}</button>
  return <div className="dartLab" data-event={competition?.event} style={{'--glow':colors[look.color][2]+'55','--ink':colors[look.color][1]}} role="dialog" aria-modal="true" aria-label="Hitsteriada Darts" onContextMenu={e=>e.preventDefault()}>
    <div className="dtPlayArea" hidden={home} inert={menu||intro||champion?'':undefined}>
    <div className="dtBar">
      <div className="dtBrand">{competition?<em>{competition.name}</em>:<>HITSTERIADA <em>DARTS</em></>}</div>
      {competition?<small className="dtStage">{competition.stage}</small>:<button className="dtMode" aria-label="Zasady i tryby gry" disabled={busy} onClick={()=>{cancel();show(true)}}>{modes[g.mode]} <ChevronDown size={16}/></button>}
      {!competition&&<button className="dtLooks" disabled={busy} onClick={()=>{cancel();show('looks')}}><Palette/>Lotki</button>}
      {soundButton}
      <button aria-label="Menu główne" disabled={busy||sync==='saving'} onClick={returnHome}><Home/></button>
    </div>
    <div className="dtField">
      {competition?.tension&&!intro&&!g.count&&<div className="dpTension">{competition.tension}</div>}
      <div className="dtBoard" {...controls('aim')}>
        <div ref={camera}><canvas ref={face} width="1440" height="1440"/></div><canvas ref={overlay} width="1200" height="1200"/>
        {focus&&<canvas ref={lens} className={'dtLens '+focus} width="260" height="260"/>}
      </div>
      {last&&impact&&!waiting&&<div className="dtHit" data-kind={impact} key={g.count}>{last.hit.label}{last.hit.points>0&&<b> +{last.hit.points} pkt</b>}</div>}
      {waiting&&!busy&&<div className="dtCall" key={g.count} data-kind={kind} role="status">
        <div className="dtBanner">
          <span>{competition&&g.over?(cpu?'Leg rywala':'Twój leg'):cpu&&g.over?'Rywal wygrywa':headline}</span>
          <b>{visit}{visit===180?'!':''}</b>
          <span>{g.bust?'Wynik przywrócony':g.turn.map(d=>d.hit.label).join(' · ')}</span>
        </div>
      </div>}
    </div>
    <div className="dtDock">
      <div className="dtScore" aria-live="polite">
        {bot?<div className="dtDuel">
          <div className={!cpu?'active':''}><small>{flag(country)} Ty</small><b>{human.remaining}</b></div>
          <div className={cpu?'active':''}><small>{flag(bot.player.country)} {competition?.online?bot.player.name:bot.player.name.split(' ').slice(1).join(' ')}</small><b>{bot.game.remaining}</b></div>
        </div>:<div className="dtMain"><small>{label}</small><b key={value}>{value}</b></div>}
        <div className="dtVisit">
          <div><small>{bot?(cpu?'Rywal':'Twój ruch'):last&&g.mode==='training'?'Od celu '+Math.round(Math.hypot(last.errorX,last.errorY))+' mm':g.mode==='high'?'Suma '+g.total:'Runda '+(Math.floor((g.count-g.turn.length)/3)+1)}</small><strong>{g.bust?'0 pkt':'Seria +'+visit}</strong></div>
          <div>{[0,1,2].map(i=><span key={i} className={g.turn[i]?'dtFilled'+(impact&&i===g.turn.length-1?' dtLatest':''):''}>{g.turn[i]?.hit.label||'–'}</span>)}</div>
        </div>
      </div>
      <div className="dtPad">
        {cpu&&!g.over?<div className="dtCollect">
          <strong>{named(bot.player)}</strong><small>{!human.count?'Rywal rozpoczyna leg':'Forma · '+['słaba','obniżona','normalna','dobra','świetna'][bot.form+2]}</small>
          <small>{waiting?(g.bust?'Spalona seria':'Seria · '+visit+' pkt'):'Rzut '+(g.turn.length+1)+' z 3'}</small>
          <button aria-pressed={fast} onClick={()=>speedUp(!fast)}>{fast?'Zwolnij rzuty':'Przyspiesz rzuty'}</button>
        </div>:waiting?<div className="dtCollect">
          <strong>{bot&&g.over?(cpu?'Leg dla '+named(bot.player):'Wygrywasz leg!'):g.over?'Koniec • '+g.total+' pkt w '+g.count+' rzutach':g.bust?'Spalona seria • wynik przywrócony':g.mode==='high'?'Łącznie '+g.total+' pkt':'Seria · '+visit+' pkt'}</strong>
          {bot&&g.over?<small>Średnia na 3 lotki · Ty {(human.total*3/human.count).toFixed(1)} · Rywal {bot.game.count?(bot.game.total*3/bot.game.count).toFixed(1):'–'}</small>:<small>Najlepsza seria {g.best} · Średnia na 3 lotki {(g.total*3/g.count).toFixed(1)}</small>}
          {competition?<button disabled={busy||(!cpu&&(!sync||sync==='saving'))} onClick={()=>{
            if(sync==='error')submitVisit()
            else if(competition.online)close()
            else if(g.over&&competition.nextLeg)competition.nextLeg()
            else if(g.over||sync==='conflict')close()
            else advance()
          }}>{sync==='error'?'Ponów zapis':sync==='conflict'?(competition.online?'Wróć do pokoju':'Odśwież drabinkę'):sync==='saving'?'Zapisywanie…':g.over?(competition.nextLeg?'Następny leg':'Wynik meczu'):'Ruch rywala'}</button>:
          <button disabled={busy} onClick={()=>g.over?reset(g.mode,bot?.player):advance()}><RotateCcw size={17}/>{g.over?(bot?'Rewanż':'Zagraj ponownie'):bot?'Ruch rywala':'Zbierz lotki'}</button>}
        </div>:<div className="dtFlick" {...controls('throw')}>
          <div><small><Target size={15}/> {g.doubleIn?'Zacznij od dubla':'Cel · '+goal.label}</small><b>{focus?'Dostosuj cel':'Dotknij tarczy'}</b><span>{x01&&finish?'Zakończ na '+finish:'Przytrzymaj dla lupy'}</span></div>
          <canvas ref={grip} width="180" height="360"/>
          <div><small><ArrowUp size={16}/> Rzut</small><b>{warning||'Przesuń w górę'}</b><span>{last?correction(last):'Puść w ruchu'}</span></div>
        </div>}
      </div>
    </div>
    </div>
    {intro&&<MatchIntro match={competition} country={country} start={()=>{audio.current?.enable();present(false)}}/>}
    {champion&&<div className="dtCeremony" role="dialog" aria-modal="true" aria-label="Wygrana">
      <div className="dtConfetti" aria-hidden="true">{Array.from({length:44},(_,i)=><i key={i} style={{left:(i*37%100)+'%',animationDelay:-(i%13)*.25+'s',animationDuration:2+i%5*.42+'s'}}/>)}</div>
      <div className="dtMedal"/>
      <div><small>{competition.name} · {competition.victory}</small>
        <h1>Wygrywasz<br/>turniej!</h1>
        <b>+{competition.prize.toLocaleString('pl-PL')} H£</b>
        <button autoFocus onClick={close}>Wróć do kariery</button>
      </div>
    </div>}
    {home&&<Lobby covered={!!menu} face={face} look={look} close={stop} audio={soundButton}
      resume={(g.count||g.mode!=='training')&&!g.over?g.mode:null}
      play={()=>{if(g.over)reset('training');else setHome(false)}}
      profiles={()=>show('profiles')} online={()=>show('online')} tour={()=>show('tour')} shop={()=>show('shop')} ranking={()=>show('ranking')} players={()=>show('players')} workshop={()=>show('looks')} settings={()=>show('difficulty')} options={()=>show(true)}/>}
    {['tour','ranking'].includes(menu)&&<MyCountry.Provider value={country}><Tour enterArena={()=>audio.current?.enter()} initialTab={menu} back={()=>show(false)} renderMatch={session=><Darts key={session.key} competition={{...session,kit,muted:mute}} close={session.leave}/>}/></MyCountry.Provider>}
    {menu==='difficulty'&&<Difficulty update={data=>setKit({look:equipped(data),country:data.country||'PL',level:data.level||'real'})} close={()=>show(false)}/>}
    {menu==='profiles'&&<Profiles back={()=>show(false)}/>}
    {menu==='online'&&<Online country={country} back={()=>show(false)} renderMatch={session=><Darts key={session.key} competition={{...session,kit,muted:mute}} close={session.leave}/>}/>}
    {!competition&&bot&&g.over&&!busy&&!home&&<div className="dtCurtain dtCircuit"><section className="dtTour dtRoom"><article><section>
      <h2>{cpu?'Wygrywa '+named(bot.player):'Wygrywasz!'}</h2>
      <Stats pair={[line(human),line(bot.game)]} names={[flag(country)+' Ty',named(bot.player)]}/>
      <button className="dtEnter" onClick={()=>reset(g.mode,bot.player)}>Rewanż</button>
      <button onClick={returnHome}>Menu główne</button>
    </section></article></section></div>}
    {menu==='players'&&<Roster level={kit.level} ongoing={(human.count>0||!!bot)&&!g.over} start={reset} back={()=>show(false)}/>}
    {['looks','shop'].includes(menu)&&<Workshop store={menu==='shop'} onCancel={()=>show(false)} onApply={(look,country)=>{
      setKit({...kit,look,country})
      show(false)
    }}/>}
    {menu===true&&<div className="dtCurtain"><div className="dtMenu">
      <button aria-label="Wróć" onClick={()=>show(false)}><X/></button>
      <small>Hitsteriada Darts</small><h2>Warianty treningu</h2>
      <p>Dotknij tarczy i przesuń palec, żeby wycelować z lupą. Rzut zacznij na panelu z lotką.</p>
      <p><b>Gest</b> - przesuń palec w górę i puść w ruchu. Szybszy gest podnosi tor lotu. Zacznij od ruchu na około ⅓ szerokości tarczy. Aby anulować rzut, cofnij palec do początku gestu.</p>
      <p>W 301 i 501 zejdź dokładnie do zera, kończąc na podwójnym polu lub środku tarczy. Przekroczenie zera, pozostawienie 1 lub złe zakończenie anuluje całą serię.</p>
      <p>W treningu błękitny znacznik po rzucie pokazuje, gdzie celowałeś. Odległość od celu zobaczysz w milimetrach.</p>
      <p>W trybie 15 lotek zdobądź jak najwięcej punktów. Trening trwa bez limitu.</p>
      {(human.count>0||bot)&&!g.over&&<p>Wybór wariantu rozpocznie nową rozgrywkę.</p>}
      <div>{['training','high','301','501'].map(id=><button key={id} onClick={()=>reset(id)}>{modes[id]}</button>)}</div>
    </div></div>}
  </div>
}
