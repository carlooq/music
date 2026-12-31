import React,{useEffect,useRef,useState} from 'react'
import {ChevronRight,Pause,Play,Volume2,VolumeX,Zap} from 'lucide-react'
import {HZ} from './engine'
import {paint,releaseWorld} from './scene'
import {lessons,rehearsal,practice,guidance} from './rehearsal'
import {cuts} from './story'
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
          if(event==='note'&&name==='pursuit')audio.current?.restore(p.echo.collected*.15)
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

const storm=cuts.findIndex(c=>c.lines?.some(l=>l[2]==='storm'))
export default function Festival({art,audio,back,silent,toggleSound,initial,save,training}){
  const [shot,cut]=useState(initial),[line,say]=useState(0),[paused,pause]=useState(false)
  const {lesson,art:sheet,frame,focus,lines}=cuts[shot]
  const [speaker,text,effect]=lines?.[line]||[]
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
      audio.current?.start()
      audio.current?.restore(shot<storm?1:0)
    }
  },[paused,silent,shot,audio])
  useEffect(()=>{
    if(paused||lesson)return
    if(effect&&!silent)audio.current?.fx(effect)
    if(last||effect==='signal')return
    const timer=setTimeout(next,Math.max(2900,1100+text.length*63))
    return ()=>clearTimeout(timer)
  },[paused,line,shot,silent])
  return <div className={'festival'+(paused?' still':'')}>
    {lesson?<Practice key={shot} name={lesson} silent={silent} art={art} audio={audio} paused={paused} advance={()=>move(shot+1)}/>:<>
      <div className={'cinema '+sheet+' tile'+frame+(shot>=storm?' dark':'')} key={shot}>
        <div className="festivalArt" style={{transformOrigin:focus,animationDirection:shot%3===0?'reverse':'normal'}}/>
        {Array.from({length:24},(_,i)=><i key={i} style={{left:(i*37%100)+'%',top:(i*13%96)+'%',animationDelay:-i*.4+'s'}}/>)}
      </div>
      {effect==='signal'&&<div className="rings"><i/><i/><i/></div>}
      <div className="caption" key={shot+'-'+line}>
        <b>{speaker}</b>{text}
      </div>
      {!paused&&<button className={'advance '+(effect||'')} onClick={next}>{last?'Menu':effect==='signal'?'Odstukaj':line===lines.length-1&&cuts[shot+1]?.lesson?'Biegnij':'Dalej'}<ChevronRight/></button>}
    </>}
    <div className="filmTools">
      <button onClick={back}>{training?'Trening':'Menu'}</button>
      {!lesson&&line>0&&<button disabled={paused} onClick={()=>say(line-1)}>Wstecz</button>}
      {!lesson&&nextPractice!==-1&&<button disabled={paused} onClick={()=>move(nextPractice)}>Do gry</button>}
      <button aria-label={silent?'Włącz dźwięk':'Wycisz'} onClick={toggleSound}>{silent?<VolumeX/>:<Volume2/>}</button>
      <button aria-label={paused?'Wznów':'Pauza'} onClick={()=>pause(!paused)}>{paused?<Play/>:<Pause/>}</button>
    </div>
    {paused&&<button className="filmResume" onClick={()=>pause(false)}><Play/>Wznów</button>}
  </div>
}
