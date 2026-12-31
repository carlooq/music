import React,{useEffect,useRef,useState} from 'react'
import {ChevronRight,Pause,Play,Volume2,VolumeX,Zap} from 'lucide-react'
import {HZ} from './engine'
import {paint,releaseWorld} from './scene'
import {lessons,rehearsal,practice,guidance} from './rehearsal'
import {cuts} from './story'
import {direction,delayFor,spoken,speak} from './direction'
import './festival.css'

function Practice({name,art,advance,audio,paused,silent}){
  const scene=useRef(),canvas=useRef(),pair=useRef(),input=useRef({})
  const [hint,setHint]=useState(lessons[name].cue),[focus,light]=useState(null)
  useEffect(()=>{
    const view=scene.current
    pair.current=rehearsal(name)
    return ()=>releaseWorld(view)
  },[name])
  useEffect(()=>{
    if(paused)return
    const keys=input.current
    function key(e){
      const action={Space:'press',KeyW:'press',ArrowUp:'press',KeyS:'duck',ArrowDown:'duck',KeyF:'fire'}[e.code]
      if(!action)return
      e.preventDefault()
      if(!e.repeat&&e.type==='keydown')keys[action]=true
      if(action==='press')keys.hold=e.type==='keydown'
    }
    let id,last=performance.now(),delta=0,previous=null,lit=undefined
    function frame(now){
      delta+=Math.min(.1,Math.max(0,(now-last)/1000))
      last=now
      while(delta>=1/HZ){
        delta-=1/HZ
        const p=pair.current
        if(p.retry){
          if(--p.retry===0)pair.current={...rehearsal(name),assisted:true}
          continue
        }
        const state=practice(p,keys)
        keys.press=keys.duck=keys.fire=false
        if(!silent)for(const event of p.echo.events){
          if(event!=='win')audio.current?.fx(event,p.echo.tiles[p.echo.support].surface)
          if(event==='note'&&name==='pursuit')audio.current?.scoreScene(1,.55+p.echo.collected*.055)
        }
        if(state==='done'){advance();return}
        if(state==='retry')p.retry=84
        const text=p.retry?'Spróbuj raz jeszcze. Pokażę ci kiedy.':guidance(p)
        if(previous!==text){setHint(text);previous=text}
        if(lit!==p.wait){light(p.wait);lit=p.wait}
      }
      const {echo,nutka,retry}=pair.current
      paint(canvas.current,art,{...echo,nutka},retry?1-retry/84:0,scene.current)
      id=requestAnimationFrame(frame)
    }
    window.addEventListener('keydown',key)
    window.addEventListener('keyup',key)
    id=requestAnimationFrame(frame)
    return ()=>{
      cancelAnimationFrame(id)
      window.removeEventListener('keydown',key)
      window.removeEventListener('keyup',key)
      keys.hold=keys.press=keys.duck=keys.fire=false
    }
  },[paused,art,audio,silent,name])
  const pad=action=>({
    disabled:paused,
    onPointerDown:e=>{
      e.preventDefault()
      e.currentTarget.setPointerCapture(e.pointerId)
      input.current[action]=true
      if(action==='press')input.current.hold=true
    },
    onLostPointerCapture:()=>{if(action==='press')input.current.hold=false},
    onClick:e=>{if(e.detail===0)input.current[action]=true}
  })
  return <div className="siblings" data-focus={focus}>
    <canvas ref={scene}/><canvas ref={canvas}/>
    <button className="racePad left" {...pad('duck')}><span>↓ Wślizg</span></button>
    <button className="racePad right" {...pad('press')}><span>{focus==='again'?'↑ Drugi skok':'↑ Skok'}</span></button>
    <button className="raceFire" {...pad('fire')}><Zap fill="currentColor"/>Strzał</button>
    <div className="raceHint" role="status"><b>{lessons[name].friend}</b> {hint}</div>
  </div>
}


export default function Festival({art,audio,back,silent,toggleSound,initial,save,training}){
  const [shot,cut]=useState(initial),[line,say]=useState(0),[paused,pause]=useState(false)
  const [voices,setVoices]=useState(true)
  const {lesson,art:sheet,frame,focus,lines}=cuts[shot]
  const [speaker,text,effect]=lines?.[line]||[]
  const voiced=voices&&!silent&&spoken(speaker)
  const last=shot===cuts.length-1&&line===lines.length-1
  const nextPractice=cuts.findIndex((c,i)=>i>shot&&c.lesson)
  function move(i){
    if(training){back();return}
    save(i)
    if(i===cuts.length){back();return}
    say(0);cut(i)
  }
  function next(){
    if(effect==='signal'&&!silent)audio.current?.fx('knock')
    if(line+1<lines.length)say(line+1)
    else move(shot+1)
  }
  useEffect(()=>{
    const stop=()=>pause(true)
    window.addEventListener('blur',stop)
    document.addEventListener('visibilitychange',stop)
    return ()=>{
      window.removeEventListener('blur',stop)
      document.removeEventListener('visibilitychange',stop)
    }
  },[])
  useEffect(()=>{
    if(paused||silent)audio.current?.pause()
    else {
      audio.current?.start(true)
      audio.current?.scoreScene(direction(shot),effect==='storm' ? .07 : voiced ? .41 : .82)
    }
  },[paused,silent,shot,audio,voiced,effect])
  useEffect(()=>{
    if(paused||lesson||last)return
    if(effect&&!silent)audio.current?.fx(effect)
    const delay=delayFor(text,effect)
    let timer,disposed=false
    const started=performance.now()
    const finish=()=>{
      if(disposed)return
      clearTimeout(timer)
      timer=setTimeout(next,Math.max(200,1150-(performance.now()-started)))
    }
    let fallback
    function useDevice(){fallback=speak(speaker,text,finish)}
    const clip=voiced&&audio.current?.dialogueLine(text,finish,useDevice)
    if(voiced&&!clip)useDevice()
    // A missing voice, lost audio event or unanswered knock must never trap the player.
    timer=setTimeout(next,clip?clip.duration*1000+1700:fallback?delay+1300:delay)
    return ()=>{disposed=true;clearTimeout(timer);clip?.cancel?.();fallback?.()}
  },[paused,line,shot,silent,voiced])
  useEffect(()=>{
    function key(e){
      if(paused||lesson||e.repeat||e.target.closest?.('button'))return
      if(e.code==='Space'||e.code==='Enter'){e.preventDefault();next()}
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[paused,lesson,shot,line,silent])
  return <div className={'festival'+(paused?' still':'')}>
    {lesson?<Practice key={shot} name={lesson} silent={silent} art={art} audio={audio} paused={paused} advance={()=>move(shot+1)}/>:<>
      <div className={'cinema film-'+sheet+' tile'+frame+(direction(shot)?' night':'')} key={shot}
        onClick={paused?undefined:next}>
        <div className="festivalArt" style={{transformOrigin:focus,animationDuration:Math.min(11,3.8*lines.length)+'s',animationDirection:shot%3===0?'reverse':'normal'}}/>
        {Array.from({length:24},(_,i)=><i key={i} style={{left:(i*37%100)+'%',top:(i*13%96)+'%',animationDelay:-i*.4+'s'}}/>)}
      </div>
      {effect==='signal'&&<div className="rings"><i/><i/><i/></div>}
      <div className="caption" onClick={paused?undefined:next} key={shot+'-'+line}>
        <b>{speaker}</b>{text}
      </div>
      {!paused&&<button className={'advance '+(effect||'')} onClick={next}>{last?'Menu':effect==='signal'?'Odstukaj':line===lines.length-1&&cuts[shot+1]?.lesson?'Biegnij':'Dalej'}<ChevronRight/></button>}
    </>}
    <div className="filmTools">
      <button onClick={back}>{training?'Trening':'Menu'}</button>
      {!lesson&&line>0&&<button disabled={paused} onClick={()=>say(line-1)}>Wstecz</button>}
      {!lesson&&nextPractice!==-1&&<button disabled={paused} onClick={()=>move(nextPractice)}>Do gry</button>}
      {!lesson&&<button aria-pressed={voices} onClick={()=>setVoices(!voices)}>{voices?'Głosy ✓':'Głosy ×'}</button>}
      <button aria-label={silent?'Włącz dźwięk':'Wycisz'} onClick={()=>toggleSound(true)}>{silent?<VolumeX/>:<Volume2/>}</button>
      <button aria-label={paused?'Wznów':'Pauza'} onClick={()=>pause(!paused)}>{paused?<Play/>:<Pause/>}</button>
    </div>
    {paused&&<button className="filmResume" onClick={()=>pause(false)}><Play/>Wznów</button>}
  </div>
}
