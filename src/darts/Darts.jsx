import React,{useEffect,useRef,useState} from 'react'
import {ArrowUp,RotateCcw,Volume2,VolumeX,X,HelpCircle,ChevronDown,Target} from 'lucide-react'
import {collect,record,launch,modes,fresh,turnSum,score} from './game.js'
import {stroke,view} from './flight.js'
import {board} from './board.js'
import {paintDarts,dart} from './dart.js'
import './darts.css'

function effect(ctx,hit){
  if(!ctx)return
  const duration=hit ? .16 : .11
  const buffer=ctx.createBuffer(1,Math.floor(ctx.sampleRate*duration),ctx.sampleRate)
  const data=buffer.getChannelData(0)
  for(let i=0;i<data.length;i++){
    const t=i/ctx.sampleRate
    data[i]=hit?(.48*Math.sin(2*Math.PI*165*t)+.18*Math.sin(2*Math.PI*612*t))*Math.exp(-36*t)+
      (Math.random()-.5)*Math.exp(-125*t):.07*(Math.random()-.5)*Math.sin(t*Math.PI/duration)
  }
  const source=ctx.createBufferSource()
  source.buffer=buffer;source.connect(ctx.destination);source.start()
}
function target(e){
  const r=e.currentTarget.getBoundingClientRect()
  const x=(e.clientX-r.left)*480/r.width-240,y=(e.clientY-r.top)*480/r.height-240
  const k=Math.min(1,198/Math.hypot(x,y))
  return {x:x*k,y:y*k}
}
function sample(p,e){
  p.samples.push({x:(e.clientX-p.x)*p.scale,y:(e.clientY-p.y)*p.scale,t:e.timeStamp})
}
const center={x:0,y:0}
export default function Darts({close}){
  const [g,set]=useState(()=>fresh('training'))
  const [aim,place]=useState(center),[busy,lock]=useState(false)
  const [impact,mark]=useState(false)
  const [menu,show]=useState(false),[mute,silence]=useState(false),[warning,warn]=useState('')
  const face=useRef(),overlay=useRef(),grip=useRef(),camera=useRef(),gesture=useRef(),raf=useRef(),audio=useRef()
  const last=g.turn.at(-1),waiting=g.bust||g.turn.length===3||g.over
  const x01=!!Number(g.mode)
  function reset(mode){
    gesture.current=null
    cancelAnimationFrame(raf.current)
    camera.current.style.transform=''
    mark(false)
    set(fresh(mode));place(center);lock(false);warn('');show(false)
  }
  function stop(){
    gesture.current=null
    cancelAnimationFrame(raf.current)
    close()
  }
  useEffect(()=>{
    const prev=document.body.style.overflow
    document.body.style.overflow='hidden'
    board(face.current.getContext('2d'))
    const key=e=>{if(e.key==='Escape'){e.stopPropagation();stop()}}
    window.addEventListener('keydown',key,true)
    return ()=>{
      document.body.style.overflow=prev
      cancelAnimationFrame(raf.current)
      window.removeEventListener('keydown',key,true)
      audio.current?.close()
    }
  },[])
  useEffect(()=>{
    if(!busy)paintDarts(overlay.current,g.turn,waiting?null:aim)
    const c=grip.current?.getContext('2d')
    if(c){
      c.clearRect(0,0,180,360)
      dart(c,90,8,2.1,Math.PI/2,.99,.6)
    }
  },[aim,g,busy])
  function down(e,kind){
    if(busy||waiting||menu||gesture.current||e.button!==0||!e.isPrimary)return
    e.currentTarget.setPointerCapture(e.pointerId)
    gesture.current={kind,id:e.pointerId,x:e.clientX,y:e.clientY,scale:480/face.current.clientWidth,samples:[{x:0,y:0,t:e.timeStamp}]}
    warn('')
    if(kind==='aim')place(target(e))
    else if(!mute){
      const Context=window.AudioContext||window.webkitAudioContext
      if(Context)try{audio.current??=new Context();audio.current.resume().catch(()=>{})}catch{}
    }
  }
  function move(e){
    const p=gesture.current
    if(!p||p.id!==e.pointerId)return
    if(p.kind==='aim')place(target(e))
    else{
      const updates=e.nativeEvent.getCoalescedEvents?.()
      if(updates?.length)for(const point of updates)sample(p,point)
      else sample(p,e)
      const dx=e.clientX-p.x,up=p.y-e.clientY
      grip.current.style.transform='translate('+Math.max(-55,Math.min(55,dx))+'px,'+Math.max(-80,-up)+'px) rotate('+Math.atan2(dx,Math.max(30,up))+'rad)'
    }
  }
  function cancel(){
    gesture.current=null
    if(grip.current)grip.current.style.transform=''
  }
  function release(e){
    const p=gesture.current
    if(!p||p.id!==e.pointerId)return
    cancel()
    if(p.kind==='aim'){place(target(e));return}
    sample(p,e)
    const flick=stroke(p.samples)
    if(!flick){warn('Szybszy ruch w górę ↑');return}
    const shot=launch(aim,flick.pace,flick.slope)
    const next=record(g,shot)
    lock(true)
    if(!mute)effect(audio.current,false)
    const start=performance.now()
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let landed=false
    function frame(t){
      const v=view(shot,t-start,reduce)
      camera.current.style.transform='translate('+v.panX/4.8+'%,'+v.panY/4.8+'%) scale('+v.zoom+')'
      if(v.f<1)paintDarts(overlay.current,g.turn,null,v)
      else{
        if(!landed){
          landed=true;set(next);mark(true)
          if(!mute)effect(audio.current,true)
          if(navigator.vibrate&&!mute)navigator.vibrate(12)
        }
        paintDarts(overlay.current,next.turn,null,v)
        if(v.done){
          camera.current.style.transform=''
          mark(false);lock(false);return
        }
      }
      raf.current=requestAnimationFrame(frame)
    }
    raf.current=requestAnimationFrame(frame)
  }
  const controls=kind=>({onPointerDown:e=>down(e,kind),onPointerMove:move,onPointerUp:release,onLostPointerCapture:e=>{if(gesture.current?.id===e.pointerId)cancel()},onPointerCancel:cancel})
  const goal=score(aim.x,aim.y)
  const finish=g.remaining===50?'BULL':g.remaining<=40&&g.remaining%2===0?'D'+g.remaining:null
  return <div className="dartLab" role="dialog" aria-modal="true" aria-label="Hitsteriada Darts" onContextMenu={e=>e.preventDefault()}>
    <div className="dtBar">
      <div className="dtBrand">HITSTERIADA <em>DARTS</em></div>
      <button className="dtMode" disabled={busy} onClick={()=>show(true)}>{modes[g.mode]} <ChevronDown size={16}/></button>
      <button aria-label="Zasady i tryby" disabled={busy} onClick={()=>show(true)}><HelpCircle/></button>
      <button aria-label={mute?'Włącz dźwięk':'Wycisz'} onClick={()=>silence(!mute)}>{mute?<VolumeX/>:<Volume2/>}</button>
      <button aria-label="Zamknij" onClick={stop}><X/></button>
    </div>
    <div className="dtField">
      <div className="dtBoard" {...controls('aim')}>
        <div ref={camera}><canvas ref={face} width="1440" height="1440"/></div><canvas ref={overlay} width="1200" height="1200"/>
      </div>
      {last&&impact&&<div className="dtHit" key={g.count}>{last.hit.label}{last.hit.points>0&&<b> +{last.hit.points} pkt</b>}</div>}
    </div>
    <div className="dtDock">
      <div className="dtScore" aria-live="polite">
        <div className="dtMain"><small>{x01?'Pozostało':'Wynik'}</small><b>{x01?g.remaining:g.total}</b></div>
        <div className="dtVisit">
          <div><small>{g.mode==='high'?g.count+' / 15 lotek':'Seria '+(Math.floor((g.count-g.turn.length)/3)+1)}</small><strong>{g.bust?'BUST':turnSum(g)+' pkt'}</strong></div>
          <div>{[0,1,2].map(i=><span key={i} className={g.turn[i]?'dtFilled':''}>{g.turn[i]?.hit.label||'–'}</span>)}</div>
        </div>
        <div className="dtStat"><small>{last?'Prędkość':'Śr. na 3'}</small><b>{last?last.speed.toFixed(1).replace('.',','):(g.count?g.total*3/g.count:0).toFixed(1).replace('.',',')}</b>{last&&<small>m/s</small>}</div>
      </div>
      <div className="dtPad">
        {waiting?<div className="dtCollect">
          <strong>{g.over?'Koniec • '+g.total+' pkt w '+g.count+' rzutach':g.bust?'Spalona seria • wynik przywrócony':turnSum(g)===180?'180!':turnSum(g)+' punktów'}</strong>
          <small>Najlepsza seria {g.best} · Średnia na 3 lotki {(g.total*3/g.count).toFixed(1)}</small>
          <button disabled={busy} onClick={()=>g.over?reset(g.mode):set(collect(g))}><RotateCcw size={17}/>{g.over?'Zagraj ponownie':'Zbierz lotki'}</button>
        </div>:<div className="dtFlick" {...controls('throw')}>
          <div><small><Target size={15}/> Cel · {goal.label}</small><b>Dotknij tarczy</b><span>{x01&&finish?'Zakończ na '+finish:'Przesuń celownik'}</span></div>
          <canvas ref={grip} width="180" height="360"/>
          <div><small><ArrowUp size={16}/> Rzut</small><b>{warning||'Przesuń w górę'}</b><span>{last?(Math.abs(last.errorX)>Math.max(9,Math.abs(last.errorY))?'Rzuć prościej':last.errorY>10?'Rzuć szybciej':last.errorY< -10?'Rzuć wolniej':'Utrzymaj tempo'):'Zacznij tutaj'}</span></div>
        </div>}
      </div>
    </div>
    {menu&&<div className="dtCurtain"><div className="dtMenu">
      <button aria-label="Wróć" onClick={()=>show(false)}><X/></button>
      <small>Hitsteriada Darts</small><h2>Nowa rozgrywka</h2>
      <p>Dotknij tarczy, aby wycelować. Przesuń palec szybko w górę, zaczynając na panelu z lotką. Zacznij od długości około ⅓ średnicy tarczy. Liczy się końcówka gestu. Puść palec w trakcie ruchu. Przyspiesz, by rzucić wyżej. Skręt dłoni odchyla lotkę w bok. Celownik jest ustawiony na 9,4 m/s.</p>
      <p>W 301 i 501 zejdź dokładnie do zera, kończąc na podwójnym polu lub czerwonym środku. Przekroczenie zera, pozostawienie 1 lub złe zakończenie anuluje całą serię.</p>
      <p>W trybie 15 lotek zdobądź jak najwięcej punktów. Trening trwa bez limitu.</p>
      <div>{['training','high','301','501'].map(id=><button key={id} onClick={()=>reset(id)}>{modes[id]}</button>)}</div>
    </div></div>}
  </div>
}
