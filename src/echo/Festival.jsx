import React,{useEffect,useRef,useState} from 'react'
import {ChevronRight,Pause,Play,Volume2,VolumeX} from 'lucide-react'
import {HZ} from './engine'
import {paint,releaseWorld} from './scene'
import {siblings,chaseStep,shots} from './story'
import './festival.css'

const prompts={
  run:'No chodź, ślimaku!',jump:'Teraz! Przytrzymaj, żeby skoczyć dalej.',
  wait:'Przytrzymaj ekran i skocz za mną!',retry:'Jeszcze raz! Poczekam na ciebie.'
}

function Race({art,advance,audio,paused,silent}){
  const scene=useRef(),canvas=useRef(),pair=useRef(),input=useRef({})
  const [hint,setHint]=useState('run')
  useEffect(()=>{
    const view=scene.current
    pair.current=siblings()
    return ()=>releaseWorld(view)
  },[])
  useEffect(()=>{
    if(paused)return
    const keys=input.current
    function key(e){
      if(!['Space','ArrowUp','KeyW'].includes(e.code))return
      e.preventDefault()
      if(!e.repeat&&e.type==='keydown')keys.press=true
      keys.hold=e.type==='keydown'
    }
    let id,last=performance.now(),delta=0,previous='',retry=0
    function frame(now){
      delta+=Math.min(.1,Math.max(0,(now-last)/1000))
      last=now
      while(delta>=1/HZ){
        delta-=1/HZ
        if(retry>0){
          if(--retry===0)pair.current=siblings()
          continue
        }
        const state=chaseStep(pair.current,keys)
        keys.press=false
        if(state==='done'){advance();return}
        if(state==='retry')retry=70
        if(!silent&&state!=='wait'){
          for(const event of pair.current.echo.events)audio.current?.fx(event,0)
        }
        if(previous!==state){
          setHint(state)
          previous=state
        }
      }
      const {echo,nutka}=pair.current
      paint(canvas.current,art,{...echo,nutka},0,scene.current)
      id=requestAnimationFrame(frame)
    }
    window.addEventListener('keydown',key)
    window.addEventListener('keyup',key)
    id=requestAnimationFrame(frame)
    return ()=>{
      cancelAnimationFrame(id)
      window.removeEventListener('keydown',key)
      window.removeEventListener('keyup',key)
      keys.hold=keys.press=false
    }
  },[paused,art,audio,silent])
  return <div className="siblings">
    <canvas ref={scene}/><canvas ref={canvas}/>
    <button className="raceJump" aria-label="Skok za Nutką" disabled={paused}
      onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);input.current.press=input.current.hold=true}}
      onLostPointerCapture={()=>{input.current.hold=false}} onPointerUp={()=>{input.current.hold=false}}/>
    <div className="raceHint"><b>Nutka</b> {prompts[hint]}</div>
  </div>
}

export default function Festival({art,start,audio,back,silent,toggleSound,replay}){
  const [shot,cut]=useState(0),[line,say]=useState(0),[paused,pause]=useState(false)
  const finish=replay?back:start
  const race=shot===-1
  const [speaker,text]=race?[]:shots[shot][line]
  const last=shot===3&&line===shots[3].length-1
  function move(i){
    say(0);cut(i)
    if(i===1)audio.current?.pause()
  }
  function next(){
    if(last){finish();return}
    if(line+1<shots[shot].length)say(line+1)
    else move(shot===0?-1:shot+1)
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
    if(paused||silent||shot>0)audio.current?.pause()
    else audio.current?.start()
  },[paused,silent,shot,audio])
  useEffect(()=>{
    if(paused||race||last)return
    const timer=setTimeout(next,Math.max(3600,text.length*68))
    return ()=>clearTimeout(timer)
  },[paused,line,shot])
  return <div className={'festival shot'+shot+(paused?' still':'')}>
    {race?<Race silent={silent} art={art} audio={audio} paused={paused} advance={()=>move(1)}/>:<>
      <div className="cinema" key={shot}>
        <div className="festivalArt"/>
        {Array.from({length:24},(_,i)=><i key={i} style={{left:(i*37%100)+'%',top:(i*13%96)+'%',animationDelay:-i*.4+'s'}}/>)}
      </div>
      <div className="caption" key={shot+'-'+line}>
        <b>{speaker}</b>{text}
      </div>
      {!paused&&<button className="advance" onClick={next}>{last?(replay?'Kronika':'Ruszaj'):shot===0&&line===2?'Ścigaj się':'Dalej'}<ChevronRight/></button>}
    </>}
    <div className="filmTools">
      <button onClick={back}>{replay?'Kronika':'Mapa'}</button>
      {!last&&!replay&&<button onClick={finish}>Pomiń prolog</button>}
      {shot<=0&&<button aria-label={silent?'Włącz dźwięk':'Wycisz'} onClick={toggleSound}>{silent?<VolumeX/>:<Volume2/>}</button>}
      <button aria-label={paused?'Wznów':'Pauza'} onClick={()=>pause(!paused)}>{paused?<Play/>:<Pause/>}</button>
    </div>
    {paused&&<button className="filmResume" onClick={()=>pause(false)}><Play/>Wznów</button>}
  </div>
}
