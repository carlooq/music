import {cuts} from './story'
import {lessons} from './rehearsal'
import Festival from './Festival'
import React,{useState} from 'react'
import {Map,BookOpen,Play,Feather,Bell,Leaf,Gem,ChevronLeft,ChevronRight,Lock,Star,Trophy,Sparkles,Library} from 'lucide-react'
import {routes,create,HZ} from './engine'
import {recordKey,tales,trails} from './adventure'
import './journey.css'

const icons=[Feather,Bell,Leaf,Gem]
const pages=['Trasy testowe','Kolekcja','Trening','Wyniki']
const links=[Map,Library,BookOpen,Trophy]
const tags=['Relikwia','Ślad Echo','Odznaka']
const goals=['Ukończ trasę.','Zbierz co najmniej 70% nutek i ukończ trasę.','Ukończ trasę w pierwszej próbie.']
const counts=routes.map((_,i)=>create(i).notes.length)
export function Journey({book,level,select,start,ready,error,initial,saveCampaign,equip,art,audio,listen,silent,toggleSound}){
  const [page,go]=useState(initial)
  const [kind,pick]=useState(0)
  const [launch,open]=useState(null)
  const resume=cuts[book.campaignV2]?book.campaignV2:0
  function enter(index,training=false){
    if(!silent)listen(true)
    if(!training)saveCampaign(index)
    open({index,training})
  }
  const [archive,showOld]=useState(false)
  const entry=i=>book[recordKey(i)]||{}
  const item=entry(level),t=tales[level],r=routes[level]
  const has=(i,j)=>!!entry(i).unlocked?.[j]
  const total=tales.reduce((n,_,i)=>n+(entry(i).unlocked||[]).filter(Boolean).length,0)
  const changeTab=i=>{showOld(false);select(i)}
  const back=()=>go('home')
  const board=archive?book[0]?.top:item.top
  const trail=book.trail===level
  if(launch)return <div className="journey"><Festival art={art} audio={audio} silent={silent} toggleSound={toggleSound}
    initial={launch.index} training={launch.training} save={saveCampaign} back={()=>{audio.current?.pause();open(null)}}/></div>
  return <div className={'journey view-'+page+' zone-'+level}>
    {page!=='home'&&<div className="jBar">
      <button onClick={back}><ChevronLeft/>Menu</button>
      <strong>{pages[page]}</strong>
    </div>}
    {page==='home'&&<div className="jHome">
      <h1>Echo</h1><h2>Zaginiona Melodia</h2><div className="echoRule">✦</div><small>Prolog</small><h3>Czwarte stuknięcie</h3>
      <button className="echoGo" onClick={()=>enter(resume)} disabled={!ready}><Play fill="currentColor"/>{error?'Błąd grafiki':!ready?'Ładowanie…':resume?'Kontynuuj':book.campaignV2===cuts.length?'Zagraj ponownie':'Rozpocznij'}</button>
      {resume>0&&<button className="restartStory" disabled={!ready} onClick={()=>enter(0)}>Prolog od początku</button>}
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
        <button className="echoGo" onClick={start} disabled={!ready}>{item.checkpoint?'Od dębu':'Zagraj'}<Play size={16}/></button>
      </div>
    </>}
    {page===2&&<div className="jPanel drills">
      {cuts.map((c,i)=>c.lesson&&<button key={i} disabled={!ready} onClick={()=>enter(i,true)}>
        <Play/>{lessons[c.lesson].title} · {({river:'Skok',tunnel:'Wślizg',wind:'Podwójny skok',rescue:'Strzał',pursuit:'Pościg'})[c.lesson]}
      </button>)}
    </div>}
    {[1,3].includes(page)&&<div className="jPanel">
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
              <p>{kind===2?'Za ukończenie trasy w pierwszej próbie.':'Za ukończenie trasy testowej.'}</p>}
          {!has(level,kind)&&<button onClick={()=>go(0)}>Pokaż na mapie<ChevronRight/></button>}
        </div>
      </div>}
      {page===3&&<div className="jText"><small>Top 10 na tym urządzeniu</small>
        {level===0&&book[0]?.top?.length>0&&<button onClick={()=>showOld(!archive)}>{archive?'Nowa trasa':'Archiwum krótkiej trasy'}</button>}
        {!board?.length&&<p>Ukończ trasę, by zapisać pierwszy wynik.</p>}
        {board?.map((s,i)=><p key={i}><strong>{i+1}. {s.points} pkt</strong> · {(s.ticks/HZ).toFixed(2).replace('.',',')} s · prób {s.tries}</p>)}
      </div>}
    </div>}
  </div>
}
