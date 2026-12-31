import Festival from './Festival'
import React,{useState} from 'react'
import {Map,BookOpen,Play,Feather,Bell,Leaf,Gem,ChevronLeft,ChevronRight,Lock,Star,Trophy,Sparkles,Library} from 'lucide-react'
import {routes,create,HZ} from './engine'
import {recordKey,tales,trails} from './adventure'
import './journey.css'

const icons=[Feather,Bell,Leaf,Gem]
const pages=['Mapa','Kolekcja','Kronika','Wyniki']
const links=[Map,Library,BookOpen,Trophy]
const tags=['Relikwia','Ślad Echo','Wspomnienie']
const goals=['Ukończ trasę.','Zbierz co najmniej 70% nutek i ukończ trasę.','Ukończ trasę w pierwszej próbie.']
const counts=routes.map((_,i)=>create(i).notes.length)
export function Journey({book,level,select,start,ready,error,initial,equip,art,audio,listen,silent,toggleSound}){
  const [page,go]=useState(initial)
  const [kind,pick]=useState(0)
  const [replay,setReplay]=useState(false)
  const [chapter,turn]=useState(0)
  const [archive,showOld]=useState(false)
  const entry=i=>book[recordKey(i)]||{}
  const item=entry(level),t=tales[level],r=routes[level]
  const has=(i,j)=>!!entry(i).unlocked?.[j]
  const total=tales.reduce((n,_,i)=>n+(entry(i).unlocked||[]).filter(Boolean).length,0)
  const won=has(level,0)
  const intro=page==='intro'
  const reading=intro||page==='epilogue'
  const story=page==='epilogue'?t.end:t.intro[chapter]
  const readStory=()=>{
    turn(0)
    if(level===0){
      setReplay(page===2)
      if(!silent)listen()
      audio.current?.restore(1)
      go('festival')
    }
    else go('intro')
  }
  const play=()=>{
    if(level===0 ? !item.festival : !item.intro)readStory()
    else start()
  }
  const changeTab=i=>{turn(0);showOld(false);select(i)}
  const back=()=>go('home')
  const board=archive?book[0]?.top:item.top
  const trail=book.trail===level
  if(page==='festival')return <div className="journey"><Festival art={art} audio={audio} start={start} silent={silent} toggleSound={toggleSound}
    replay={replay} back={()=>{audio.current?.pause();go(replay?2:0)}}/></div>
  return <div className={'journey view-'+page+' zone-'+level}>
    {!reading&&page!=='home'&&<div className="jBar">
      <button onClick={back}><ChevronLeft/>Menu</button>
      <strong>{pages[page]} · Szepczący Las</strong>
    </div>}
    {page==='home'&&<div className="jHome">
      <h1>Echo</h1><h2>Zaginiona Melodia</h2><div className="echoRule">✦</div><small>Rozdział I</small><h3>Szepczący Las</h3>
      <button className="echoGo" onClick={play} disabled={!ready}><Play fill="currentColor"/>{error?'Błąd grafiki':!ready?'Ładowanie…':level===0&&!item.festival?'Rozpocznij':item.checkpoint?'Od dębu':item.intro||level?'Kontynuuj':'Rozpocznij'}</button>
      <p>0{level+1} · {r.title}</p>
      <div className="jLinks">{links.map((Icon,i)=><button key={i} onClick={()=>go(i)}><Icon/>{pages[i]}{i===1&&<b>{total}/12</b>}</button>)}</div>
    </div>}
    {page===0&&<>
      <div className="jMap">
        {routes.map((route,i)=><button className="jPin" key={i} aria-label={'0'+(i+1)+' '+route.title} aria-pressed={i===level} onClick={()=>changeTab(i)}>
          {i+1}<span>{tags.map((_,j)=><Star key={j} size={12} fill={has(i,j)?'#ffe399':'#11253a'}/>)}</span>
        </button>)}
      </div>
      <div className="jRoute">
        <div><small>Trasa 0{level+1} · ♫ {counts[level]}</small><h2>{r.title}</h2><p>{r.help}</p></div>
        <button disabled={!ready} onClick={readStory} aria-label="Opowieść"><BookOpen/></button>
        <button className="echoGo" onClick={play} disabled={!ready}>{item.checkpoint?'Od dębu':'Zagraj'}<Play size={16}/></button>
      </div>
    </>}
    {reading&&<i className="jRelic" aria-hidden="true"/>}
    {reading&&<div className="jReading" key={page+chapter}>
      <small>{intro?'Opowieść · 0'+(level+1)+' / 04':'Koniec trasy · 0'+(level+1)}</small>
      <h2>{story[0]}</h2><p>{story[1]}</p>
      {intro&&chapter===t.intro.length-1&&<strong>{r.help}</strong>}
      <div className="jRow">
        {intro&&<button onClick={()=>chapter?turn(chapter-1):go(0)} aria-label="Wstecz"><ChevronLeft/></button>}
        {intro&&chapter<t.intro.length-1?<><button className="echoGo" onClick={()=>turn(chapter+1)}>Dalej<ChevronRight/></button><button disabled={!ready} onClick={()=>start()}>Pomiń</button></>:intro?<button className="echoGo" disabled={!ready} onClick={()=>start()}>{item.checkpoint?'Od dębu':'Zagraj'}<Play/></button>:<><button onClick={()=>go(1)}>Kolekcja</button><button className="echoGo" onClick={()=>{changeTab((level+1)%4);go(0)}}>Mapa<ChevronRight/></button></>}
      </div>
    </div>}
    {[1,2,3].includes(page)&&<div className="jPanel">
      <div className="jTabs">{routes.map((route,i)=><button key={i} aria-pressed={level===i} onClick={()=>changeTab(i)}>0{i+1} · {route.title}</button>)}</div>
      {page===1&&<div className="jShelf">
        <div className="jItems">{[icons[level],Sparkles,BookOpen].map((Icon,j)=>
          <button key={j} data-found={has(level,j)} aria-pressed={kind===j} onClick={()=>pick(j)}>
            {j===0?<i className="jRelic" aria-hidden="true"/>:has(level,j)?<Icon/>:<Lock/>}{tags[j]}</button>)}</div>
        <div key={level+':'+kind} className="jDetail">
          <small>{total} / 12 · {has(level,kind)?'Odkryto':'Do odkrycia'}</small>
          <h2>{[t.relic,t.thread,t.secret][kind]}</h2>
          {!has(level,kind)?<p>{goals[kind]} {kind===1&&'Potrzebujesz '+Math.ceil(counts[level]*.7)+' z '+counts[level]+' nutek.'}</p>:
            kind===1?<button onClick={()=>equip(trail?null:level)}><Sparkles color={trails[level]}/>{trail?'Przywróć zwykły ślad':'Załóż ślad'}</button>:
              <p>{kind===2?t.memory:t.end[1]}</p>}
          {!has(level,kind)&&<button onClick={()=>go(0)}>Pokaż na mapie<ChevronRight/></button>}
        </div>
      </div>}
      {page===2&&<div className="jText" key={level}><small>Opowieść · 0{level+1}</small><h2>{r.title}</h2>
        {level===0&&<button disabled={!ready} onClick={readStory}><Play/>Obejrzyj prolog</button>}
        {t.intro.map(([title,text])=><p key={title}><strong>{title}</strong> · {text}</p>)}
        {won?<p><strong>{t.end[0]}</strong> · {t.end[1]}</p>:<small>Finał po ukończeniu trasy</small>}
        {has(level,2)&&<p>{t.memory}</p>}
      </div>}
      {page===3&&<div className="jText"><small>Top 10 na tym urządzeniu</small>
        {level===0&&book[0]?.top?.length>0&&<button onClick={()=>showOld(!archive)}>{archive?'Nowa trasa':'Archiwum krótkiej trasy'}</button>}
        {!board?.length&&<p>Ukończ trasę, by zapisać pierwszy wynik.</p>}
        {board?.map((s,i)=><p key={i}><strong>{i+1}. {s.points} pkt</strong> · {(s.ticks/HZ).toFixed(2).replace('.',',')} s · prób {s.tries}</p>)}
      </div>}
    </div>}
  </div>
}
