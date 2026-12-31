import {tip} from './story'
import React,{useEffect,useRef,useState} from 'react'
import {soundscape} from './sound'
import {Journey} from './Journey'
import {recordKey,victory,trails,tales} from './adventure'
import {Zap,Music2,Volume2,VolumeX,Pause,X,Maximize,ChevronLeft} from 'lucide-react'
import {create,step,HZ,routes} from './engine'
import {snapshot,interpolate} from './motion'
import {assets,paint,releaseWorld,useCompatibility} from './scene'
import './echo.css'

function read(key){
  try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}
}
const seconds=t=>(t/HZ).toFixed(2).replace('.',',')+' s'
const blank=()=>({tries:0,ticks:0,top:[]})
export default function Echo({uid,leave}){
  const key='echo:lab:2:'+uid
  const sound=useRef(null)
  const fps=useRef(null),counter=useRef(null)
  const [quality,setQuality]=useState(()=>read('echoDisplay').quality==='smooth'?'smooth':'sharp')
  function display(value){
    setQuality(value)
    try{localStorage.setItem('echoDisplay',JSON.stringify({quality:value}))}catch{/* Session only */}
  }
  const [muted,mute]=useState(false)
  function listen(){
    if(!sound.current)sound.current=soundscape()
    sound.current.start()
    sound.current.fx('jump')
  }
  function toggle(){
    if(muted)listen()
    else sound.current?.pause()
    mute(!muted)
  }
  const world=useRef(null)
  const root=useRef(),canvas=useRef(),game=useRef(create(0)),keys=useRef({})
  const [book,setBook]=useState(()=>read(key))
  const [level,select]=useState(()=>routes[book.active]?book.active:0),[mode,set]=useState('menu')
  const [art,loaded]=useState(),[error,fail]=useState(false),[lostSave,warn]=useState(false)
  const [,refresh]=useState(0)
  const g=game.current, route=routes[level], data=book[recordKey(level)]||blank()
  function save(next){
    persist({...book,active:level,[recordKey(level)]:next})
  }
  function persist(changed){
    setBook(changed)
    try{localStorage.setItem(key,JSON.stringify(changed))}catch{warn(true)}
  }
  function start(){
    if(!muted)listen()
    fps.current=null
    game.current=create(level,data.checkpoint)
    game.current.trail=trails[book.trail]
    sound.current?.restore(level===0?game.current.collected/12:1)
    game.current.priorTicks=data.ticks
    game.current.retry=mode==='end' && !won
    keys.current={}
    save({...data,intro:true,festival:true,tries:data.tries+1})
    set('run')
  }
  function pause(){sound.current?.pause();keys.current={};set('pause')}
  function stop(run){
    const ticks=run.priorTicks+run.ticks
    if(run.end==='win')save(victory({...data,ticks:run.priorTicks},run))
    else save({...data,ticks,checkpoint:run.checkpoint})
    set('end')
  }
  useEffect(()=>{
    const view=world.current
    return ()=>{if(view)releaseWorld(view)}
  },[])
  useEffect(()=>{
    assets().then(loaded).catch(()=>fail(true))
    const prev=document.body.style.overflow
    document.body.style.overflow='hidden'
    return ()=>{sound.current?.close();sound.current=null;document.body.style.overflow=prev}
  },[])
  useEffect(()=>{
    if(mode!=='run')sound.current?.pause()
  },[mode])
  useEffect(()=>{
    const input=keys.current
    function button(action,on){
      if(action==='down' && on)input.duck=true
      if(action==='hold' && on && !input.hold)input.press=true
      if(action!=='fire'||on)input[action]=on
    }
    function keyboard(e){
      if(e.code==='Escape' && e.type==='keydown'){
        if(mode==='run' && !game.current.end)pause()
        else if(mode==='menu')leave()
        return
      }
      const action={KeyF:'fire',Space:'hold',ArrowUp:'hold',KeyW:'hold',KeyS:'down',ArrowDown:'down'}[e.code]
      if(!action || mode!=='run')return
      e.preventDefault();e.stopPropagation()
      if(!e.repeat)button(action,e.type==='keydown')
    }
    function blur(){if(mode==='run' && !game.current.end)pause()}
    function resize(){
      locateCounter()
      if(innerHeight>innerWidth)blur()
      if(canvas.current && art)paint(canvas.current,art,game.current,0,world.current)
    }
    window.addEventListener('keydown',keyboard,true)
    window.addEventListener('keyup',keyboard,true)
    window.addEventListener('blur',blur)
    window.addEventListener('resize',resize)
    document.addEventListener('visibilitychange',blur)
    let id,last=performance.now(),delta=0
    const run=game.current
    // Freeze just the presentation on a crystal hit, keeping the input
    // buffer, clock and physics running at their normal cadence.
    let impactAt=-Infinity
    function locateCounter(){
      if(!counter.current||!canvas.current)return
      const box=counter.current.getBoundingClientRect()
      const screen=canvas.current.getBoundingClientRect()
      if(screen.width&&screen.height)run.counter={
        x:(box.left+box.width/2-screen.left)/screen.width,
        y:(box.top+box.height/2-screen.top)/screen.height
      }
    }
    locateCounter()
    let endedAt,previous=snapshot(run),hudTick=-2,windowStart,frames=0,slow=0
    function frame(now){
      if(windowStart===undefined)windowStart=now
      else if(!run.end){
        frames++
        if(now-windowStart>=750){
          fps.current=Math.round(frames*1000/(now-windowStart))
          slow=fps.current<35?slow+1:0
          run.sparse=slow>=2||quality==='smooth'
          if(slow>=4 && fps.current<22)useCompatibility(world.current)
          frames=0
          windowStart=now
        }
      }
      delta+=Math.max(0,Math.min(.1,(now-last)/1000))
      last=now
      while(delta>=1/HZ && !run.end){
        previous=snapshot(run)
        step(run,input)
        if(run.events.includes('checkpoint'))save({...data,checkpoint:run.checkpoint,ticks:run.priorTicks+run.ticks})
        if(run.level===0&&run.events.includes('note')&&run.collected<=12)sound.current?.restore(run.collected/12)
        if(run.events.includes('break'))impactAt=now
        if(!muted)for(const event of run.events)sound.current?.fx(event,run.tiles[run.support].surface)
        input.press=input.duck=input.fire=false
        delta-=1/HZ
      }
      if(!run.end && now>impactAt && now-impactAt<44){
        id=requestAnimationFrame(frame)
        return
      }
      run.beat=muted?0:sound.current?.energy()||0
      if(run.end)endedAt??=now
      const elapsed=endedAt==null?0:(now-endedAt)/(run.end==='win'?680:880)
      const view=run.end?run:interpolate(previous,run,delta*HZ)
      const progress=Math.min(elapsed,1)
      paint(canvas.current,art,view,run.end&&run.end!=='win'?progress**1.55:progress,world.current)
      const nextTick=run.end?-1:Math.floor(run.ticks/6)
      if(nextTick!==hudTick){hudTick=nextTick;refresh(hudTick)}
      if(elapsed>=1)stop(run)
      else id=requestAnimationFrame(frame)
    }
    if(mode==='run')id=requestAnimationFrame(frame)
    else if(canvas.current && art)paint(canvas.current,art,run,run.end?1:0,world.current)
    return ()=>{
      cancelAnimationFrame(id)
      window.removeEventListener('keydown',keyboard,true)
      window.removeEventListener('keyup',keyboard,true)
      window.removeEventListener('blur',blur)
      window.removeEventListener('resize',resize)
      document.removeEventListener('visibilitychange',blur)
    }
  },[mode,art,level,muted,quality])
  const control=action=>({
    onPointerDown:e=>{
      e.preventDefault()
      e.currentTarget.setPointerCapture(e.pointerId)
      if(action==='down')keys.current.duck=true
      if(action==='hold')keys.current.press=true
      keys.current[action]=true
    },
    onPointerUp:()=>{if(action!=='fire')keys.current[action]=false},
    onLostPointerCapture:()=>{if(action!=='fire')keys.current[action]=false},
    onPointerCancel:()=>{keys.current[action]=false}
  })
  const menu=['menu','map','epilogue'].includes(mode),won=g.end==='win'
  return <div className="echoGame" ref={root} role="dialog" aria-modal="true" aria-label="Echo - Zaginiona Melodia" onContextMenu={e=>e.preventDefault()}>
    <canvas ref={world} hidden={menu} data-world="" aria-hidden="true"/>
    {menu ? <div className="echoCover">
      <div className="echoStars" aria-hidden="true">{Array.from({length:26},(_,i)=>
        <i key={i} style={{left:(i*17%99)+'%',bottom:(i*37%91)+'%',animationDelay:-i*.71+'s'}}/>)}</div>
      <Journey book={book} level={level} select={select} start={start} ready={!!art} error={error}
        art={art} audio={sound} silent={muted} toggleSound={toggle} listen={listen} initial={mode==='map'?0:mode==='epilogue'?'epilogue':'home'}
        equip={trail=>persist({...book,trail})}/>
      {lostSave && <strong role="alert">Zapis lokalny niedostępny</strong>}
      <aside><button aria-label="Pełny ekran" onClick={()=>document.fullscreenElement?document.exitFullscreen():root.current.requestFullscreen?.().catch(()=>{})}><Maximize/></button>
      <button aria-label="Zamknij" onClick={leave}><X/></button></aside>
    </div>:<>
      <canvas ref={canvas} data-quality={quality}/>
      {mode==='run' && <div className="echoTouch">
        <button aria-label={level?'Wślizg':'Krótki lub długi skok'} {...control(level?'down':'hold')}><span>{level?'↓  Wślizg':'↑  Skok'}</span></button>
        <button aria-label="Skok" {...control('hold')}><span>↑  Skok</span></button>
      </div>}
      <header><span><Music2 ref={counter} size={17} fill="currentColor"/>{g.collected} / {g.notes.length}</span>
        <div className="echoTrack" role="progressbar" aria-label="Postęp trasy" aria-valuenow={Math.min(100,Math.round(100*(g.x-100)/(g.finish-100)))}>
          <i style={{width:Math.min(100,100*(g.x-100)/(g.finish-100))+'%'}}/>
        </div>
        <span>{seconds(g.ticks)} · Próba {data.tries||data.last?.tries}</span>
        {mode==='run' && !g.end && <button aria-label={muted?'Włącz dźwięk':'Wycisz'} onClick={toggle}>{muted?<VolumeX/>:<Volume2/>}</button>}
        {mode==='run' && !g.end && <button aria-label="Pauza" onClick={pause}><Pause/></button>}
      </header>
      {mode==='run' && tip(g)&&<div className="lumiTip"><b>Lumi</b>{tip(g)}</div>}
      {mode==='run' && !tip(g) && route.chapters?.map(([index,title])=>{
        const offset=g.x-g.tiles[index].x
        if(offset<0||offset>930)return null
        return <div key={index} className="jCaption">{title}{index===16&&g.checkpoint&&<small> · Punkt powrotu</small>}</div>
      })}
      {mode==='run'?<>
        {!g.end && <button aria-label="Strzał" style={{'--charge':(1-g.cooldown/36)*360+'deg'}} className="echoPad" {...control('fire')}><Zap fill="currentColor"/></button>}
      </>:<div className="echoOverlay"><section>
        <small>0{level+1} · {route.title}</small>
        <h2>{mode==='pause'?'Pauza':won?level===routes.length-1?'Las odzyskał głos!':'Brama otwarta!':g.end}</h2>
        {mode==='pause' && fps.current!=null && <small>{world.current?.dataset.backend==='webgl'?'WebGL':'Canvas 2D'} · {fps.current} FPS</small>}
        <p>{won?g.collected*10+' pkt · '+seconds(data.last.ticks)+' łącznie · prób '+data.last.tries:route.help}</p>
        {won&&<strong>✦ {tales[level].relic} · {data.unlocked.filter(Boolean).length}/3</strong>}
        {!won&&g.checkpoint&&<strong>Punkt powrotu · Dąb Pamięci</strong>}
        {mode==='pause' && <div role="group" aria-label="Priorytet obrazu" className="echoQuality">
          <button aria-pressed={quality==='sharp'} onClick={()=>display('sharp')}>Ostrość</button>
          <button aria-pressed={quality==='smooth'} onClick={()=>display('smooth')}>Płynność</button>
        </div>}
        <footer>
          <button onClick={()=>{if(mode==='pause')save({...data,checkpoint:g.checkpoint,ticks:g.priorTicks+g.ticks});set('map')}}><ChevronLeft/>Trasy</button>
          {mode==='pause'?<button className="echoGo" onClick={()=>{if(!muted)listen();set('run')}}>Wznów</button>:<>
            <button className="echoGo" onClick={start}>{!won&&g.checkpoint?'Od dębu':'Jeszcze raz'}</button>
            {won && <button onClick={()=>set('epilogue')}>Finał →</button>}
          </>}
        </footer>
      </section></div>}
    </>}
    <div className="echoRotate"><h2>Obróć telefon poziomo</h2><button onClick={leave}>Wróć do panelu</button></div>
  </div>
}
