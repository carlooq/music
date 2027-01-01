import React,{useEffect,useRef,useState} from 'react'
import {ArrowUp,RotateCcw,Volume2,VolumeX,X,HelpCircle,ChevronDown,Target} from 'lucide-react'
import {collect,record,launch,modes,fresh,turnSum,score,reaction} from './game.js'
import {stroke,view,measuredStroke,fineAim,handOffset,drawLength} from './flight.js'
import {board} from './board.js'
import {paintDarts,dart,loupe} from './dart.js'
import './darts.css'

import {createFeedback} from './feedback.js'

function target(e){
  const r=e.currentTarget.getBoundingClientRect()
  const x=(e.clientX-r.left)*480/r.width-240,y=(e.clientY-r.top)*480/r.height-240
  return {x,y}
}
function sample(p,e){
  p.samples.push({x:(e.clientX-p.x)*p.scale,y:(e.clientY-p.y)*p.scale,t:e.timeStamp})
}
const center={x:0,y:0}
export default function Darts({close}){
  const [g,set]=useState(()=>fresh('training'))
  const [aim,place]=useState(center),[busy,lock]=useState(false)
  const [precise,choose]=useState(false),[drawing,draw]=useState(false)
  const ring=useRef(),needle=useRef(),swayFrame=useRef()
  const [focus,inspect]=useState(null),lens=useRef()
  const [impact,mark]=useState(false)
  const [menu,show]=useState(false),[mute,silence]=useState(false),[warning,warn]=useState('')
  const face=useRef(),overlay=useRef(),grip=useRef(),camera=useRef(),gesture=useRef(),raf=useRef(),audio=useRef()
  const last=g.turn.at(-1),waiting=g.bust||g.turn.length===3||g.over
  const x01=!!Number(g.mode)
  function reset(mode){
    cancel();audio.current?.stop()
    cancelAnimationFrame(raf.current)
    camera.current.style.transform=''
    mark(false)
    set(fresh(mode));place(center);lock(false);warn('');show(false)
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
    board(face.current.getContext('2d'))
    const key=e=>{if(e.key==='Escape'){e.stopPropagation();stop()}}
    window.addEventListener('keydown',key,true)
    return ()=>{
      cancelAnimationFrame(swayFrame.current)
      document.body.style.overflow=prev
      cancelAnimationFrame(raf.current)
      window.removeEventListener('keydown',key,true)
      audio.current?.close()
    }
  },[])
  useEffect(()=>{
    if(!busy)paintDarts(overlay.current,g.turn,waiting?null:aim)
    if(focus)loupe(lens.current,face.current,aim)
  },[aim,g,busy,focus])
  useEffect(()=>{
    const c=grip.current?.getContext('2d')
    if(c){
      c.clearRect(0,0,180,360)
      dart(c,90,8,2.1,Math.PI/2,.99,.6)
    }
  },[waiting])
  function trackHand(p){
    function tick(now){
      if(gesture.current!==p)return
      // Score the last displayed position, even when a phone drops frames.
      p.shownMs=Math.max(0,now-p.start)
      const {x,y}=handOffset(p.shownMs,g.count)
      ring.current.style.transform='translate(-50%,-50%) translate('+x*5+'%,'+y*5+'%)'
      swayFrame.current=requestAnimationFrame(tick)
    }
    tick(performance.now())
  }
  function down(e,kind){
    if(busy||waiting||menu||gesture.current||e.button!==0||!e.isPrimary)return
    e.currentTarget.setPointerCapture(e.pointerId)
    gesture.current={kind,id:e.pointerId,x:e.clientX,y:e.clientY,scale:480/face.current.clientWidth,samples:[{x:0,y:0,t:e.timeStamp}]}
    warn('')
    audio.current?.enable()
    if(kind==='aim'){
      const a=target(e)
      gesture.current.anchor=a
      inspect(a.x>0?'left':'right')
      place(fineAim(a,a))
    }else if(precise){
      const p=gesture.current
      p.start=performance.now()
      needle.current.style.left='0%'
      draw(true)
      trackHand(p)
    }
  }
  function move(e){
    const p=gesture.current
    if(!p||p.id!==e.pointerId)return
    if(p.kind==='aim')place(fineAim(p.anchor,target(e)))
    else{
      if(precise){
        const strength=(p.y-e.clientY)*p.scale/drawLength
        needle.current.style.left=Math.min(100,Math.max(0,strength*50))+'%'
      }else{
        const updates=e.nativeEvent.getCoalescedEvents?.()
        if(updates?.length)for(const point of updates)sample(p,point)
        else sample(p,e)
      }
      const dx=e.clientX-p.x,up=p.y-e.clientY
      grip.current.style.transform='translate('+Math.max(-55,Math.min(55,dx))+'px,'+Math.max(-80,Math.min(30,-up))+'px) rotate('+Math.atan2(dx,Math.max(30,up))+'rad)'
    }
  }
  function cancel(){
    cancelAnimationFrame(swayFrame.current)
    gesture.current=null;inspect(null);draw(false)
    if(grip.current)grip.current.style.transform=''
  }
  function release(e){
    const p=gesture.current
    if(!p||p.id!==e.pointerId)return
    cancel()
    if(p.kind==='aim'){place(fineAim(p.anchor,target(e)));return}
    sample(p,e)
    const flick=precise
      ?measuredStroke((e.clientX-p.x)*p.scale,(p.y-e.clientY)*p.scale,p.shownMs,g.count)
      :stroke(p.samples)
    if(!flick){if(!precise)warn('Szybszy ruch w górę ↑');return}
    const axis=precise?{x:aim.x+flick.offset.x,y:aim.y+flick.offset.y}:aim
    const shot=launch(axis,flick.pace,flick.slope)
    const next=record(g,shot)
    lock(true)
    audio.current?.launch(shot.speed)
    const kind=reaction(next)
    const start=performance.now()
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let landed=false
    function frame(t){
      const v=view(shot,t-start,reduce)
      v.kind=kind
      camera.current.style.transform='translate('+v.panX/4.8+'%,'+v.panY/4.8+'%) scale('+v.zoom+')'
      if(v.f<1)paintDarts(overlay.current,g.turn,null,v)
      else{
        if(!landed){
          landed=true;set(next);mark(kind)
          audio.current?.land(kind,shot.speed)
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
  const controls=kind=>({onPointerDown:e=>down(e,kind),onPointerMove:move,onPointerUp:release,onLostPointerCapture:e=>{if(gesture.current?.id===e.pointerId)cancel()},onPointerCancel:e=>{if(gesture.current?.id===e.pointerId)cancel()}})
  const goal=score(aim.x,aim.y)
  const finish=g.remaining===50?'BULL':g.remaining<=40&&g.remaining%2===0?'D'+g.remaining/2:null
  return <div className="dartLab" role="dialog" aria-modal="true" aria-label="Hitsteriada Darts" onContextMenu={e=>e.preventDefault()}>
    <div className="dtBar">
      <div className="dtBrand">HITSTERIADA <em>DARTS</em></div>
      <button className="dtMode" disabled={busy} onClick={()=>{cancel();show(true)}}>{modes[g.mode]} <ChevronDown size={16}/></button>
      <button aria-label="Zasady i tryby" disabled={busy} onClick={()=>{cancel();show(true)}}><HelpCircle/></button>
      <button aria-label={mute?'Włącz dźwięk':'Wycisz'} onClick={()=>{audio.current?.mute(!mute);silence(!mute)}}>{mute?<VolumeX/>:<Volume2/>}</button>
      <button aria-label="Zamknij" onClick={stop}><X/></button>
    </div>
    <div className="dtField">
      <div className="dtBoard" {...controls('aim')}>
        <div ref={camera}><canvas ref={face} width="1440" height="1440"/></div><canvas ref={overlay} width="1200" height="1200"/>
        <i ref={ring} hidden={!drawing} className="dtHand" style={{left:(240+aim.x)/4.8+'%',top:(240+aim.y)/4.8+'%'}}/>
        {focus&&<canvas ref={lens} className={'dtLens '+focus} width="260" height="260"/>}
      </div>
      <div className={'dtPower'+(aim.y>0?' dtAbove':'')} hidden={!drawing}>
        <small>Siła</small><div><i ref={needle}/></div>
      </div>
      {last&&impact&&<div className="dtHit" data-kind={impact} key={g.count}>{g.bust?'Spalona seria':impact==='maximum'?'180!':impact==='checkout'?'Koniec · '+last.hit.label:last.hit.label}{!g.bust&&impact!=='maximum'&&last.hit.points>0&&<b> +{last.hit.points} pkt</b>}</div>}
    </div>
    <div className="dtDock">
      <div className="dtScore" aria-live="polite">
        <div className="dtMain"><small>{x01?'Pozostało':'Wynik'}</small><b>{x01?g.remaining:g.total}</b></div>
        <div className="dtVisit">
          <div><small>{g.mode==='high'?g.count+' / 15 lotek':'Seria '+(Math.floor((g.count-g.turn.length)/3)+1)}</small><strong>{g.bust?'BUST':turnSum(g)+' pkt'}</strong></div>
          <div>{[0,1,2].map(i=><span key={i} className={g.turn[i]?'dtFilled'+(impact&&i===g.turn.length-1?' dtLatest':''):''}>{g.turn[i]?.hit.label||'–'}</span>)}</div>
        </div>
        <div className="dtStat"><small>{last?'Prędkość':'Śr. na 3'}</small><b>{last?last.speed.toFixed(1).replace('.',','):(g.count?g.total*3/g.count:0).toFixed(1).replace('.',',')}</b>{last&&<small>m/s</small>}</div>
      </div>
      <div className="dtPad">
        {waiting?<div className="dtCollect">
          <strong>{g.over?'Koniec • '+g.total+' pkt w '+g.count+' rzutach':g.bust?'Spalona seria • wynik przywrócony':turnSum(g)===180?'180!':turnSum(g)+' punktów'}</strong>
          <small>Najlepsza seria {g.best} · Średnia na 3 lotki {(g.total*3/g.count).toFixed(1)}</small>
          <button disabled={busy} onClick={()=>g.over?reset(g.mode):set(collect(g))}><RotateCcw size={17}/>{g.over?'Zagraj ponownie':'Zbierz lotki'}</button>
        </div>:<>
          <div className="dtSwitch" role="group" aria-label="Sterowanie">
            {['Gest','Precyzja'].map((name,i)=><button key={name} disabled={busy} aria-pressed={precise===!!i} onClick={()=>{cancel();choose(!!i);warn('')}}>{name}</button>)}
          </div>
          <div className="dtFlick" {...controls('throw')}>
          <div><small><Target size={15}/> Cel · {goal.label}</small><b>{focus?'Dostosuj cel':'Dotknij tarczy'}</b><span>{x01&&finish?'Zakończ na '+finish:'Przytrzymaj dla lupy'}</span></div>
          <canvas ref={grip} width="180" height="360"/>
          <div><small><ArrowUp size={16}/> Rzut</small><b>{warning||(drawing?'Zgraj okręgi':'Przesuń w górę')}</b><span>{precise?(drawing?'Siła na środku':'Zgraj okręgi i puść'):last?(Math.abs(last.errorX)>Math.max(9,Math.abs(last.errorY))?'Rzuć prościej':last.errorY>10?'Rzuć szybciej':last.errorY< -10?'Rzuć wolniej':'Utrzymaj tempo'):'Zacznij tutaj'}</span></div>
        </div></>}
      </div>
    </div>
    {menu&&<div className="dtCurtain"><div className="dtMenu">
      <button aria-label="Wróć" onClick={()=>show(false)}><X/></button>
      <small>Hitsteriada Darts</small><h2>Nowa rozgrywka</h2>
      <p>Dotknij tarczy i przesuń palec, żeby wycelować z lupą. Rzut zacznij na panelu z lotką.</p>
      <p><b>Gest</b> - przesuń palec w górę i puść w ruchu. Szybszy gest podnosi tor lotu. Celownik odpowiada prędkości 9,4 m/s.</p>
      <p><b>Precyzja</b> - przeciągnij prosto w górę, aż wskaźnik siły znajdzie się na środku paska. Puść, gdy złoty okrąg pokryje się z błękitnym. Ruch na bok zmienia kierunek rzutu. Po chwili ręka zaczyna drżeć mocniej. Wróć do początku gestu, żeby anulować.</p>
      <p>W 301 i 501 zejdź dokładnie do zera, kończąc na podwójnym polu lub czerwonym środku. Przekroczenie zera, pozostawienie 1 lub złe zakończenie anuluje całą serię.</p>
      <p>W trybie 15 lotek zdobądź jak najwięcej punktów. Trening trwa bez limitu.</p>
      <div>{['training','high','301','501'].map(id=><button key={id} onClick={()=>reset(id)}>{modes[id]}</button>)}</div>
    </div></div>}
  </div>
}
